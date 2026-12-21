"""Local evidence store. Only the operator can ingest trusted documents."""
import hashlib, json, os, re, sqlite3, subprocess, tempfile
from pathlib import Path
from urllib.parse import urlparse

NAMES=dict(zip('irinotecan oxaliplatin fluorouracil leucovorin gemcitabine paclitaxel capecitabine warfarin apixaban rivaroxaban ondansetron dexamethasone olaparib erlotinib clopidogrel dabigatran enoxaparin metformin'.split(),
               '伊立替康 奥沙利铂 氟尿嘧啶 亚叶酸钙 吉西他滨 紫杉醇 卡培他滨 华法林 阿哌沙班 利伐沙班 昂丹司琼 地塞米松 奥拉帕利 厄洛替尼 氯吡格雷 达比加群 依诺肝素 二甲双胍'.split()))
SECTIONS='drug_interactions boxed_warning contraindications warnings_and_cautions warnings'.split()


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


ALIASES24={'黄药子':'dioscorea bulbifera','黃藥子':'dioscorea bulbifera','黄独':'dioscorea bulbifera',
 '何首乌':'polygonum multiflorum','何首烏':'polygonum multiflorum','雷公藤':'thunder god vine','甘草':'licorice',
 '银杏':'ginkgo','人参':'ginseng','黄芪':'astragalus','姜黄':'turmeric','丹参':'danshen','麻黄':'ephedra',
 '枸杞':'goji','大蒜':'garlic','绿茶':'green tea','水飞蓟':'milk thistle','肝损伤':'liver injury','肝毒性':'hepatotoxicity',
 '抗凝药':'anticoagulants','胰腺导管腺癌':'pdac','胰腺癌':'pdac','瘙痒':'pruritus','颈部肿大':'neck mass',
 '颈部肿块':'neck mass','胆道支架':'biliary stent','黑便':'melena','呕血':'hematemesis','胆红素':'bilirubin',
 '皮肤瘙痒':'pruritus','胆道梗阻':'biliary obstruction','拜瑞妥':'rivaroxaban',
 '圣约翰草':'hypericum'}
def tokens(s):
    s=re.sub(r'\bpancreatic (?:ductal adenocarcinoma|cancer)\b','pdac',s.lower())
    s=re.sub(r'\bxarelto\b','rivaroxaban',s)
    s=re.sub(r'\bitching\b','pruritus',s)
    s=re.sub(r'\bca\s*19[- ]?9\b','ca199marker',s)
    s=re.sub(r'\bstents\b','stent',s)
    s=re.sub(r"st[. ]+john[’']?s wort|hypericum perforatum",'hypericum',s.lower())
    return re.findall(r'[a-z0-9]+|[一-鿿]',s)


def chunks(text):
    # Exact offsets into each original section, including punctuation.
    start=0
    while start<len(text):
        end=min(start+680,len(text))
        if end<len(text):
            point=max(text.rfind(c,start+380,end) for c in ('. ','。','\n'))
            if point>=0:end=point+1
        if text[start:end].strip():
            yield start,end,text[start:end]
        if end==len(text):break
        start=end-110


def documents(root):
    if (root/'extra').exists():
        from kb24 import docs
        yield from docs(root)
    for p in sorted((root/'sources').glob('*.json')):
        raw=p.read_bytes()
        d=json.loads(raw)['results'][0]
        if p.stem not in NAMES:continue
        route=', '.join(d['openfda'].get('route',[]))
        if p.stem in ('irinotecan','oxaliplatin','fluorouracil','gemcitabine','paclitaxel','leucovorin') and 'INTRAVENOUS' not in route:
            raise ValueError('wrong formulation')
        if p.stem not in str(d['openfda']['generic_name']).lower():raise ValueError('wrong drug')
        title=NAMES[p.stem]+' / '+str(d['openfda']['brand_name'][0])+' · '+route
        for key in SECTIONS:
            for n,text in enumerate(d.get(key,[])):
                yield dict(title=title,drug=p.stem,kind='openFDA SPL',version=d['effective_time']+' v'+d['version'],
                           url='https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+d['set_id'],
                           section=key+'['+str(n)+']',source=d['id'],sha=digest(raw),text=text)
    for p in sorted(root.glob('pmid*.json')):
        raw=p.read_bytes()
        for d in json.loads(raw)['resultList']['result']:
            if d.get('abstractText') and d.get('pmid'):
                yield dict(title=d['title'],drug='',kind='PubMed · Europe PMC',version=d['pubYear'],
                           url='https://pubmed.ncbi.nlm.nih.gov/'+d['pmid']+'/',section='Abstract',
                           source=d['pmid'],sha=digest(raw),text=d['abstractText'])
    for p in sorted((root/'pdf').glob('*.pdf')):
        meta=json.loads(p.with_suffix('.json').read_text())
        sha=digest(p.read_bytes())
        if urlparse(meta['url']).scheme!='https' or meta['sha256']!=sha:raise ValueError(p.name)
        pages=subprocess.check_output(['pdftotext','-enc','UTF-8',str(p),'-'],timeout=90).decode().split('\f')
        if not any(x.strip() for x in pages):raise ValueError('PDF requires OCR')
        for n,page in enumerate(pages,1):
            if page.strip():
                yield dict(title=meta['title'],drug='',kind='PDF',version=meta['version'],url=meta['url'],
                           section='p.'+str(n),source=sha,sha=sha,text=page)


class Encoder:
    def __init__(self,root):
        import torch
        from transformers import AutoTokenizer,AutoModel
        torch.set_num_threads(4)
        path=Path(root)/'Qwen3-Embedding-0.6B'
        self.tok=AutoTokenizer.from_pretrained(path,padding_side='left',local_files_only=True)
        self.model=AutoModel.from_pretrained(path,dtype=torch.float32,local_files_only=True).eval()

    def encode(self,docs):
        import torch
        with torch.inference_mode():
            x=self.tok(docs,padding=True,truncation=True,max_length=384,return_tensors='pt')
            out=self.model(**x.to(self.model.device)).last_hidden_state[:,-1]
            return torch.nn.functional.normalize(out).cpu().numpy()


def build(root,model=None):
    import contextlib
    root=Path(root)
    with tempfile.NamedTemporaryFile(dir=root,delete=False) as f:
        tmp=Path(f.name)
    try:
        with contextlib.closing(sqlite3.connect(tmp)) as db:
            db.executescript('CREATE TABLE passages(id INTEGER PRIMARY KEY,meta TEXT,body TEXT,vec BLOB);CREATE VIRTUAL TABLE keywords USING fts5(words);')
            old={}
            if (root/'library.db').exists():
                with contextlib.closing(sqlite3.connect(root/'library.db')) as prev:
                    old={json.loads(m)['key']:v for m,v in prev.execute('SELECT meta,vec FROM passages WHERE vec IS NOT NULL')}
            batch=[]
            for doc in documents(root):
                text=doc.pop('text')
                for a,b,body in chunks(text):
                    key=digest((doc['title']+doc['section']+body).encode())
                    meta=dict(doc,key=key,start=a,end=b)
                    idx=db.execute('insert into passages(meta,body,vec) values(?,?,?)',(json.dumps(meta),body,old.get(key))).lastrowid
                    db.execute('insert into keywords(rowid,words) values(?,?)',(idx,' '.join(tokens(doc['drug']+' '+doc['title']+' '+body))))
                    if model and key not in old:batch.append((idx,doc['title']+' '+doc['section']+' '+body))
            total=db.execute('select count(*) from passages').fetchone()[0]
            if not total:raise ValueError('empty library')
            print(total,'passages;',len(batch),'new vectors',flush=True)
            if batch:
                enc=Encoder(model)
                if os.getenv('GUARD_BUILD_CUDA')=='1':
                    import torch
                    if torch.cuda.mem_get_info()[0]<8*1024**3:raise RuntimeError('Insufficient free GPU memory')
                    enc.model.to('cuda')
                for i in range(0,len(batch),6):
                    ids,docs=zip(*batch[i:i+6])
                    for idx,v in zip(ids,enc.encode(docs)):
                        db.execute('update passages set vec=? where id=?',(v.tobytes(),idx))
                    if i%60==0:print(i,flush=True)
            db.commit()
        tmp.replace(root/'library.db')
    finally:
        tmp.unlink(missing_ok=True)


if __name__=='__main__':
    build(os.environ['GUARD_KB'],os.getenv('GUARD_MODELS'))
