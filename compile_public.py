"""Rebuild public reference data. Only run on the explicit, pinned inputs in ONTOLOGY.md."""
import hashlib
import json
import re
from pathlib import Path
import sys
from library010 import NAMES

FDA = 'https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems'
ZH = dict(NAMES, **dict(x.split(':') for x in """
aspirin:阿司匹林 rifampin:利福平 phenytoin:苯妥英 ibuprofen:布洛芬 ketoconazole:酮康唑 ritonavir:利托那韦
carbamazepine:卡马西平 clarithromycin:克拉霉素 fluconazole:氟康唑 omeprazole:奥美拉唑 allopurinol:别嘌醇
heparin:肝素 naproxen:萘普生 amiodarone:胺碘酮 aprepitant:阿瑞匹坦 phenobarbital:苯巴比妥
ginkgo:银杏 garlic:大蒜 ginseng:人参 echinacea:紫锥菊 goldenseal:北美黄连 curcumin:姜黄素
repaglinide:瑞格列奈 esomeprazole:埃索美拉唑
""".split()))
ZH.update({"st. john's wort":"圣约翰草","grapefruit juice":"葡萄柚汁","co-enzyme q 10":"辅酶Q10"})
# Explicit allowlist. These topics are retrieval prompts, not clinical severity levels.
GROUPS = """
irinotecan|7.2|CYP3A4 诱导|phenytoin,phenobarbital,carbamazepine,rifampin,st. john's wort
irinotecan|7.3|代谢抑制|ketoconazole,clarithromycin,ritonavir
apixaban|7.1|联合抑制剂|ketoconazole,ritonavir
apixaban|7.2|联合诱导剂|rifampin,carbamazepine,phenytoin,st. john's wort
apixaban|7.3|出血相关资料|aspirin,heparin
rivaroxaban|7.2|联合抑制剂|ketoconazole,ritonavir
rivaroxaban|7.3|联合诱导剂|carbamazepine,phenytoin,rifampin,st. john's wort
rivaroxaban|7.4|出血相关资料|enoxaparin,warfarin,aspirin,clopidogrel
capecitabine|7.1|合并治疗|allopurinol,leucovorin
capecitabine|7.2|合并治疗|phenytoin
fluorouracil|7.1|抗凝相关资料|warfarin
clopidogrel|7.1|CYP2C19 诱导|rifampin
clopidogrel|7.2|CYP2C19 抑制|omeprazole,esomeprazole
clopidogrel|7.5|出血相关资料|warfarin
clopidogrel|7.8|CYP2C8 底物|repaglinide
erlotinib|7|代谢相关资料|grapefruit juice,ketoconazole,ritonavir,clarithromycin,carbamazepine,phenytoin,rifampin,phenobarbital,st. john's wort
erlotinib|7|胃酸相关资料|omeprazole
erlotinib|7|抗凝相关资料|warfarin
warfarin|7.2|CYP 相关资料|amiodarone,fluconazole,capecitabine,rifampin,carbamazepine,phenobarbital,phenytoin,clarithromycin,ketoconazole,ritonavir,omeprazole,aprepitant
warfarin|7.3|出血相关资料|aspirin,clopidogrel,heparin,ibuprofen,naproxen
warfarin|7.5|植物产品与出血|garlic,ginkgo
warfarin|7.5|植物产品与抗凝作用|st. john's wort,ginseng,co-enzyme q 10
warfarin|7.5|植物产品与代谢|grapefruit juice,echinacea,goldenseal
"""

def sha(data):
    return hashlib.sha256(data).hexdigest()

def norm(s):
    return ' '.join(s.lower().replace('’',"'").split())

def compile_book(root):
    from bs4 import BeautifulSoup
    raw = (root/'fda.html').read_bytes()
    doc = BeautifulSoup(raw, 'html.parser')
    table = doc.select_one('table')
    roles = []
    names = set()
    columns = ['强抑制','中抑制','弱抑制','强诱导','中诱导','弱诱导','敏感底物','中度敏感底物','抑制','底物']
    for row in table.select('tr')[1:]:
        cells = row.select('td,th')
        assert len(cells)==11
        notes = [s.extract().get_text(strip=True) for s in row.select('sup')]
        name = norm(cells[0].get_text(' ',strip=True))
        assert name and (name not in names or name=='aprepitant'),name
        names.add(name)
        for i,cell in enumerate(cells[1:]):
            val = ' '.join(cell.get_text(' ',strip=True).split())
            if not val:
                continue
            if val.endswith(' b'): notes.append('b'); val=val[:-2]
            assert val.endswith(('inhibitor','inducer','substrate')), val
            targets = re.split(r'\s+(?:strong|moderate|moderately|weak|sensitive|inhibitor|inducer|substrate)\b',val)[0]
            targets = re.sub(' transporters?$', '', targets)
            for target in re.split(r'\s*(?:;|,| and )\s*',targets):
                if not target:
                    continue
                if i<8:
                    target='CYP'+target.removeprefix('CYP')
                assert re.fullmatch(r'CYP(?:1A2|2B6|2C8|2C9|2C19|2D6|3A)|P-gp|BCRP|OATP1B[13]?|OAT[13]|OCT2|MATE1|MATE2-K',target),target
                roles.append([name,target,columns[i],notes])
    assert len(names)==244
    labels, rules = {}, []
    for row in GROUPS.strip().splitlines():
        drug,section,topic,others=row.split('|')
        raw_label=(root/'sources'/(drug+'.json')).read_bytes()
        d=json.loads(raw_label)['results'][0]
        assert drug in str(d['openfda']['generic_name']).lower()
        labels[drug]=dict(url='https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+d['set_id'],
                          sha=sha(raw_label),id=d['id'],date=d['effective_time'],version=d['version'],
                          route=d['openfda'].get('route',[]),brand=d['openfda']['brand_name'][0])
        text=d['drug_interactions'][0]
        start=0 if section=='7' else list(re.finditer(r'\b'+re.escape(section)+r' [A-Z]',text))[-1].start()
        end=re.search(r' 7\.\d+ [A-Z]',text[start+1:])
        block=text[start:start+1+end.start()] if end else text[start:]
        for other in others.split(','):
            m=re.search(r'(?<![a-z])'+re.escape(other)+r'(?![a-z])',text[start:start+len(block)].lower().replace('’',"'"))
            if not m:
                raise ValueError((drug,section,other))
            rules.append([drug,other,section,topic,start+m.start(),start+m.end()])
    assert len(set(tuple(r[:2]) for r in rules))==len(rules)
    return dict(schema=1,table=dict(url=FDA,sha=sha(raw),date=doc.select_one('time').get_text(strip=True)),
                names=ZH,roles=roles,labels=labels,rules=rules)

if __name__=='__main__':
    data=compile_book(Path(sys.argv[1]))
    print(len(data['roles']),len(data['rules']))
    Path('public_rules.json').write_text(json.dumps(data,ensure_ascii=False,sort_keys=True,indent=1)+'\n','utf8')
