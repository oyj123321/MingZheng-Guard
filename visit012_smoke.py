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
    p.on("dialog",lambda d:d.accept())
    p.click('#orb-clinic')
    p.click('#seed12')
    p.fill('[name=本阶段需核指标]','PLT ANC')
    p.fill('[name=有效天数]','3')
    expect(p.locator('#hint12')).to_contain_text('ANC 缺报告')
    expect(p.locator('#hint12')).to_contain_text('PLT 超出')
    p.screenshot(path='Guard012.png')
    p.check('#consent12')
    p.click('#apply12')
    p.wait_for_timeout(900)
    print(errors,p.inner_text('#state'),p.inner_text('#orb-gaps'),p.evaluate('facts.map(f=>[f.name,f.state,f.subject])'))
    expect(p.locator('#orb-gaps')).to_contain_text('出血线索')
    assert p.evaluate("!alerts.some(x=>x.id==='EM-001'&&x.urgent)")
    assert p.input_value('.rag010 input')=='伊立替康 圣约翰草'
    p.locator('#orb-critical13 button').filter(has_text='圣约翰草').click()
    p.get_by_text('A3 规则路径 ↗',exact=True).click()
    expect(p.locator('#atRelated')).to_contain_text('HDI-001')
    p.get_by_text('返回 A3 评估 ↗',exact=True).click()
    expect(p.locator('#orb-proof')).to_contain_text('HDI-001')
    if len(sys.argv)>1:
        import time
        t=time.monotonic()
        p.click('#orb-live')
        expect(p.locator('#orb-live')).to_be_enabled(timeout=210000)
        print('Live',time.monotonic()-t,p.inner_text('#state'),p.inner_text('#orb-ref'))
        assert '候选复核与补漏' in p.inner_text('#state')
        assert p.evaluate("runs.at(-1).retrieved.length>0")
        assert p.evaluate("!alerts.some(x=>x.id==='EM-001'&&x.urgent)")
        print(p.evaluate("facts.map(f=>[f.raw,f.model])"))
    p.click('#orb-audit13')
    expect(p.locator('#entries13')).to_contain_text('未见明确肝转移')
    expect(p.locator('#entries13')).to_contain_text('-30%')
    expect(p.locator('#entries13')).to_contain_text('11 g')
    expect(p.locator('#entries13')).to_contain_text('STENT-LEGACY')
    p.screenshot(path='Guard013-audit.png')
    p.click('#proof13 button')
    p.locator('#orb-assess button').filter(has_text='A4').click()
    p.locator('#orb-proof button').filter(has_text='-30%').click()
    expect(p.locator('#entries13 details[open]')).to_contain_text('变化率')
    p.click('#proof13 button')
    p.locator('#orb-proof button').filter(has_text='返回粒子环').click()
    p.click('#orb-clinic')
    p.fill('[name=病程]','家属今日发烧，患者自诉无不适。已嘱患者如出现发热、黑便即赴急诊。')
    p.check('#consent12')
    p.click('#apply12')
    p.wait_for_function("ready&&!facts.some(f=>f.name==='呕血')")
    assert p.evaluate("!alerts.some(x=>x.urgent)")
    p.click('#orb-quick13')
    p.click('#example13')
    p.check('#agree13')
    p.locator('#fastForm13 button').last.click()
    p.wait_for_function('ready&&records.length===2')
    expect(p.locator('#orb-critical13')).to_contain_text('黑便')
    assert not errors,errors
    print('PDAC OK')
    b.close()
