import json
import os
import re
from pathlib import Path
from flask import Flask, jsonify, abort, request
from orbit_ui import themed
from public_book import DATA as PUBLIC, passage
from cases import NOTES, fingerprint

app=Flask(__name__,static_folder=None)
ROOT=Path(__file__).parent
@app.get('/demo-ct/<int:z>')
def demo_ct(z):
    import os
    folder=os.getenv('GUARD_CT_DEMO')
    if not folder or not 1<=z<=561:
        abort(404)
    import numpy as np
    def plane(name,dtype):
        with (Path(folder)/name).open('rb') as stream:
            stream.seek(352+(z-1)*512*512*np.dtype(dtype).itemsize)
            data=np.fromfile(stream,dtype,count=512*512)
            if data.size!=512*512:
                abort(503)
            return data.reshape(512,512)
    # PANORAMA 100002_00001 only. Raw axial plane, identity scaling, no header.
    image=plane('ct.nii','<i2')
    mask=plane('mask.nii','<f8')==1
    return app.response_class(image.tobytes()+np.packbits(mask).tobytes(),
        mimetype='application/octet-stream',headers={'Cache-Control':'private, max-age=3600'})

RULE='HDI-001@0.1'
ALIASES=[r'camptosar|irinotecan|伊立替康',r"st\. john['’]s wort|圣约翰草|贯叶连翘"]
LABELS=['伊立替康','圣约翰草']
STATUS=dict(A='当前使用',B='明确否认',C='既往使用',D='信息不足',X='证据冲突')
CASES=['active','denied','unclear','unknown']


def extract(key,index,replay):
    note=NOTES[key]
    matches=list(re.finditer(ALIASES[index],note,re.I))
    state=('D' if not matches else 'B' if '否认' in note else 'C' if '曾服' in note
           else 'A' if re.search('当前方案|仍在服用',note) else 'D')
    item=replay.get('items',{}).get(key,{})
    v=item.get('vote')
    if item.get('hash')!=fingerprint(key) or v not in ['A','B','C','D']:
        v=None
    return dict(id=key,label=LABELS[index] if matches else '成分未知',text=note,
                spans=[[m.start(),m.end()] for m in matches],lookup=STATUS[state],
                model=STATUS.get(v,'无有效回放'),code=state if not v or v==state else 'X',
                verified=v==state)


def check(case,omit,replay):
    if case not in CASES or omit not in ['none','drug','herb']:
        raise ValueError()
    rows=[extract(k,i,replay) for i,k in enumerate(['therapy',case])]
    for r,name in zip(rows,['drug','herb']):
        r['included']=name!=omit
    a,b=[r['code'] if r['included'] else 'D' for r in rows]
    degraded=any(not r['verified'] for r in rows if r['included'])
    if omit!='none':
        title='缺少用药证据'
        action='模拟移除后无法核对组合。请核实原始用药记录。'
    elif 'X' in [a,b]:
        title='证据冲突 · 优先复核'
        action='两路提取结果不一致，保留潜在交互提示。请核实原句和用药状态。'
    elif a==b=='A':
        title='潜在相互作用 · 优先复核'
        action='圣约翰草可能降低伊立替康活性代谢物 SN-38 的暴露量。请由肿瘤科或临床药师复核。'
    elif b=='B':
        title='本条规则未命中'
        action='记录中明确否认使用圣约翰草。仅核对这一组合，不能据此认定其他用药安全。'
    elif b=='C':
        title='停用时间待核实'
        action='既往使用不能排除近期影响。请核对末次使用日期与治疗时间。'
    else:
        title='成分未知 · 无法判定'
        action='请补充产品名称和成分表。未知不等于安全。'
    return dict(rule=RULE,rows=rows,title=title,action=action,degraded=degraded,
                source='PMID 12189228',model=replay.get('model','离线不可用'))


@app.get('/')
def home():
    from rulebook import payload
    from knowledge import DATA
    from policy import load
    try:
        config=payload()
        config=json.dumps(dict(json.loads(config),knowledge=DATA,publicRules=dict(PUBLIC,entities=DATA['entities']),policy=load({r["id"] for r in DATA["references"]})),ensure_ascii=False).replace('<',r'\u003c')
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        return '核查规则加载失败，无法执行，请转人工核查。',503
    agent='\n'.join((ROOT/n).read_text(encoding='utf-8-sig') for n in ['ontology.js','agent.js','router.js','verification.js','patient.js','review099.js','evidence010.js'])
    agent="const catalog26="+(ROOT/'products26.json').read_text('utf8').replace('<',r'\u003c')+";\nconst concepts27="+(ROOT/'concepts27.json').read_text('utf8').replace('<',r'\u003c')+";\n"+agent
    workflow='\n'.join((ROOT/n).read_text(encoding='utf-8-sig') for n in ['atlas.js','network.js','workflow.js','clinic.js','clinical013.js','visit012.js','audit013.js'])
    css = (ROOT/'desk.html').read_text(encoding='utf8').split('<style>')[1].split('</style>')[0] + (ROOT/'atlas.css').read_text(encoding='utf8')
    return themed((ROOT/'visit.html').read_text(encoding='utf-8-sig'), 'visit').replace('<div id="orbit">','<div id="orbit" data-ct>' if os.getenv('GUARD_CT_DEMO') else '<div id="orbit">').replace('__ORBIT__',(ROOT/'orbit.html').read_text(encoding='utf8')).replace('__ORBIT_JS__',(ROOT/'orbit.js').read_text(encoding='utf8').replace('/* ACTIVE23 */',(ROOT/'active23.js').read_text('utf8'))).replace('__STYLE__',css).replace('__ENGINE__',agent).replace('__WORKFLOW__',workflow).replace('__CONFIG__',config), {'Cache-Control':'no-store'}


@app.get('/api/atlas/label/<int:index>')
def label_passage(index):
    try:
        return jsonify(passage(index))
    except (LookupError, OSError, ValueError, TypeError):
        abort(404)


@app.get('/demo')
def demo():
    from workbench import render
    return render(), {'Cache-Control':'no-store'}


@app.get('/bench')
def benchmark_page():
    return themed((ROOT/'benchmark.html').read_text(encoding='utf8'), 'bench')


@app.get('/lab')
def lab():
    return themed((ROOT/'index.html').read_text(encoding='utf8'), 'lab')


@app.get('/workstation')
def workstation():
    return (ROOT/'workstation.html').read_text(encoding='utf-8'), {'Cache-Control':'no-store'}


@app.get('/api/check')
def api():
    if set(request.args)-{'case','omit'}:
        abort(400)
    try:
        replay=json.loads((ROOT/'replay.json').read_text())
        if not isinstance(replay.get('items'),dict):
            replay={}
    except (OSError,ValueError,AttributeError):
        replay={}
    try:
        return jsonify(check(request.args.get('case','active'),request.args.get('omit','none'),replay))
    except ValueError:
        abort(400)

from routes import register
register(app)
from assist099 import api as assist_api
app.register_blueprint(assist_api)
from rag010 import bp as rag_api
app.register_blueprint(rag_api)
