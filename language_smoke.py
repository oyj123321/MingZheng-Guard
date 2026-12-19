import sys,threading,os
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
    b=pw.chromium.launch()
    p=b.new_page(viewport={'width':1440,'height':950})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url.rstrip('/')+'/#professional')
    btn=p.locator('#orb-language')
    expect(p.locator('#orb-list button')).to_have_count(2)
    expect(btn).to_have_text('EN')
    before=p.evaluate('JSON.stringify([revision,facts,answers,records])')
    btn.click()
    expect(p.locator('#orbit h1')).to_have_text('Pre-prescription review')
    expect(p.locator('#orb-next')).to_contain_text('St. John')
    if os.getenv('GUARD_SHOT'):p.screenshot(path=os.environ['GUARD_SHOT'])
    p.locator('#orb-assess button').nth(2).click()
    expect(p.locator('#orb-proof')).to_contain_text('Source evidence')
    btn.click()
    expect(p.locator('#orb-proof')).to_contain_text('原始证据')
    assert p.evaluate('JSON.stringify([revision,facts,answers,records])')==before
    btn.click()
    p.select_option('#orb-cases',index=3)
    expect(p.locator('#orb-state')).to_have_text('Priority')
    expect(p.locator('#orb-detail .quote')).to_contain_text('胆道支架')
    p.reload()
    expect(btn).to_have_text('中文')
    for w in [375,320,1024]:
        p.set_viewport_size({'width':w,'height':840})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        expect(btn).to_be_visible()
    btn.click()
    expect(p.locator('#orbit h1')).to_have_text('复诊 · 处方前核查')
    assert not errors,errors
    print('language switch OK')
    b.close()
