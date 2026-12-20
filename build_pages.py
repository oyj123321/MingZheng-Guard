"""Build an offline, synthetic-only GitHub Pages demo."""
from guard import app
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

setup="""
const sel=field('sample').cloneNode(true)
sel.id='orb-publicCases';sel.removeChild(sel.lastElementChild)
const label=put($('form15'),'label','选择合成病例')
label.append(sel);$('note15').parentElement.before(label)
sel.onchange=()=>{
 clear();field('sample').selectedIndex=sel.selectedIndex
 field('input').value=samples[sel.selectedIndex];field('draft').value='黄芪、陈皮';field('ok').checked=true
 copy15();render15(0)
}
$('ai16').checked=false
for(const el of [$('ai16').parentElement,$('ok15').parentElement,$('full15').parentElement,$('quick13'),$('clinic'),$('kb'),$('live'),field('openKB'),field('openCompare')])if(el)el.style.setProperty('display','none','important')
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
    data=json.dumps(dict(scans=scans),ensure_ascii=False).replace('<',r'\u003c')
    html=html.replace('const playback=null','const playback='+data,1)
    html=html.replace('<html lang="zh-CN">',"""<html lang="zh-CN"><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">""",1)
    html=html.replace('已提供合成示例，可直接核查或替换。请勿输入真实患者信息。','公开演示 · 预存病历提取结果，浏览器本地执行规则。无实时 AI 或在线检索，请勿输入真实资料。')
    html=html.replace('if(!playback&&![',setup+'if(![',1).replace("$('switch15').hidden=!!playback","$('switch15').hidden=false")
    html=html.replace("$('note15').readOnly=$('rx15').readOnly=!!intake012","$('note15').readOnly=true;$('publicCases').selectedIndex=field('sample').selectedIndex")
    html=html.replace('明证 Guard · 复诊工作台','明证 Guard · 公开演示')
    path=Path('docs/index.html').resolve()
    path.parent.mkdir(exist_ok=True)
    assert 'connect-src' in html and 'const playback=null' not in html
    path.write_text('\n'.join(line.rstrip() for line in html.split('\n')).rstrip()+'\n','utf8')
    errors=[]
    p=browser.new_page()
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    p.goto(path.as_uri())
    print(errors,flush=True)
    for i in range(7):
        p.select_option('#orb-publicCases',index=i)
        p.click('#orb-next15')
        p.wait_for_selector('#orb-reel')
        p.click('#orb-back15')
    p.click('#orb-next15')
    p.click('#orb-next15')
    p.click('#orb-next15')
    p.wait_for_selector('#report #content')
    p.keyboard.press('Escape')
    p.click('#orb-go17')
    p.click('#orb-atlas')
    print(p.inner_text('#atCounts'),errors)
    assert not errors
    browser.close()
