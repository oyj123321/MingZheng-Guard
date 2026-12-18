"""GPU-only capture, using the existing local Qwen checkpoint. No web service."""
import json
import os
import sys
import time
from pathlib import Path
from intake import records, prompt
from pilot import digest
from scenarios import paired
from knowledge import DATA


def prompts_for(text):
    task=('合成病例。仅核对当前伊立替康与圣约翰草合用线索。仅回答一个字母。'
          'A 有当前合用线索需优先复核，矛盾时保留当前线索；B 本人明确否认草药且无矛盾；'
          'C 其余情况，包括缺失、既往或计划。病历如下：\n'+text)
    hits=[e[2]+'：'+e[3] for e in DATA['entities'] if e[1] in ('药物','草药')
          and any(t and t.casefold() in text.casefold() for t in [e[2],*e[3].split('|')])]
    return {'A':task,'D':task+'\n本地词典别名（非用药证据）：'+'；'.join(hits),
            'extract':prompt(records(text))}


def run(path):
    import torch
    from transformers import AutoTokenizer,AutoModelForImageTextToText
    torch.set_num_threads(2)
    if torch.cuda.mem_get_info()[0] < 59*1024**3:
        raise RuntimeError('GPU busy')
    name=os.environ['MZ_PLANNER_PATH']
    tok=AutoTokenizer.from_pretrained(name,local_files_only=True)
    model=AutoModelForImageTextToText.from_pretrained(name,local_files_only=True,
        device_map={'':0},dtype=torch.bfloat16,attn_implementation='sdpa').eval()
    with torch.inference_mode(),path.open('x',encoding='utf8') as out:
        for sample in paired():
            for arm,question in prompts_for(sample['text']).items():
                start=time.perf_counter()
                item=dict(id=sample['id'],sha=sample['sha'],arm=arm,
                          promptHash=digest(question),model=Path(name).name)
                try:
                    chat=tok.apply_chat_template([dict(role='user',content=question)],
                        tokenize=False,add_generation_prompt=True,enable_thinking=False)
                    inputs=tok(chat,return_tensors='pt',add_special_tokens=False).to('cuda')
                    n=inputs.input_ids.shape[1]
                    output=model.generate(**inputs,max_new_tokens=256 if arm=='extract' else 6,
                                          do_sample=False)[0,n:]
                    item.update(raw=tok.decode(output,skip_special_tokens=True).strip(),
                                tokens=n+len(output))
                except Exception as exc:
                    item['error']=type(exc).__name__
                item['ms']=round(1000*(time.perf_counter()-start),2)
                print(json.dumps(item,ensure_ascii=False),file=out,flush=True)
            print(sample['id'],flush=True)


if __name__=='__main__':
    run(Path(sys.argv[1]))
