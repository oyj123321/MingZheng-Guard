"""Load reviewed-by-hand configuration as data, never executable expressions."""
import json
import hashlib
import re
from pathlib import Path

PATH = Path(__file__).with_name('rules.json')
REQUIRED = {'EM-001':'emergency','HDI-001':'interaction','D1':'draft','L1':'lab'}


def validate(book):
    if not isinstance(book,dict) or not re.fullmatch(r'\d+\.\d+\.\d+',book.get('version','')):
        raise ValueError('version')
    seen = {}
    for r in book['rules']:
        k = r['id']
        if not re.fullmatch(r'[A-Z][A-Z0-9-]{1,31}',k) or k in seen:
            raise ValueError('id')
        tool = r['tool']
        if tool not in REQUIRED.values():
            raise ValueError('tool')
        seen[k]=tool
        fields=['source','review','question']
        arrays=[]
        if tool in ('interaction','emergency'):
            fields+=['title','message','follow','url']
            if not r['url'].startswith('https://'):
                raise ValueError('url')
            arrays=['left','right']+(['clues'] if 'clues' in r else [])
        elif tool=='draft':
            arrays=['unknown']
        else:
            fields.append('kind')
        for field in fields:
            if not isinstance(r[field],str) or not r[field].strip():
                raise ValueError(field)
        for field in arrays:
            values=r[field]
            if not isinstance(values,list) or not values or not all(isinstance(x,str) and x.strip() for x in values):
                raise ValueError(field)
        if set(r)-set(fields+arrays+['id','tool']):
            raise ValueError('unsupported parameters')
    if not REQUIRED.items() <= seen.items():
        raise ValueError('mandatory tools')
    return book


def payload(path=PATH):
    raw=path.read_bytes()
    book=validate(json.loads(raw.decode('utf-8-sig')))
    book['sha256']=hashlib.sha256(raw).hexdigest()
    return json.dumps(book,ensure_ascii=False).replace('<',r'\u003c')
