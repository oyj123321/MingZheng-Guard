"""Guard operator build: public text only, editorial pointers never quoted."""
import hashlib,json,re,sys,tarfile
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

NLM='https://www.ncbi.nlm.nih.gov/books/'
RIGHTS={'NCCIH':('www.nccih.nih.gov','https://www.nccih.nih.gov/tools/privacy'),
        'NCI':('www.cancer.gov',None),
        'NIDDK LiverTox':('www.ncbi.nlm.nih.gov',NLM+'NBK547852/')}
def sha(b):return hashlib.sha256(b).hexdigest()

def liver(path,out):
    with tarfile.open(path,'r|gz') as archive:
        for member in archive:
            if not member.isfile() or not member.name.endswith('.nxml'):continue
            if member.size>16000000:raise ValueError(member.name)
            raw=archive.extractfile(member).read()
            if b'is copyright free' not in raw:continue
            xml=ET.fromstring(raw)
            meta=xml.find('book-part/book-part-meta')
            if meta is None:continue
            key=meta.findtext('book-part-id','')
            if not re.fullmatch('[a-zA-Z0-9_.-]+',key):continue
            title=meta.findtext('title-group/title','')
            date=meta.find('pub-history/date')
            if date is None or not title:continue
            version='-'.join(date.findtext(k,'').zfill(2) for k in ('year','month','day'))
            sections={}
            for sec in xml.findall('book-part/body/sec/sec'):
                name=sec.findtext('title','')
                if name not in ('Introduction','Hepatotoxicity','Mechanism of Injury','Outcome and Management'):continue
                texts=[' '.join(''.join(p.itertext()).split()) for p in sec.findall('p') if p.find('.//graphic') is None]
                if texts:sections[name]='\n'.join(texts)
            if 'Hepatotoxicity' not in sections:continue
            url=NLM+'n/livertox/'+key+'/'
            data=dict(title=title,url=url,version=version,kind='NIDDK LiverTox',rights=RIGHTS['NIDDK LiverTox'][1],sha=sha(raw),sections=sections)
            (out/(sha(url.encode())[:20]+'.json')).write_text(json.dumps(data,ensure_ascii=False),'utf8')

def manifest(folder):
    return {p.name:sha(p.read_bytes()) for p in sorted(folder.glob('*.json'))}

def docs(root):
    folder=root/'extra'
    if not folder.exists():return
    files=manifest(folder)
    if files!=json.loads((root/'manifest24.json').read_bytes()):raise ValueError('snapshot mismatch')
    seen=set()
    for name in files:
        d=json.loads((folder/name).read_bytes())
        host,license_url=RIGHTS[d['kind']]
        u=urlsplit(d['url'])
        if u.scheme!='https' or u.netloc!=host or d['rights']!=(license_url or d['url']):raise ValueError(name)
        if d['kind']=='NCI':d['title']='NCI · 节选 · '+d['title'].split('(PDQ')[0].strip()
        for section,text in d.pop('sections').items():
            key=(d['title'],sha(' '.join(text.split()).encode()))
            if key in seen or not text.strip():continue
            seen.add(key)
            yield dict(d,section=section,source=sha(d['url'].encode()),drug='',text=text)
    for row in json.loads((Path(__file__).parent/'products26.json').read_bytes())['rows']:
        text=row['name']+' '+row['id']+' '+row['form']+' · '+'、'.join(row['items'])+'。限本编号标签线索，须核对实物。'
        if row['region']=='香港':text+=' 香港特别行政区政府卫生署及相关机构拥有原数据知识产权 · DATA.GOV.HK'
        yield dict(title='成分索引（非原文）· '+row['region']+' '+row['name']+' '+row['id'],kind='产品索引 · '+row['region'],version='0.26.6',
                   section=row['id'],drug='',text=text,source='product:'+row['id'],url=row['url'],sha=sha(json.dumps(row,sort_keys=True).encode()),guide=True)
    entries=json.loads((Path(__file__).parent/'agent.js').read_text('utf8').split('const domestic25=',1)[1].split('\n]',1)[0]+'\n]')
    for r in entries:
        url=r['url']
        if urlsplit(url).scheme!='https' or urlsplit(url).netloc not in ('mpa.hunan.gov.cn','amr.hainan.gov.cn','yjj.beijing.gov.cn'):raise ValueError(url)
        note=r['topic']+' · '+r['left']+' '+r.get('right','')+'。'+r['note']
        yield dict(title='国内导读（非原文）· '+r['label'],kind='国内索引 · '+r['grade'],version='0.25.0',url=url,
                   section=r['id'],drug='',text=note,source=sha(url.encode()),sha=sha((url+note).encode()),guide=True)
    for title,url,note in GUIDES:
        if 'NBK548795' in url and any(t.lower()=='polygonum multiflorum' for t,_ in seen):continue
        yield dict(title='资料导读（非原文）· '+title,kind='仅索引 · 人工复核',version='0.24.6',url=url,
                   section='链接导读',drug='',text=note,source=sha(url.encode()),sha=sha((url+note).encode()),guide=True)

GUIDES=[
 ('NIDDK · 何首乌','https://www.ncbi.nlm.nih.gov/books/NBK548795/','何首乌 Polygonum multiflorum 肝损伤 liver injury 与肝毒性 hepatotoxicity。核对原始综述和适用范围。'),
 ('香港卫生署 · 黄药子','https://www.cmro.gov.hk/html/b5/useful_information/public_health/publication/AdverseEvents21.html','黄药子 Dioscorea bulbifera · 肝毒性 hepatotoxicity。核对来源、用法、肝功能监测和合并用药警示。'),
 ('国家卫健委 · 胰腺癌诊疗指南 2022','https://www.nhc.gov.cn/cms-search/downFiles/0ed82a23691e45babd217538aca97911.pdf','PDAC 胰腺导管腺癌。查阅诊断与分期、黄疸 jaundice、肿瘤标志物 CA19-9 及治疗章节。'),
 ('NICE NG85 §1.7','https://www.nice.org.uk/guidance/ng85/chapter/recommendations','PDAC · biliary obstruction · biliary stent · jaundice。胆道梗阻和支架处置需区分可切除性及手术条件。'),
 ('ACS · 胰腺癌症状','https://www.cancer.org/cancer/types/pancreatic-cancer/detection-diagnosis-staging/signs-and-symptoms.html','胰腺癌 pancreatic cancer · 瘙痒 pruritus。结合黄疸 jaundice 和胆红素 bilirubin 线索复核，单项症状不能定因。'),
 ('NICE NG12 · 头颈部','https://www.nice.org.uk/guidance/ng12/chapter/Recommendations-organised-by-site-of-cancer','颈部肿块 neck mass。核实是否持续、原因不明。一般转诊参考，不能据此判定转移。'),
 ('Northern Care Alliance · 支架术后','https://www.northerncarealliance.nhs.uk/patient-information/patient-leaflets/gastroenterology-post-ercp-biliary-stents','胆道支架 biliary stent 术后警示索引。发热 fever、黄疸 jaundice 请核对原文与发生时间。'),
 ('NHS · 便血','https://www.nhs.uk/symptoms/bleeding-from-the-bottom-rectal-bleeding/','黑便 melena 相关警示，颜色描述本身不能确诊出血。'),
 ('NHS · 呕血','https://www.nhs.uk/symptoms/vomiting-blood/','呕血 hematemesis 紧急就医提示，核对发生时间和伴随症状。'),
 ('文献综述 · PMID 11302416','https://pubmed.ncbi.nlm.nih.gov/11302416/','丹参 danshen 与华法林 warfarin 的相互作用病例综述，须复核证据局限。'),
 ('临床研究 · PMID 12189228','https://pubmed.ncbi.nlm.nih.gov/12189228/','伊立替康 irinotecan 与圣约翰草 hypericum 药代研究，查阅研究人群与暴露量。')
]
if __name__=='__main__':
    folder=Path(sys.argv[1])
    if len(sys.argv)>2:liver(sys.argv[2],folder)
    files=manifest(folder)
    print(len(files))
    (folder.parent/'manifest24.json').write_text(json.dumps(files,indent=1),'utf8')
