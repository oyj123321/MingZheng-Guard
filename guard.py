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
@app.get('/workstation')
def home():
    return (ROOT/'workstation.html').read_text(encoding='utf-8'), {'Cache-Control':'no-store'}


@app.get('/api/workstation/rules')
def workstation_rules():
    """Return real Guard + DailyMed rule catalog for the unified blue-white Evidence Library."""
    items = []
    try:
        rj = json.loads((ROOT/'rules.json').read_text(encoding='utf-8'))
        for r in rj.get('rules', []):
            if not (r.get('left') or r.get('right')):
                continue
            gov = r.get('governance') or {}
            items.append({
                'rule_id': r['id'],
                'severity': gov.get('severity', 'L2'),
                'title': r.get('title', r['id']),
                'mechanism': gov.get('section', r.get('tool', '临床规则')),
                'source': r.get('source', ''),
                'url': r.get('url', ''),
            })
    except OSError:
        pass
    # Core TCM / clinical red flags (aligned with Guard v0.28 + Zoe v1)
    core_tcm = [
        {'rule_id':'OBS-SKIN','severity':'L1','title':'胰腺癌复诊皮肤瘙痒红旗（缺近期肝功/胆红素）','mechanism':'急症红旗 / 胆道梗阻','source':'Guard v0.28 · 独立红旗防漏报'},
        {'rule_id':'OBS-NECK','severity':'L1','title':'胰腺癌复诊颈部肿大红旗（排查淋巴结转移）','mechanism':'急症红旗 / 肿瘤进展','source':'Guard v0.28 · 独立红旗防漏报'},
        {'rule_id':'TCM-HSW-RAW','severity':'L1','title':'生何首乌 / 未标明生制规格（排除首乌藤/夜交藤）','mechanism':'肝毒性 / 炮制','source':'《中国药典》 / NMPA 肝损伤通报'},
        {'rule_id':'TCM-HYZ','severity':'L1','title':'黄药子（散剂直接冲服 / 高危基线）强肝毒风险','mechanism':'肝毒性 / 剂型与剂量','source':'Guard v0.28 / Zoe v1'},
        {'rule_id':'TCM-DUAL-LIVER','severity':'L1','title':'双重高危肝毒中药叠加（9 味肝毒池 ≥2 味）','mechanism':'肝毒性叠加','source':'Guard v0.28 / Zoe v1'},
        {'rule_id':'TCM-GC-HZ','severity':'L2','title':'十八反配伍复核（甘草 × 海藻）','mechanism':'中药配伍禁忌','source':'《中国药典》十八反核对项'},
        {'rule_id':'TCM-19WEI','severity':'L2','title':'十九畏配伍复核（人参 × 五灵脂 / 平消胶囊）','mechanism':'中药配伍禁忌','source':'北京市药监局附录 III CN28-RS'},
        {'rule_id':'TCM-TOX-PROC','severity':'L1','title':'毒性饮片（附子/川乌/草乌/生半夏）炮制与先煎核定','mechanism':'毒性药材 / 炮制先煎','source':'《中国药典》毒性饮片管理要求'},
        {'rule_id':'RX-TEG','severity':'L1','title':'替吉奥（替加氟）× 卡培他滨/氟尿嘧啶（7 天洗脱禁忌）','mechanism':'氟尿嘧啶类叠加毒性','source':'替吉奥胶囊说明书【禁忌】'},
        {'rule_id':'TCM-BLEED','severity':'L3','title':'活血化瘀药（当归/川芎/丹参/红花/三七，排除土三七）× 抗凝/胃炎','mechanism':'出血风险旁注留意','source':'Guard v0.28 临床旁注'},
    ]
    items.extend(core_tcm)
    names = PUBLIC.get('names') or {}
    seen_pairs = set()
    for idx, row in enumerate(PUBLIC.get('rules') or [], 1):
        if len(row) < 4:
            continue
        a, b, sec, mech = str(row[0]), str(row[1]), str(row[2]), str(row[3])
        key = tuple(sorted([a.lower(), b.lower()]))
        if key in seen_pairs or key == ('irinotecan', "st. john's wort"):
            continue
        seen_pairs.add(key)
        cn_a = f"{a}（{names[a]}）" if a in names else a
        cn_b = f"{b}（{names[b]}）" if b in names else b
        sev = 'L1' if mech in ('出血相关资料','联合诱导剂','CYP3A4 诱导','联合抑制剂','抗凝相关资料','代谢抑制') else 'L2'
        items.append({
            'rule_id': f'DM-{idx:03d}',
            'severity': sev,
            'title': f'{cn_a} × {cn_b}',
            'mechanism': mech,
            'source': f'FDA DailyMed:{a} §{sec}',
        })
    return jsonify(total=len(items), rules=items)


@app.post('/api/workstation/check')
def workstation_check():
    from workstation_engine import evaluate_workstation
    obj = request.get_json(silent=True) or {}
    note = str(obj.get('note') or '')
    herbs = obj.get('herbs') if isinstance(obj.get('herbs'), list) else []
    llm_ext = obj.get('llm_extracted') if isinstance(obj.get('llm_extracted'), dict) else None
    return jsonify(evaluate_workstation(note, herbs, llm_extracted=llm_ext))


@app.get('/api/workstation/vocab')
def workstation_vocab():
    """Return real TCM herbs + 493 patent medicines vocabulary for Step 2 autocomplete."""
    from workstation_engine import PRODUCTS_BY_NAME
    herbs_set = {
        "当归","白芍","白术","白蒺藜","白鲜皮","白芷","白及","白蔹","白花蛇舌草","白扁豆","白首乌",
        "川芎","生地黄","熟地黄","何首乌","制何首乌","生何首乌","首乌藤（夜交藤）","黄药子","黄芪","黄芩","黄连","黄柏",
        "防风","荆芥","甘草","炙甘草","海藻","人参","党参","西洋参","五灵脂","附子","制附子","川乌","草乌",
        "生半夏","法半夏","姜半夏","清半夏","玄参","麦冬","天冬","牛膝","丹参","红花","三七","土三七",
        "补骨脂","苍耳子","川楝子","雷公藤","茯苓","柴胡","酸枣仁","陈皮","郁金","丁香","肉桂","桂枝",
        "赤石脂","芒硝","三棱","莪术","瓜蒌","川贝母","浙贝母","细辛","沙参","大黄","枸杞子","山药","牡丹皮","泽泻","山茱萸",
    }
    patents_set = set()
    for row in PRODUCTS_BY_NAME.values():
        nm = str(row.get("name") or "").strip()
        if nm:
            patents_set.add(nm)
        for it in (row.get("items") or []):
            t = str(it).strip()
            if 1 <= len(t) <= 8:
                herbs_set.add(t)
    items = [{"name": n, "kind": "饮片"} for n in sorted(herbs_set)]
    items += [{"name": n, "kind": "中成药"} for n in sorted(patents_set) if n not in herbs_set]
    return jsonify(total=len(items), items=items)


@app.post('/api/workstation/llm_extract')
def workstation_llm_extract():
    from live import api_configured, extract_clinical_cues
    if not api_configured():
        return jsonify(available=False, reason='未配置在线 LLM API'), 200
    obj = request.get_json(silent=True) or {}
    note = str(obj.get('note') or '').strip()
    if not note:
        return jsonify(available=False, reason='病历内容为空'), 200
    try:
        res = extract_clinical_cues(note)
        return jsonify(available=True, **res)
    except Exception as exc:
        app.logger.warning('llm_extract failed: %s', exc)
        return jsonify(available=False, reason='模型接口暂不可用，已回退纯确定性规则引擎'), 200


@app.get('/legacy')
def legacy_home():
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
