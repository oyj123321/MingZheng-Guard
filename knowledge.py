import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent


def build(data):
    names = {}
    ids = set()
    refs = {r['id'] for r in data['references']}
    for code,kind,name,aliases,source in data['entities']:
        if code in ids or not name or (source and source not in refs):
            raise ValueError('invalid concept or reference: '+code)
        ids.add(code)
        for label in [name]+list(filter(None,aliases.split('|'))):
            key = label.casefold().replace('’',"'")
            if key in names:
                raise ValueError('duplicate alias: '+label)
            names[key]=(code,kind,name)
    for id_,parts in data['regimens'].items():
        if id_ not in ids or not set(parts)<=ids:
            raise ValueError('invalid regimen')
    return names


RAW = (ROOT/'catalog.json').read_bytes()
DATA = json.loads(RAW.decode('utf-8-sig'))
DATA['sha256'] = hashlib.sha256(RAW).hexdigest()
INDEX = build(DATA)


def resolve(label):
    return INDEX.get(label.casefold().replace('’',"'").strip())


def search(label, kind):
    return [e for e in DATA['entities'] if e[1]==kind and label.casefold() in '|'.join(e).casefold()]


def search_drug(label):
    return search(label,'药物')


def search_herb(label):
    return search(label,'草药')


def resolve_regimen(label):
    concept = resolve(label)
    return DATA['regimens'].get(concept[0],[]) if concept else []


def retrieve_reference(code):
    return next((x for x in DATA['references'] if x['id']==code),None)


def lookup_interaction(left,right,book):
    a,b=resolve(left),resolve(right)
    if not (a and b):
        return []
    return [r for r in book['rules'] if r['tool']=='interaction' and
            any(x[2] in r['left'] and y[2] in r['right'] for x,y in [(a,b),(b,a)])]


def patterns():
    for code,kind,name,aliases,source in DATA['entities']:
        if kind=='检验':
            continue
        terms=sorted(filter(None,[name]+aliases.split('|')),key=len,reverse=True)
        yield kind,name,'|'.join(re.escape(x).replace("'", "['’]") for x in terms)
