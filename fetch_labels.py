"""Fetch public SPL snapshots, never patient input. Keep source data outside git."""
import subprocess,json,os,concurrent.futures,urllib.parse,sys
from pathlib import Path
ROOT=Path(os.environ['GUARD_KB'])
DRUGS='irinotecan oxaliplatin fluorouracil leucovorin gemcitabine paclitaxel capecitabine warfarin apixaban rivaroxaban ondansetron dexamethasone olaparib erlotinib clopidogrel dabigatran enoxaparin metformin'.split()
def fetch(name):
    folder=ROOT/'sources'
    folder.mkdir(exist_ok=True,parents=True)
    path=folder/(name+'.json')
    if path.exists() and '--refresh' not in sys.argv:return
    route=' AND openfda.route:INTRAVENOUS' if name in ('irinotecan','oxaliplatin','fluorouracil','gemcitabine','paclitaxel','leucovorin') else ''
    url='https://api.fda.gov/drug/label.json?'+urllib.parse.urlencode(dict(search='openfda.generic_name:'+name+route,sort='effective_time:desc',limit=1))
    tmp=path.with_suffix('.part')
    try:
        subprocess.run(['curl','-fsSL','--compressed','--max-time','55','--retry','2',url,'-o',str(tmp)],check=True)
        doc=json.loads(tmp.read_bytes())['results'][0]
        if not (name in str(doc['openfda']['generic_name']).lower() and doc['set_id'] and (not route or 'INTRAVENOUS' in doc['openfda']['route'])):raise ValueError('route or identity')
        if not any(doc.get(k) for k in ('drug_interactions','warnings_and_cautions','boxed_warning','warnings','contraindications')):
            raise ValueError('no usable safety section; preserve previous snapshot')
        tmp.replace(path)
        print(name,doc['effective_time'],doc['openfda']['generic_name'],flush=True)
    except Exception as exc:
        print(name,repr(exc),flush=True)
        return name
def paper(pmid):
    if not pmid.isdigit():raise ValueError('numeric PMID required')
    target=ROOT/('pmid'+pmid+'.json')
    url='https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+urllib.parse.urlencode(dict(
        query='EXT_ID:'+pmid+' AND SRC:MED',format='json',resultType='core'))
    raw=subprocess.check_output(['curl','-fsSL','--max-time','40',url])
    docs=json.loads(raw)['resultList']['result']
    if len(docs)!=1 or docs[0].get('pmid')!=pmid or not docs[0].get('abstractText'):raise ValueError('no matching abstract')
    tmp=target.with_suffix('.part')
    tmp.write_bytes(raw)
    tmp.replace(target)


if __name__=='__main__':
    ROOT.mkdir(parents=True,exist_ok=True)
    if '--pmid' in sys.argv:
        paper(sys.argv[sys.argv.index('--pmid')+1])
        sys.exit(0)
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        if any(list(ex.map(fetch,DRUGS))):sys.exit(1)
