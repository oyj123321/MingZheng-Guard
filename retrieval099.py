"""Small fixed-query index. Store scores only, never send patient text to retrieval."""
from pathlib import Path
import json, hashlib, sqlite3, os

DOCS = [
 ('PMID12189228','摘要 · 研究设计','研究比较伊立替康单用与合用圣约翰草时的药物代谢。不能由方案名称推断患者实际暴露。'),
 ('NCI','FOLFIRINOX · 定义','FOLFIRINOX 方案含伊立替康、奥沙利铂、氟尿嘧啶和亚叶酸钙。'),
 ('MSK','目录 · 待核对原文','圣约翰草 St. John’s Wort 又称贯叶连翘。此条只提供名称检索。'),
 ('NHS','目录 · 待核对原文','胆道支架术后警讯。发热、黄疸的核查条件见本地 EM-001 草案。')]
QUERIES={'HDI-001':'伊立替康 圣约翰草 合用 代谢','A1':'FOLFIRINOX 方案 伊立替康','EM-001':'胆道支架 发热 黄疸','HERB':'贯叶连翘 圣约翰草'}
VERSION=hashlib.sha256(json.dumps([DOCS,QUERIES]).encode()).hexdigest()
INDEX=Path(os.getenv('GUARD_INDEX','rank099.json'))

def retrieve(task):
    q=QUERIES[task]
    terms=q.split()
    with sqlite3.connect(':memory:') as db:
        db.execute('create virtual table docs using fts5(tokens)')
        for _,_,body in DOCS:
            db.execute('insert into docs values(?)',(' '.join(t for t in terms if t in body),))
        hits=[i-1 for i, in db.execute('select rowid from docs where docs match ? order by rank',(' OR '.join(terms),))]
    mode='FTS5'
    try:
        cache=json.loads(INDEX.read_text())
        if cache['version']==VERSION:
            dense,rank=cache[task]
            pool=set(hits+ dense[:2])
            hits=[i for i in rank if i in pool and any(t in DOCS[i][2] for t in terms)]
            mode+=' + Qwen3 Embedding / Reranker 0.6B（预计算）'
    except (OSError,ValueError,KeyError,TypeError,IndexError):
        pass
    return dict(version=VERSION,mode=mode,query=q,items=[DOCS[i] for i in hits[:2]])

def build():
    import torch
    from transformers import AutoTokenizer,AutoModel,AutoModelForCausalLM
    torch.set_num_threads(4)
    root=Path(os.environ['GUARD_MODELS'])
    path=root/'Qwen3-Embedding-0.6B'
    tok=AutoTokenizer.from_pretrained(path,padding_side='left')
    model=AutoModel.from_pretrained(path,dtype=torch.float32).eval()
    docs=[d[2] for d in DOCS]
    with torch.no_grad():
        vectors=model(**tok(docs+list(QUERIES.values()),padding=True,return_tensors='pt')).last_hidden_state[:,-1]
        v=torch.nn.functional.normalize(vectors)
        scores=v[len(docs):]@v[:len(docs)].T
        del model
        path=root/'Qwen3-Reranker-0.6B'
        tok=AutoTokenizer.from_pretrained(path,padding_side='left')
        model=AutoModelForCausalLM.from_pretrained(path,dtype=torch.float32).eval()
        result=dict(version=VERSION)
        for i,(task,q) in enumerate(QUERIES.items()):
            prompts=['<|im_start|>system\nJudge whether the Document meets the requirements based on the Query and the Instruct provided. Note that the answer can only be "yes" or "no".<|im_end|>\n<|im_start|>user\n<Instruct>: Retrieve relevant evidence\n<Query>: '+q+'\n<Document>: '+d+'<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n' for d in docs]
            out=model(**tok(prompts,padding=True,return_tensors='pt'),logits_to_keep=1).logits[:,-1]
            relevance=out[:,tok.convert_tokens_to_ids('yes')]-out[:,tok.convert_tokens_to_ids('no')]
            result[task]=[scores[i].argsort(descending=True).tolist(),relevance.argsort(descending=True).tolist()]
    INDEX.write_text(json.dumps(result))

if __name__=='__main__':
    build()
