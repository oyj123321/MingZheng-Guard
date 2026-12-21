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
    p.fill('#orb-rx15','附子理中丸、海藻、党参')
    p.locator('#orb-options26 button',has_text='Z20044273').click(timeout=6000)
    expect(p.locator('#orb-rx15')).to_have_value('附子理中丸 Z20044273、海藻、党参')
    p.click('#orb-next15')
    expect(p.locator('#orb-task16')).to_be_hidden(timeout=150000)
    for tag in ('CN25-GC','CN26-DUP','CN26-LABEL'):
        panel=p.locator('.active23[data-risk="'+tag+'"]')
        panel.get_by_text('查看原文',exact=False).first.click(timeout=8000)
        expect(panel.locator('a[href*="tongrentang.com"]').first).to_be_visible()
        expect(panel).to_contain_text('制附子')
        if tag=='CN26-LABEL' and '5192' in sys.argv[1]:expect(panel).to_contain_text('标签索引')
        print(tag,panel.inner_text()[:55])
    assert not errors,errors
    b.close()
