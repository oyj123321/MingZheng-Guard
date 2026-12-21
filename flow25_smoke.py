import sys
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=b.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(sys.argv[1])
    p.click('#orb-combo20')
    p.uncheck('#orb-ai16')
    p.fill('#orb-rx15','甘草、海藻、制何首乌、生川乌、半夏、藜芦、丹参')
    p.click('#orb-next15')
    expect(p.locator('#orb-task16')).to_be_hidden(timeout=150000)
    for code in ['GC','WT','TOX','LL','HSW']:
        panel=p.locator('.active23[data-risk="CN25-'+code+'"]')
        panel.get_by_text('查看原文',exact=False).first.click(timeout=10000)
        expect(panel.locator('a[href*=".gov.cn"]').first).to_be_visible()
        print(code,panel.inner_text()[:60])
    assert not errors,errors
    b.close()
