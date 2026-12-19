"""Public reference snapshot. Only allow lookup by a compiled rule index."""
import hashlib
import json
import os
from pathlib import Path

RAW = Path(__file__).with_name('public_rules.json').read_bytes()
DATA = json.loads(RAW)
DATA['sha'] = hashlib.sha256(RAW).hexdigest()


def passage(index, root=None):
    if not 0 <= index < len(DATA['rules']):
        raise LookupError
    drug, other, section, _, start, end = DATA['rules'][index]
    label = DATA['labels'][drug]
    folder = root or os.getenv('GUARD_KB')
    if not folder:
        raise LookupError
    raw = (Path(folder)/'sources'/(drug+'.json')).read_bytes()
    if hashlib.sha256(raw).hexdigest() != label['sha']:
        raise LookupError
    text = json.loads(raw)['results'][0]['drug_interactions'][0]
    if text[start:end].lower().replace('’',"'") != other:
        raise LookupError
    return dict(before=text[max(0,start-220):start],term=text[start:end],after=text[end:end+220],
                section=section,source=label['id'],sha=label['sha'])
