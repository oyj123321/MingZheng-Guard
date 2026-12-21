"""Frozen source targets. Never pass labels to the ranker."""
import json,os,sqlite3
from pathlib import Path
from rag010 import search,matched_sentences
from library010 import digest
GOLD=[
 ('伊立替康 圣约翰草','伊立替康 /'),('拜瑞妥 贯叶金丝桃','利伐沙班 /'),
 ('丹参 华法林','11302416'),('银杏 华法林','nccih.nih.gov/health/ginkgo'),
 ('何首乌 肝损伤','ShouWuPian'),('黄独','AdverseEvents21'),('雷公藤','thunder-god-vine'),
 ('胰腺癌 瘙痒','cancer.org/'),('颈部肿块','ng12'),('胆道支架 发热','northerncarealliance'),
 ('黑便','rectal-bleeding'),('呕血','vomiting-blood'),('胰腺癌 CA19-9','nhc.gov.cn'),
 ('胰腺癌 胆道梗阻','ng85'),('pancreatic cancer','pancreatic-treatment-pdq'),
 ('伊立替康 fictitiousXYZ',None),('虚构中药XY988',None),('雷公藤 fakeagent999',None)]
def evaluate(root):
    with sqlite3.connect(root/'library.db') as db:
        print(db.execute('select json_extract(meta,"$.kind"),count(distinct json_extract(meta,"$.source")),count(*),count(vec) from passages group by 1').fetchall())
    hits=negative=quotes=verified=dense=0
    for query,target in GOLD:
        r=search(root,query)
        docs=r['items']
        dense+=int('Embedding' in r['mode'])
        for d in docs:
            assert digest((d['title']+d['section']+d['body']).encode())==d['key']
        rank=next((i for i,d in enumerate(docs,1) if target and target in d['title']+d['url']),0)
        hits+=int(rank>0)
        negative+=int(not target and not docs)
        for i,a,s in matched_sentences(r):
            d=docs[i];pos=a-d['start']
            quotes+=1
            assert not d.get('guide') and d['body'][pos:pos+len(s)]==s
            verified+=1
        print(query,rank,len(docs),r.get('ms'),r.get('fallback',''),flush=True)
    print('snapshot',r['snapshot'],'hit@4',hits,'negative',negative,'spans',verified,quotes,'dense',dense)
    assert hits==sum(t is not None for q,t in GOLD)
    assert negative==sum(t is None for q,t in GOLD)
if __name__=='__main__':evaluate(Path(os.environ['GUARD_KB']))
