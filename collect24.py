"""Operator-only public-text ingestion. No clinical input, images or third-party PDFs."""
import hashlib,json,re,time,sys,datetime
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse
import requests
from bs4 import BeautifulSoup

BASE='https://www.nccih.nih.gov'
NCI='https://www.cancer.gov'
PDQ=['types/pancreatic/hp/pancreatic-treatment-pdq',
     'about-cancer/treatment/cam/hp/dietary-interactions-pdq',
     'about-cancer/treatment/cam/hp/acupuncture-pdq',
     'about-cancer/treatment/cam/hp/milk-thistle-pdq',
     'about-cancer/treatment/cam/hp/medicinal-mushrooms-pdq',
     'about-cancer/treatment/cam/hp/green-tea-pdq',
     'about-cancer/treatment/cam/hp/ginger-pdq',
     'about-cancer/treatment/side-effects/appetite-loss/nutrition-hp-pdq',
     'about-cancer/treatment/side-effects/nausea/nausea-hp-pdq',
     'about-cancer/treatment/side-effects/pain/pain-hp-pdq',
     'about-cancer/treatment/side-effects/constipation/gi-complications-hp-pdq',
     'about-cancer/treatment/side-effects/skin-nail-changes/pruritus-hp-pdq']
def sha(b):
    return hashlib.sha256(b).hexdigest()
def norm(t):
    return ' '.join(t.split())
def get(url):
    r=requests.get(url,timeout=30)
    r.raise_for_status()
    if urlparse(r.url).netloc!=urlparse(url).netloc or not r.url.startswith('https:'):
        raise ValueError('redirect')
    return r
def save(folder,url,raw,title,kind,rights,sections,version=None):
    if not sections or not title:raise ValueError('empty')
    data=dict(url=url,sha=sha(raw),title=title,kind=kind,rights=rights,sections=sections,
              version=version or datetime.date.today().isoformat()+' snapshot')
    key=sha(url.encode())[:20]
    (folder/(key+'.json')).write_text(json.dumps(data,ensure_ascii=False),'utf8')
def collect(folder,url):
    try:
        time.sleep(.45)
        r=get(url)
        soup=BeautifulSoup(r.content,'html.parser')
        herb=url.startswith(BASE+'/health/')
        main=soup.select_one('main' if herb else '.pdq-sections')
        title=norm(soup.select_one('h1').get_text(' '))
        if not main or not (herb or url.endswith('-pdq')):raise ValueError()
        for e in main.select('figure,table,footer,aside,nav,script,style,blockquote,figcaption,.references,.pdq-reference,.pdq-summary-info,sup'):
            e.decompose()
        section=''
        groups={}
        for el in main.select('h2,h3,p,li'):
            t=norm(el.get_text(' '))
            if el.name in ('h2','h3'):
                if re.match('Keep in Mind|For More Information|Sources|About This|More Information|Changes to This|Key References|References Cited',t,re.I):break
                section=t
                continue
            if not section or 'references' in section.lower() or len(t)<30 or el.find(['p','li']):continue
            if herb and not re.search('safety|safe|risks|side effects|interact|cautions|background|learned',section,re.I):continue
            if re.search('copyright|permission|©|PMID|reproduced|adapted from|pubmed|[0-9]+:[0-9]+[-–][0-9]+',t,re.I):continue
            groups.setdefault(section,[]).append(t)
        save(folder,url,r.content,title,'NCCIH' if herb else 'NCI',
             BASE+'/tools/privacy' if herb else url,
             {k:'\n'.join(v) for k,v in groups.items()})
        print('OK',title,len(groups),flush=True)
    except Exception as exc: print('SKIP',url,type(exc).__name__,flush=True)
if __name__=='__main__':
    folder=Path(sys.argv[1]);folder.mkdir(parents=True,exist_ok=True)
    index=BeautifulSoup(get(BASE+'/health/herbsataglance').content,'html.parser')
    urls=sorted({BASE+x['href'] for x in index.select('main a[href]') if re.fullmatch('/health/[a-z-]+',x['href']) and x['href']!='/health/atoz'})
    urls+=[NCI+'/'+x for x in PDQ]
    with ThreadPoolExecutor(3) as pool:list(pool.map(lambda url:collect(folder,url),urls))
