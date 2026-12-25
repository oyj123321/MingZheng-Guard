"""Build an offline, synthetic-only GitHub Pages demo."""
from guard import app
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

setup="""
const gHist=put($('caseSelect27'),'optgroup','');gHist.label='历史 AI 回放测试集（开发归档）'
Array.from(field('sample').options).slice(0,-1).forEach((o,idx)=>{
 const opt=put(gHist,'option','AI 回放 · '+o.textContent)
 opt.value='sample:'+idx
})
$('ai16').checked=false
for(const el of [$('ai16').parentElement,$('ok15').parentElement,$('full15').parentElement,$('quick13'),$('clinic'),$('live'),field('openKB'),field('openCompare')])if(el)el.style.setProperty('display','none','important')
"""

with sync_playwright() as pw:
    client=app.test_client()
    html=client.get('/').get_data(as_text=True).replace(' data-ct>', '>')
    browser=pw.chromium.launch()
    page=browser.new_page()
    page.route('http://demo.test/',lambda r:r.fulfill(content_type='text/html; charset=utf-8',body=html))
    page.goto('http://demo.test/')
    scans=[]
    for note in page.evaluate('samples')[:-1]:
        r=client.post('/api/intake',headers={'X-Guard':'synthetic'},json={'text':note,'model':False})
        assert r.status_code==200
        scans.append(r.json)
    assert len(scans)==7
    runs=json.loads(Path('pages_replays.json').read_text('utf8'))
    assert [r['note'] for r in runs]==page.evaluate('samples')[:-1]
    for r,scan in zip(runs,scans):
        ai=r['scan']
        assert ai['records']==scan['records'] and ai['trace'][-1]['status']=='完成'
        # Preserve replay compatibility when new patterns (e.g. PDAC) match additional facts.
        assert all(f in scan['facts'] for f in ai['facts'] if f['source']=='程序')
    masks=[int(p.stem[1:]) for p in Path('docs/ct').glob('m*.webp')]
    assert len(masks)==56 and all(Path(f'docs/ct/{i}.webp').is_file() for i in range(1,562))
    public=dict(runs=runs,masks=sorted(masks),kb=json.loads(Path('public_rules.json').read_text('utf8')),rules=json.loads(Path('rules.json').read_text('utf8'))['rules'])
    road=[client.post('/api/intake',headers={'X-Guard':'synthetic'},json={'text':c[2],'model':False}).json for c in page.evaluate('cases22')]
    assert len(road)==5 and all(x['records'] for x in road)
    data=json.dumps(dict(road22=road,scans=scans,publicData=public),ensure_ascii=False).replace('<',r'\u003c')
    html=html.replace('const playback=null','const playback='+data,1)
    html=html.replace('<html lang="zh-CN">',"""<html lang="zh-CN"><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">""",1)
    html=html.replace('贴合门诊 10 分钟节奏 · 仅作 HIS 处方前安全预览，请勿输入真实患者信息。','公开演示 · 本地规则与概念检索实时运行，历史病例含 AI 回放。仅限合成病例。')
    html=html.replace('if(!playback&&![',setup+Path('pages_ui.js').read_text('utf8')+'\nif(![',1)
    html=html.replace('明证 Guard · 复诊工作台','明证 Guard · 公开演示')
    html=html.replace("const updated=mergeCandidates(facts,d.facts,model,d.origin)",'''const updated=mergeCandidates(facts,d.facts,model,d.origin)
 if(selected22<0&&playback.publicData.runs[$('sample').selectedIndex]){
 const recorded=playback.publicData.runs[$('sample').selectedIndex].scan
 mergeCandidates(facts,recorded.facts,true,recorded.origin)
 extraction=recorded.trace}else extraction=d.trace''').replace('extraction=d.trace;modelStatus=', 'modelStatus=')
    html=html.replace("modelStatus=playback?'离线回放 · 固定程序扫描'", "modelStatus=playback?(selected22>=0?'合成病例 · 本地程序核查':'离线回放 · 固定程序扫描')")
    html=html.replace('离线回放 · 固定程序扫描','AI 历史回放 · 本地规则').replace('离线回放 · 检索已停用','医学资料 · 本地检索 ↗').replace("$('ref').disabled=!!playback","$('ref').disabled=false")
    html=html.replace(" for(const c of lastResult.cards){"," if(selected22<0)replayFacts()\n for(const c of lastResult.cards){")
    html=html.replace('窗显及可选叠加','固定窗显 · 有损压缩 · 可选标注').replace('快速提取 \x27+facts.length','合并提取 \x27+facts.length')
    path=Path('docs/index.html').resolve()
    path.parent.mkdir(exist_ok=True)
    assert 'connect-src' in html and 'const playback=null' not in html
    path.write_text('\n'.join(line.rstrip() for line in html.split('\n')).rstrip()+'\n','utf8')
    errors=[]
    p=browser.new_page()
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(5000)
    p.set_viewport_size(dict(width=1280,height=900))
    p.goto(path.as_uri())
    # 1. Verify default main demo case & unified search modal
    assert p.locator('#orb-rxBody27 tr').count()==11
    p.click('#orb-searchBtn27')
    p.fill('#orb-queryLocal','何首乌')
    modal_txt=p.inner_text('#orb-modal')
    assert 'CONCEPT:HSW' in modal_txt and 'LiverTox' in modal_txt
    p.fill('#orb-queryLocal','伊立替康 利伐沙班')
    assert 'CYP3A4' in p.inner_text('#orb-modal') and '未命中直接配对不代表临床安全' in p.inner_text('#orb-modal')
    p.fill('#orb-queryLocal','首乌藤')
    assert '严禁自动合并' in p.inner_text('#orb-modal')
    p.click('#orb-close')
    # 2. Verify CT viewer
    p.click('#orb-ct')
    p.get_by_text('312 / 561',exact=True).wait_for()
    p.check('#orb-maskCT')
    for key,z in [('Home',1),('End',561)]:
        p.locator('#orb-planeCT').press(key)
        p.get_by_text(f'{z} / 561',exact=True).wait_for()
    p.click('#orb-closeCT')
    # 3. Verify Main Demo Case review, inline chips, 2D evidence graph, Gate 1 & white Rp. sheet
    p.click('#orb-next15')
    p.wait_for_selector('#orb-gate27')
    out_txt=p.inner_text('#orb-output15')
    assert '圣约翰草' in out_txt and '黄药子' in out_txt and '何首乌' in out_txt and '出血风险留意' in out_txt
    assert p.locator('#orb-next15').is_disabled()
    p.check('#orb-gateConfirm27')
    p.fill('#orb-gateReason27','已告知停用圣约翰草并加查肝功胆红素，门诊双签把关')
    assert p.locator('#orb-next15').is_disabled()
    p.fill('#orb-signoff28 input[type=text]','张医师')
    p.check('#orb-signoff28 input[type=checkbox]')
    assert not p.locator('#orb-next15').is_disabled()
    p.click('#orb-next15')
    p.wait_for_selector('#report #content .rp-sheet')
    rp_txt=p.inner_text('#report #content')
    assert '处方前安全核对附单' in rp_txt and '执业医师手写双签' in rp_txt and '调配' in rp_txt
    assert '执业医师签核：张医师' in rp_txt
    p.keyboard.press('Escape')
    # 4. Verify Demo Case 2 (Fuzi Lizhong Wan patent medicine decomposition)
    p.click('#orb-back15')
    p.select_option('#orb-caseSelect27','case:1')
    assert 'Z20044273' not in p.locator('#orb-rxBody27 tr').first.inner_text()
    p.click('#orb-next15')
    p.wait_for_selector('#orb-gate27')
    c2_txt=p.inner_text('#orb-output15')
    assert '甘草 × 海藻' in c2_txt and '同名成分重复 · 党参' in c2_txt
    # 5. Verify Demo Case 4 (low-risk zero-friction pass + no double-sign box)
    p.click('#orb-back15')
    p.select_option('#orb-caseSelect27','case:3')
    p.click('#orb-next15')
    p.wait_for_selector('#orb-gate27')
    assert '无 L1 红灯 · 签核后可输出' in p.inner_text('#orb-gate27')
    assert p.locator('#orb-next15').is_disabled()
    p.fill('#orb-signoff28 input[type=text]','李医师')
    p.check('#orb-signoff28 input[type=checkbox]')
    p.click('#orb-next15')
    p.wait_for_selector('#report #content .rp-sheet')
    assert '执业医师手写双签' not in p.inner_text('#report #content')
    assert '执业医师签核：李医师' in p.inner_text('#report #content')
    p.keyboard.press('Escape')
    # 6. Verify 7 historical AI replays in folded optgroup still run cleanly
    p.click('#orb-back15')
    for i in range(7):
        p.select_option('#orb-caseSelect27',f'sample:{i}')
        p.click('#orb-next15')
        p.wait_for_selector('#orb-gate27')
        p.click('#orb-back15')
    assert not errors,errors
    print('docs/index.html built & verified cleanly!')
    browser.close()
