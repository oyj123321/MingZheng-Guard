"""One serialized local GPU process. Release memory after idle timeout."""
import multiprocessing as mp
import os
import threading
from pathlib import Path
from pilot import compare, prompts

lock = threading.Lock()
worker = channel = None

def run(pipe):
    import torch
    from transformers import AutoTokenizer, AutoModelForImageTextToText
    torch.set_num_threads(2)
    if torch.cuda.mem_get_info()[0] < 59*1024**3:
        pipe.send({'failure':'capacity'})
        return
    path = os.environ['MZ_PLANNER_PATH']
    tok = AutoTokenizer.from_pretrained(path,local_files_only=True)
    model = AutoModelForImageTextToText.from_pretrained(path,local_files_only=True,
        device_map={'':0},dtype=torch.bfloat16,attn_implementation='sdpa').eval()
    ids = [tok.encode(k,add_special_tokens=False) for k in 'ABC']
    assert all(len(x)==1 for x in ids)
    with torch.inference_mode():
        while pipe.poll(120):
            try:
                key = pipe.recv()
            except EOFError:
                break
            if isinstance(key,dict):
                chat=tok.apply_chat_template([dict(role='user',content=key['prompt'])],
                    tokenize=False,add_generation_prompt=True,enable_thinking=False)
                batch=tok(chat,return_tensors='pt',add_special_tokens=False).to('cuda')
                output=model.generate(**batch,max_new_tokens=640,do_sample=False)
                pipe.send(tok.decode(output[0,batch.input_ids.shape[1]:],skip_special_tokens=True))
                continue
            votes = ''
            for question in prompts(key):
                chat = tok.apply_chat_template([dict(role='user',content=question)],
                    tokenize=False,add_generation_prompt=True,enable_thinking=False)
                batch = tok(chat,return_tensors='pt',add_special_tokens=False).to('cuda')
                scores = model(**batch,logits_to_keep=1,use_cache=False).logits[0,-1,[x[0] for x in ids]]
                if not torch.isfinite(scores).all():
                    raise ValueError('invalid logits')
                votes += 'ABC'[int(scores.argmax())]
            pipe.send(votes)

def infer(key):
    global worker, channel
    if not os.getenv('MZ_PLANNER_PATH'):
        raise RuntimeError('model offline')
    if not lock.acquire(False):
        raise RuntimeError('offline or busy')
    try:
        if worker is None or not worker.is_alive():
            ctx = mp.get_context('spawn')
            channel,client = ctx.Pipe()
            worker = ctx.Process(target=run,args=(client,),daemon=True)
            worker.start()
            client.close()
        channel.send(key)
        if not channel.poll(180):
            raise TimeoutError()
        result=channel.recv()
        if isinstance(result,dict) and result.get('failure')=='capacity':
            raise RuntimeError('GPU busy')
        if isinstance(key,dict):
            return result
        return dict(compare(key,result),model=Path(os.environ['MZ_PLANNER_PATH']).name)
    except Exception:
        if worker and worker.is_alive():
            worker.terminate()
            worker.join(5)
        worker = None
        raise
    finally:
        lock.release()
