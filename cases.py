import hashlib
import json

NOTES = {
    'therapy': '2026-11-02｜肿瘤科记录：胰腺癌治疗中，当前方案含 Camptosar（伊立替康）。',
    'active': "2026-11-16｜复诊补问：近两周每天仍在服用 St. John's wort（圣约翰草）胶囊。",
    'denied': '2026-11-16｜复诊补问：患者明确否认服用圣约翰草。',
    'unclear': '2026-11-16｜复诊补问：曾服用贯叶连翘，停用时间不详。',
    'unknown': '2026-11-16｜复诊补问：正在使用一款成分不详的草本胶囊。'
}
PROMPT = """仅抽取合成记录中的用药时间状态，不作医学判断。对指定产品只选择一个字母。A 当前正在使用，B 明确否认，C 既往使用，D 未说明或产品不明确。"""
def question(key):
    return PROMPT + ('伊立替康' if key=='therapy' else '圣约翰草')+'。记录：'+NOTES[key]

def fingerprint(key):
    return hashlib.sha256(question(key).encode()).hexdigest()

if __name__=='__main__':
    import os, torch
    from transformers import AutoModelForImageTextToText, AutoTokenizer
    path=os.environ['MZ_PLANNER_PATH']
    torch.set_num_threads(2)
    if torch.cuda.mem_get_info()[0]<59*1024**3:
        raise RuntimeError('insufficient memory')
    tok=AutoTokenizer.from_pretrained(path,local_files_only=True)
    model=AutoModelForImageTextToText.from_pretrained(path,local_files_only=True,
        device_map={'':0},dtype=torch.bfloat16,attn_implementation='sdpa').eval()
    result={}
    with torch.inference_mode():
        ids=[tok.encode(k,add_special_tokens=False) for k in 'ABCD']
        assert all(len(x)==1 for x in ids)
        for k in NOTES:
            chat=tok.apply_chat_template([dict(role='user',content=question(k))],
                tokenize=False,add_generation_prompt=True,enable_thinking=False)
            batch=tok(chat,return_tensors='pt',add_special_tokens=False).to('cuda')
            scores=model(**batch,logits_to_keep=1,use_cache=False).logits[0,-1,[x[0] for x in ids]]
            assert torch.isfinite(scores).all()
            result[k]=dict(hash=fingerprint(k),vote='ABCD'[int(scores.argmax())])
    print(json.dumps(dict(model=os.path.basename(path),items=result)))
