"""Check shared navigation, responsive layout and screen theme for all Guard pages."""
from playwright.sync_api import sync_playwright, expect
from werkzeug.serving import make_server
import threading
import sys
from guard import app

if len(sys.argv)>1 and sys.argv[1]!='--screens':
    base=sys.argv[1]
else:
    server=make_server('127.0.0.1',0,app)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(server.server_port)

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    for width in (1440,375):
        p.set_viewport_size(dict(width=width,height=900))
        p.goto(base)
        for route,element in [('visit','#preview:enabled'),('demo','#mode'),('bench','#arms tr'),('lab','#view:not([hidden])')]:
            if route!='visit':
                p.click(f'.routes a[href="/{route}"]')
            p.wait_for_selector(element)
            expect(p.locator('.routes a[aria-current]')).to_have_count(1)
            assert p.locator('main.view-'+route).count()==1
            if route=='visit' and width>960:
                p.click('#orb-desk')
            else:
                p.locator('#workspace').evaluate('el=>el.scrollIntoView()')
            p.wait_for_timeout(300)
            if '--screens' in sys.argv:
                p.screenshot(path=f'{route}-{width}.png')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,route)
            assert p.evaluate("getComputedStyle(document.body).backgroundColor==='rgb(9, 12, 18)'")
            if route=='visit':
                expect(p.locator('#orb-assess .meter')).to_have_count(5)
                for code in ('A2','A1','A4','A5','A3'):
                    p.locator('#orb-assess .meter').filter(has_text=code).click()
                    expect(p.locator('#orb-proof')).to_contain_text(code)
                    expect(p.locator('#orb-proof .lane')).to_have_count(3)
                expect(p.locator('#orb-proof')).to_contain_text('HDI-001')
                if width>960:
                    p.wait_for_selector('#orb-proof path[data-route="HDI-001"]')
                    p.locator('#orb-proof .lane:first-child button').first.hover()
                    expect(p.locator('#orb-proof .lane:nth-child(2) [data-route="D1"]')).to_have_class('proofCard dim')
                    p.mouse.move(0,0)
                if '--screens' in sys.argv:
                    p.evaluate('scrollTo(0,0)')
                    p.screenshot(path=f'proof-{width}.png')
                p.locator('#orb-proof .lane:first-child button').first.click()
                expect(p.locator('#evidence mark')).to_be_visible()
                p.keyboard.press('Escape')
                p.select_option('#orb-cases',index=3)
                expect(p.locator('#orb-proof')).to_be_hidden()
                expect(p.locator('.meter.urgent')).to_contain_text('A2')
                p.locator('.meter.urgent').click()
                expect(p.locator('#orb-proof')).to_contain_text('EM-001')
                expect(p.locator('#orb-proof')).not_to_contain_text('伊立替康')
                p.click('#orb-graph')
                p.click('#preview')
                expect(p.locator('#report')).to_be_visible()
                assert p.locator('#report').evaluate("el=>getComputedStyle(el).backgroundImage.includes('gradient')")
                p.keyboard.press('Escape')
            print(width,route,'OK')
        p.click('.orbit-brand')
        expect(p.locator('#orb-graph')).to_be_visible()
    assert not errors,errors
    browser.close()
