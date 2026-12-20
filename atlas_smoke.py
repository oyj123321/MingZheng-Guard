"""Exercise production graph and patient separation. No model required."""
import os
import sys
import threading
from playwright.sync_api import sync_playwright, expect

if len(sys.argv)>1:
    url=sys.argv[1]
else:
    from guard import app
    from werkzeug.serving import make_server
    server=make_server('127.0.0.1',0,app)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(server.server_port)

with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':1440,'height':920})
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url.rstrip('/')+'/#professional')
    expect(p.locator('#preview')).to_be_enabled()
    p.click('#orb-atlas')
    print(errors,p.inner_text('#atCounts'))
    expect(p.locator('#atInfo')).to_contain_text('伊立替康 × 圣约翰草')
    p.wait_for_timeout(400)
    if os.getenv('GUARD_SHOT'):
        p.screenshot(path=os.environ['GUARD_SHOT'])
    expect(p.locator('#atScale')).to_have_text('100%')
    p.click('#atOut')
    expect(p.locator('#atScale')).to_have_text('80%')
    p.click('#atIn')
    p.click('#atFit')
    expect(p.locator('#atScale')).to_have_text('100%')
    p.click('#atCase')
    expect(p.locator('#atScale')).to_have_text('100%')
    p.click('#atReplay')
    expect(p.locator('#atStatus')).to_contain_text('REPLAY')
    if os.getenv('GUARD_LIVE'):
        p.click('#atRun')
        expect(p.locator('#atStatus')).to_contain_text('RUNNING')
        expect(p.locator('#atRun')).to_be_enabled(timeout=470000)
        expect(p.locator('#atStatus')).to_contain_text('REVIEW')
        assert p.evaluate("runs.at(-1).trace.slice(-2).every(x=>x.status==='完成') && runs.at(-1).trace.at(-1).id==='RAG'")
        assert p.evaluate("modelStatus.includes('模型候选')")
        print(p.evaluate("runs.at(-1).trace.slice(-2)"))

    p.click('#atInfo button')
    if len(sys.argv)>1 or os.getenv('GUARD_KB'):
        expect(p.locator('#atInfo mark')).to_contain_text('wort')
    p.fill('#atSearch','CYP3A')
    p.locator('#atRelated button').filter(has_text='CYP3A').first.click()
    expect(p.locator('#atInfo')).to_contain_text('Table 1')
    p.click('#atClose')
    p.click('#orb-edit')
    p.fill('#input','2026-11-01 患者目前服用华法林。\n2026-11-05 患者否认使用人参。')
    p.check('#ok')
    p.click('#scan')
    p.click('#back14')
    expect(p.locator('#preview')).to_be_enabled()
    p.click('#orb-atlas')
    expect(p.locator('#atInfo')).to_contain_text('含否认记录')
    p.click('#atCompare')
    expect(p.locator('.atDiff')).to_contain_text('无此查证线索')
    p.click('#atFit')
    expect(p.locator('#atInfo')).to_contain_text('含否认记录')
    p.click('#atClose')
    p.click('#orb-med')
    p.fill('#draft','大蒜')
    p.click('#back14')
    p.click('#orb-atlas')
    expect(p.locator('#atInfo')).to_contain_text('含拟用成分')
    p.set_viewport_size({'width':375,'height':820})
    p.click('#atHits')
    expect(p.locator('#atRelated button')).to_have_count(71)
    assert p.locator('#atlas').evaluate('x=>x.scrollWidth<=x.clientWidth+1')
    p.click('#atClose')
    p.click('[data-view=left]')
    p.select_option('#orb-cases',index=3)
    expect(p.locator('.meter.urgent')).to_be_visible()
    p.click('#orb-atlas')
    expect(p.locator('#atInfo')).to_contain_text('匹配 0 条')
    p.click('#atClose')
    p.goto(url.rstrip('/')+'/#ontology')
    expect(p.locator('#atlas')).to_be_visible()
    assert not errors,errors
    print('atlas checks passed')
    b.close()
