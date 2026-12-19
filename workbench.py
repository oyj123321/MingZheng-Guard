"""Same self-contained page for Flask and the offline meeting copy."""
import json
from pathlib import Path
from orbit_ui import themed
from cases import NOTES
from pilot import SAMPLES, prompts, digest, program, decide

ROOT = Path(__file__).parent
KEYS = ('active','unclear','denied','unknown')


def render():
    data = {}
    try:
        rows = json.loads((ROOT/'pilot-results.json').read_text(encoding='utf-8'))['rows']
    except (OSError, ValueError, KeyError):
        rows = []
    for key in KEYS:
        note = NOTES[key]
        hashes = list(map(digest, prompts(key)))
        assert SAMPLES[key][1:] == (NOTES['therapy'], note)
        vote = next((r['facts'] for r in rows if r['case']==key and r['hashes']==hashes), None)
        data[key] = dict(note=note, hash=digest(note), facts=vote, program=program(key))
    payload = dict(urgent=SAMPLES["fever"][1:], urgent_hit=decide(program("fever"))=="A", cases=data, therapy=NOTES['therapy'], hash=digest(NOTES['therapy']))
    return themed((ROOT/'desk.html').read_text(encoding='utf-8-sig'), 'demo').replace(
        '__DATA__', json.dumps(payload, ensure_ascii=False).replace('<',r'\u003c'))


if __name__ == '__main__':
    (ROOT/'Guard-Demo.html').write_text(render(), encoding='utf-8')
