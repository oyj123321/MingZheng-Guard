"""Build an offline, synthetic-only GitHub Pages demo."""
from guard import app
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

setup="""
const sel=field('sample').cloneNode(true)
sel.id='orb-publicCases';sel.removeChild(sel.lastElementChild)
const label=put($('form15'),'label','选择合成病例')
label.append(sel);$('grid20').before(label)
sel.onchange=()=>{
 select22(-1)
 clear();field('sample').selectedIndex=sel.selectedIndex
 field('input').value=samples[sel.selectedIndex];field('draft').value='黄芪、陈皮';field('ok').checked=true
 copy15();render15(0)
}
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
        assert [f for f in ai['facts'] if f['source']=='程序']==scan['facts']
    masks=[int(p.stem[1:]) for p in Path('docs/ct').glob('m*.webp')]
    assert len(masks)==56 and all(Path(f'docs/ct/{i}.webp').is_file() for i in range(1,562))
    public=dict(runs=runs,masks=sorted(masks),kb=json.loads(Path('public_rules.json').read_text('utf8')),rules=json.loads(Path('rules.json').read_text('utf8'))['rules'])
    road=[client.post('/api/intake',headers={'X-Guard':'synthetic'},json={'text':c[2],'model':False}).json for c in page.evaluate('cases22')]
    assert len(road)==4 and all(x['records'] for x in road)
    data=json.dumps(dict(road22=road,scans=scans,publicData=public),ensure_ascii=False).replace('<',r'\u003c')
    html=html.replace('const playback=null','const playback='+data,1)
    html=html.replace('<html lang="zh-CN">',"""<html lang="zh-CN"><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">""",1)
    html=html.replace('已提供合成示例，可直接核查或替换。请勿输入真实患者信息。','公开演示 · AI 提取采用真实历史回放，规则与检索在本地运行。仅限合成病例。')
    html=html.replace('if(!playback&&![',setup+Path('pages_ui.js').read_text('utf8')+'\nif(![',1).replace("$('switch15').hidden=!!playback","$('switch15').hidden=false")
    html=html.replace("$('note15').readOnly=$('rx15').readOnly=!!intake012","$('note15').readOnly=true;$('publicCases').selectedIndex=selected22>=0?-1:field('sample').selectedIndex")
    html=html.replace('明证 Guard · 复诊工作台','明证 Guard · 公开演示')
    html=html.replace("const updated=mergeCandidates(facts,d.facts,model,d.origin)",'''const updated=mergeCandidates(facts,d.facts,model,d.origin)
 if(selected22<0){
 const recorded=playback.publicData.runs[$('sample').selectedIndex].scan
 mergeCandidates(facts,recorded.facts,true,recorded.origin)
 extraction=recorded.trace}else extraction=d.trace''').replace('extraction=d.trace;modelStatus=', 'modelStatus=')
    html=html.replace("modelStatus=playback?'离线回放 · 固定程序扫描'", "modelStatus=playback?(selected22>=0?'合成病例 · 本地程序核查':'离线回放 · 固定程序扫描')")
    html=html.replace('离线回放 · 固定程序扫描','AI 历史回放 · 本地规则').replace('离线回放 · 检索已停用','医学资料 · 本地检索 ↗').replace("$('ref').disabled=!!playback","$('ref').disabled=false")
    html=html.replace(" for(const c of lastResult.cards){"," if(selected22<0)replayFacts()\n for(const c of lastResult.cards){")
    html=html.replace("'回放 · +'+frame.at+'s'","'历史回放 · '+(i+1)").replace('▶ 回放本次核查','▶ AI 核查回放')
    html=html.replace("   for(const c of ordered)card(c,out)","   for(const c of ordered)card(c,out)\n   put(out,'button','医学资料检索 ↗','networkAction').onclick=localSearch")
    html=html.replace('窗显及可选叠加','固定窗显 · 有损压缩 · 可选标注').replace('快速提取 \x27+facts.length','合并提取 \x27+facts.length')
    path=Path('docs/index.html').resolve()
    path.parent.mkdir(exist_ok=True)
    assert 'connect-src' in html and 'const playback=null' not in html
    path.write_text('\n'.join(line.rstrip() for line in html.split('\n')).rstrip()+'\n','utf8')
    errors=[]
    p=browser.new_page()
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    p.set_viewport_size(dict(width=390,height=844))
    p.goto(path.as_uri())
    print(errors,flush=True)
    p.click('#orb-publicSearch')
    p.fill('#orb-queryLocal','伊立替康 贯叶连翘')
    assert 'DailyMed' in p.inner_text('#orb-modal')
    p.fill('#orb-queryLocal','zzzzNoMatch')
    assert '匹配 0 条' in p.inner_text('#orb-modal')
    p.click('#orb-close')
    p.click('#orb-ct')
    p.get_by_text('312 / 561',exact=True).wait_for()
    p.check('#orb-maskCT')
    p.get_by_text('312 / 561',exact=True).wait_for()
    for key,z in [('Home',1),('End',561)]:
        p.locator('#orb-planeCT').press(key)
        p.get_by_text(f'{z} / 561',exact=True).wait_for()
    p.click('#orb-closeCT')
    for i in range(7):
        p.select_option('#orb-publicCases',index=i)
        p.click('#orb-next15')
        p.wait_for_selector('#orb-reel')
        assert 'AI 候选' in p.locator('#orb-history17').text_content()
        assert p.locator('#orb-history17').text_content().count('AI 候选')==sum(f['source']=='模型' for f in runs[i]['scan']['facts'])
        p.click('#orb-reelPlay')
        p.locator('#orb-seek').press('End')
        p.click('#orb-back15')
    p.click('#orb-next15')
    p.click('#orb-next15')
    p.click('#orb-next15')
    p.wait_for_selector('#report #content')
    p.keyboard.press('Escape')
    p.set_viewport_size(dict(width=1440,height=900))
    p.click('#orb-go17')
    p.click('#orb-atlas')
    print(p.inner_text('#atCounts'),errors)
    assert not errors
    browser.close()
