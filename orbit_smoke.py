"""Browser coverage for the production workspace. Pass a server URL for live inference."""
import sys
from playwright.sync_api import sync_playwright, expect

if len(sys.argv)==1:
    from werkzeug.serving import make_server
    from guard import app
    import threading
    server=make_server('127.0.0.1',0,app)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(server.server_port)
else:
    url=sys.argv[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport=dict(width=1440,height=940))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url.rstrip('/')+'/#professional')
    expect(p.locator('#orb-engine')).to_contain_text('WEBGL')
    expect(p.locator('#orb-list button')).to_have_count(2)
    p.wait_for_timeout(900)
    p.screenshot(path='orbit-preview.png')
    p.click('#orb-time')
    p.click('#orb-graph')
    p.click('#orb-pause')
    p.click('#orb-trace')
    p.click('#orb-close')
    p.select_option('#orb-cases',index=3)
    expect(p.locator('#orb-state')).to_have_text('优先复核')
    p.select_option('#orb-cases',index=7)
    expect(p.locator('#orb-list button')).to_have_count(0)
    p.fill('#input','\n'.join('2026-11-%02d 复诊记录%d。'%(i,i) for i in range(1,19))+
           '\n2026-11-19 当前使用伊立替康。\n2026-11-20 今日仍服用贯叶连翘。')
    p.check('#ok')
    p.click('#scan')
    expect(p.locator('#orb-list button')).to_have_count(20)
    p.click('#back14')
    p.locator('#orb-list button').last.click()
    expect(p.locator('#orb-detail')).to_contain_text('今日仍服用')
    p.set_viewport_size(dict(width=375,height=820))
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.set_viewport_size(dict(width=1440,height=940))
    p.click('#orb-play')
    expect(p.locator('#orb-code')).to_contain_text('REPLAY')
    p.click('#orb-edit')
    p.fill('#input','2026-12-10 正在接受伊立替康治疗。\n2026-12-17 昨天仍在服用圣约翰草。')
    p.check('#ok')
    p.click('#scan')
    expect(p.locator('#orb-list button')).to_have_count(2)
    p.click('#back14')
    if len(sys.argv)>1:
        p.click('#orb-live')
        expect(p.locator('#orb-liveState')).to_contain_text('执行完成',timeout=460000)
        print(p.inner_text('#orb-logbook'))
        assert p.evaluate("history099.some(x=>x.result?.choice)&&history099.some(x=>x.result?.items)")
    else:
        p.route('**/api/intake',lambda route: route.abort() if route.request.post_data_json['model'] else route.continue_())
        p.route('**/api/next',lambda route: route.abort())
        p.route('**/api/rag',lambda route: route.abort())
        p.click('#orb-live')
        expect(p.locator('#orb-liveState')).to_contain_text('部分完成')
        expect(p.locator('#orb-list button')).to_have_count(2)
    assert not errors,errors
    print('Orbit III OK')
    b.close()
