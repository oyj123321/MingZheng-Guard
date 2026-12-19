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
    p.goto(url.rstrip('/')+'/#professional')
    expect(p.locator('#orb-list button')).to_have_count(2)
    for w,h in [(1366,768),(1024,768),(390,844),(320,700)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate('document.documentElement.scrollHeight<=innerHeight && document.documentElement.scrollWidth<=innerWidth')
        assert p.locator('#orbit main').evaluate('x=>x.scrollHeight<=x.clientHeight+1')
        print(w,p.locator('#orbit main').evaluate('x=>[x.clientHeight,x.scrollHeight,x.clientWidth,x.scrollWidth]'))
        if w==1366:p.screenshot(path='Guard14.png')
        if w==390:p.screenshot(path='mobile14.png')
    for w in [375,1440]:
        p.set_viewport_size(dict(width=w,height=850))
        if w<960:p.click('#orb-mobile [data-view=left]')
        for k,dest in [('edit','input'),('med','draft'),('fact','facts'),('history','export'),('review','who'),('follow','questions')]:
            if k=='review' and w<960:p.click('#orb-mobile [data-view=right]')
            p.click('#orb-'+k)
            expect(p.locator('#'+dest)).to_be_visible()
            if k=='review' and w==1440:p.screenshot(path='Review14.png')
            p.click('#back14')
            expect(p.locator('#drawer14')).to_be_hidden()
        if w<960:p.click('#orb-mobile [data-view=main]')
        p.click('#orb-report')
        expect(p.locator('#report')).to_be_visible()
        p.click('#report button')
    assert not errors,errors
    print('single screen OK')
    b.close()
