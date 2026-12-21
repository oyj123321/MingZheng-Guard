import sys,threading,time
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
    p=b.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)

    import fitz
    def verify_pdf(expected):
        doc=fitz.open(stream=p.pdf(prefer_css_page_size=True),filetype='pdf')
        print('pages',len(doc),[len(page.get_text()) for page in doc])
        assert len(doc)==expected
    p.click('#orb-combo20')
    if len(sys.argv)==1:
        p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    expect(p.locator('#orb-task16')).to_be_hidden(timeout=240000)
    print(errors,p.inner_text('#orb-msg15'),p.evaluate('alerts.map(a=>[a.id,a.high])'))
    assert not errors
    assert {'HDI-020','HDI-001','RX-HYZ','OBS-SKIN','OBS-NECK'}<=set(p.evaluate('alerts.map(a=>a.id)'))
    if len(sys.argv)==1:
        expect(p.locator('.lead20 b')).to_contain_text('利伐沙班')
    else:
        print(p.evaluate('modelStatus'))
        assert p.evaluate('extraction.some(t=>t.tool==="model"&&t.status==="完成")')
    for term in ['利伐沙班与圣约翰草','黄药子 · 肝损伤']:
        row=p.locator('.item15').filter(has_text=term).first
        row.locator('summary').first.click()
        expect(row.locator('.graph23 > mark')).to_be_visible()
        row.get_by_text('展开本条证据图',exact=False).click()
        expect(p.locator('#map')).to_be_visible()
        p.keyboard.press('Escape')
    p.click('#orb-next15')
    p.click('#orb-next15')
    assert 'F1' not in p.inner_text('#report #content')
    p.keyboard.press('Escape')
    verify_pdf(1)
    p.click('#orb-next15')
    p.check('#append20')
    p.keyboard.press('Escape')
    verify_pdf(2)
    p.click('#orb-back15')
    p.click('#orb-back15')
    p.set_viewport_size(dict(width=390,height=844))
    p.locator('#orb-import20 summary').click()
    p.fill('#orb-paste20','既往胃炎\n今日瘙痒\n目前服用利伐沙班\n否认服用圣约翰草\n今日拟方：海藻')
    p.click('#orb-sort20')
    assert p.input_value('#orb-rx15')=='海藻'
    assert p.input_value('#orb-hx20')=='既往胃炎'
    assert not p.is_checked('#orb-ok15')
    p.check('#orb-ok15')
    p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    expect(p.locator('#orb-next15')).to_contain_text('继续补问')
    assert not p.evaluate('alerts.some(a=>a.high||a.id==="RX-HYZ")')
    assert not errors,errors
    print('v0.22 PDF OK')
