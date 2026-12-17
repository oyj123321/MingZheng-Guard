import json
from datetime import datetime, timezone
from urllib.request import Request, build_opener, ProxyHandler
from pilot import SAMPLES, decide

# Author-defined development labels only.
EXPECTED = dict(active='A',denied='B',unclear='C',unknown='C',loss='A',stable='B',
                missing='C',fever='A',yellow='A',negative='B',pending='C')

def evaluate(url):
    urlopen = build_opener(ProxyHandler({})).open
    rows = []
    for key in SAMPLES:
        req = Request(url+'/api/live',json.dumps(dict(case=key)).encode(),
                      {'Content-Type':'application/json','X-Guard':'pilot'})
        with urlopen(req,timeout=200) as response:
            row = json.load(response)
        assert row['case']==key
        rows.append(dict(row,rules=decide(row["program"]),expected=EXPECTED[key]))
    scores = {k:dict(matches=sum(r[k]==r['expected'] for r in rows),
                     missed=sum(r['expected']=='A' and r[k]!='A' for r in rows),
                     false_alerts=sum(r['expected']!='A' and r[k]=='A' for r in rows))
              for k in ('bare','rules','guard')}
    return dict(utc=datetime.now(timezone.utc).isoformat(),scores=scores,rows=rows)

if __name__=='__main__':
    import sys
    print(json.dumps(evaluate(sys.argv[1]),indent=2))
