import sys,threading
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
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.set_default_timeout(7000)
    try:
        for w in [700,390,1366]:
            p.set_viewport_size(dict(width=w,height=720))
            p.click('#orb-next15')
            expect(p.locator('#orb-output15 .item15').first).to_be_visible()
            p.locator('#orb-output15 summary').first.click()
            expect(p.locator('#orb-output15 details small').first).to_be_visible()
            if w==700:p.screenshot(path='Guard15.png')
            p.click('#orb-next15')
            expect(p.locator('#orb-next15')).to_contain_text('预览')
            opts=p.locator('#orb-output15 select')
            if opts.count():
                opts.first.select_option(index=1)
                assert opts.first.evaluate('s=>s.selectedIndex')==1
            p.click('#orb-back15')
            p.click('#orb-back15')
        p.fill('#orb-note15','2026-12-10 当前使用伊立替康，胆道支架在位。\n2026-12-18 目前服用圣约翰草。患者否认呕血，但昨夜黑便。')
        p.check('#orb-ok15')
        p.click('#orb-next15')
        expect(p.locator('#orb-output15')).to_contain_text('黑便')
        p.click('#orb-next15')
        p.click('#orb-next15')
        expect(p.locator('#report #content')).to_be_visible()
    finally:
        print(errors)
    assert not errors
    print('guided OK')
