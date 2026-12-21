"""Independent field-by-field import check against the original HK export."""
import hashlib,json,sys
from pathlib import Path
from xml.dom.minidom import parseString
from opencc import OpenCC

def verify(raw,catalog):
    if hashlib.sha256(raw).hexdigest()!=catalog['sha256']:raise ValueError('unexpected XML version')
    cc=OpenCC('t2s')
    expected={}
    for p in parseString(raw).getElementsByTagName('pcm'):
        key=p.getAttribute('pcmNo')
        for form in p.getElementsByTagName('dosage'):
            label=form.getAttribute('active_label')
            expected.setdefault(key,[]).append((cc.convert(p.getAttribute('productName')),form.getAttribute('dosage_form'),
                p.getAttribute('regHolderApplicant'),p.getAttribute('productTM'),label,
                [cc.convert(x) for x in label.split('，')]))
    checked=set()
    for p in catalog['rows']:
        if p['region']!='香港':continue
        key=p['id']
        fields=tuple(p[k] for k in ('name','form','holder','brand','original','items'))
        if key in checked or [fields]!=expected.get(key):raise ValueError(key)
        checked.add(key)
    if not checked:raise ValueError('no matching labels')
    print('HK label checks',len(checked))
if __name__=='__main__':
    verify(Path(sys.argv[1]).read_bytes(),json.loads(Path('products26.json').read_bytes()))
