"""Run from the repository root. No expected outcomes in input to any strategy."""
import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess
import time
from collect import prompts_for
from intake import records,scan,validate
from knowledge import DATA
from policy import load
from rulebook import payload
from scenarios import paired,corpus
from pilot import digest

ARMS=dict(A='Qwen 直接分类',B='程序与规则',C='Qwen 提取＋规则',D='词典检索＋Qwen',
          E='提取＋独立核验＋规则',F='Guard 合并与主动核验')
BOOK=dict(json.loads(payload()),knowledge=DATA,policy=load({r['id'] for r in DATA['references']}))


def captures(path):
    if not path:
        return {}
    indexed={}
    for line in Path(path).read_text('utf-8-sig').splitlines():
        row=json.loads(line)
        key=row['id'],row['arm']
        if key in indexed:
            raise ValueError('duplicate capture '+str(key))
        indexed[key]=row
    return indexed


def jobs(sample, arm, cache, stress=False):
    start=time.perf_counter()
    rows=records(sample['text'])
    program=list(scan(rows)) if arm in ('B','F') else []
    model=[]
    meta=dict(id=sample['id'],kind=sample['kind'],family=sample['family'],arm=arm,
              expected=sample['expected'],sha=sample['sha'],tokens=0,modelMs=0,status='ok')
    if arm!='B' and not stress:
        key=arm if arm in ('A','D') else 'extract'
        entry=cache.get((sample['id'],key))
        if not entry:
            return dict(meta,status='skipped',reason='无采集记录'),None
        if entry['sha']!=sample['sha'] or entry['promptHash']!=digest(prompts_for(sample['text'])[key]):
            raise ValueError('input or prompt mismatch '+sample['id'])
        meta.update(tokens=entry.get('tokens'),modelMs=entry['ms'],
                    model=entry['model'],promptHash=entry['promptHash'])
        if entry.get('error'):
            return dict(meta,status='failed',reason=entry['error']),None
        if arm in ('A','D'):
            raw=entry['raw']
            if raw not in ('A','B','C'):
                return dict(meta,status='failed',reason='输出非指定标签'),None
            return dict(meta,label=raw,tools=0,ms=0),None
        try:
            model,meta['discarded']=validate(rows,entry['raw'])
        except ValueError:
            return dict(meta,status='failed',reason='提取格式错误'),None
    meta['inputMs']=round(1000*(time.perf_counter()-start),3)
    return meta,dict(arm=arm,rows=rows,program=program,model=model,
                     modelName=meta.get('model'),promptHash=meta.get('promptHash'))


def engine(items):
    data=json.dumps(dict(book=BOOK,items=items),ensure_ascii=False).encode()
    proc=subprocess.run(['node','evaluate.js'],input=data,stdout=subprocess.PIPE,check=True,timeout=60)
    output=json.loads(proc.stdout)
    if len(output)!=len(items):
        raise ValueError('incomplete output')
    return output


def classify(row):
    if row['status']!='ok':
        return row.get('reason','执行失败')
    if row['label']==row['expected']:
        return ''
    if row['arm'] in ('A','D'):
        return '模型直接分类' if row['arm']=='A' else '检索后分类'
    if row.get('discarded'):
        return '提取或原文定位'
    if row.get('issues'):
        return '证据分歧与核验'
    if row['kind'] in ('family','past','uncertain','planned','stopped','negated','deny','conflict'):
        return '主体、否定或时间'
    if not row.get('state'):
        return '实体漏提'
    return '提取或规则判定'


def evaluate(samples,arms,cache,stress=False):
    result,items,pending=[],[],[]
    for sample in samples:
        for arm in arms:
            row,item=jobs(sample,arm,cache,stress)
            result.append(row)
            if item:
                pending.append(row)
                items.append(item)
    for row,out in zip(pending,engine(items)):
        if out.get('error') or out.get('failed'):
            row.update(status='failed',reason=out.get('error','工具故障'))
        row.update(out)
    for row in result:
        row['reason']=classify(row)
        row['totalMs']=round(row.get('ms',0)+row.get('inputMs',0)+row['modelMs'],2)
    return result


def metrics(rows):
    valid=[r for r in rows if r['status']=='ok']
    def count(y,p):
        return sum((r['expected']=='A')==y and (r['label']=='A')==p for r in valid)
    def ratio(a,b):
        return round(a/b,4) if b else None
    tp,fp,fn=count(True,True),count(False,True),count(True,False)
    return dict(n=len(rows),ok=len(valid),correct=sum(r['label']==r['expected'] for r in valid),
                skipped=sum(r['status']=='skipped' for r in rows),
                failed=sum(r['status']=='failed' for r in rows),tp=tp,fp=fp,fn=fn,
                precision=ratio(tp,tp+fp),recall=ratio(tp,tp+fn),f1=ratio(2*tp,2*tp+fp+fn),
                unknownAsNegative=sum(r['label']=='B' and r['expected']=='C' for r in valid),
                spanRate=ratio(sum(r.get('matched',0) for r in valid),sum(r.get('refs',0) for r in valid)),
                tokens=sum(r.get('tokens') or 0 for r in valid),
                avgMs=ratio(sum(r['totalMs'] for r in valid),len(valid)),
                tools=sum(r.get('tools',0) for r in valid),
                queued=sum(r.get('questions',0) for r in valid))


def faults():
    # Positive and negative controls. Faults are deliberately injected, not patient cases.
    cases=[]
    for sample in paired()[:2]:
        _,base=jobs(sample,'F',{},True)
        try:
            validate(base['rows'],'broken')
        except ValueError:
            cases.append(dict(id=sample['id'],test='格式错误拦截',passed=True))
        else:
            cases.append(dict(id=sample['id'],test='格式错误拦截',passed=False))
        _,lost=validate(base['rows'],json.dumps([['R2','草药','虚构片段','当前']]))
        cases.append(dict(id=sample['id'],test='虚构证据拦截',passed=lost==1))
        bad=dict(base,program=[dict(f,start=f['start']+1) for f in base['program']])
        a,b=engine([dict(base,fault='tool'),bad])
        cases.append(dict(id=sample['id'],test='工具异常转人工',
                          passed='interaction' in a['failed'] and '转人工' in a['title']))
        cases.append(dict(id=sample['id'],test='错位证据核验',
                          passed=any(i['tool']=='原文' for i in b['issues'])))
    return cases


def report(path=None):
    paired_rows=evaluate(paired(),ARMS,captures(path))
    stress=evaluate(corpus(),'F',{},True)
    checks=faults()
    return dict(version='0.9.9',arms=ARMS,
                versions={k:BOOK[k]['sha256'] for k in ('knowledge','policy')},
                ruleHash=BOOK['sha256'],
                sources={p:digest(Path(p).read_text('utf8')) for p in
                         ('agent.js','patient.js','evaluate.js','verification.js','router.js',
                          'intake.py','scenarios.py','collect.py','benchmark.py')},
                summary={arm:metrics([r for r in paired_rows if r['arm']==arm]) for arm in ARMS},
                stress=metrics(stress),faults=checks,pairedRows=paired_rows,stressRows=stress,
                attribution=Counter(r['reason'] for r in paired_rows+stress if r['reason']))


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--capture')
    cli.add_argument('--html')
    cli.add_argument('--output',required=True)
    args=cli.parse_args()
    data=report(args.capture)
    Path(args.output).write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    if args.html:
        text={s['id']:s['text'] for s in corpus()}
        digest_data={k:v for k,v in data.items() if not k.endswith('Rows')}
        digest_data['models']=sorted({r['model'] for r in data['pairedRows'] if r.get('model')})
        digest_data['errors']=[dict(r,text=text[r['id']]) for r in data['pairedRows']+data['stressRows'] if r['reason']]
        encoded=json.dumps(digest_data,ensure_ascii=False).replace('<',r'\u003c')
        Path(args.html).write_text(Path('report.html').read_text('utf8').replace('__RESULT__',encoded),encoding='utf8')
    for k,v in [*data['summary'].items(),('stress',data['stress'])]:
        print(k,v['correct'],v['ok'],v['failed'],v['skipped'],'miss',v['fn'],'extra',v['fp'])
    print(data['attribution'])
    if not all(c['passed'] for c in data['faults']) or data['stress']['failed']:
        raise SystemExit(1)
