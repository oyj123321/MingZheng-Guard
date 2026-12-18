"""Live synthetic smoke. No external calls from the application."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page()
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto(sys.argv[1])
    p.set_default_timeout(30000)
    p.click('#openKB')
    p.click('#library .rag010 summary')
    p.wait_for_selector('#sourceList010 a')
    print('catalog',p.locator('#sourceList010 a').count(),flush=True)
    p.click('#library button')
    p.fill('#input','2026-12-01 患者正在使用阿哌沙班。\\n2026-12-02 患者自述使用圣约翰草。')
    p.check('#ok')
    p.click('#scan')
    pane=p.locator('#assess099 .rag010')
    pane.locator('summary').click()
    q=pane.locator('input')
    assert '阿哌沙班' in q.input_value()
    before=p.inner_text('#results')
    q.fill('阿哌沙班 圣约翰草')
    pane.get_by_text('检索原文',exact=True).click()
    pane.locator('.entry a').first.wait_for()
    assert 'dailymed.nlm.nih.gov' in pane.locator('.entry a').first.get_attribute('href')
    pane.locator('select').first.select_option(label='证据不足')
    q.fill('未知虚构药物ZZ99')
    pane.get_by_text('检索原文',exact=True).click()
    pane.get_by_text('未找到共同提及',exact=False).first.wait_for()
    assert pane.locator('.entry').count()==0
    assert before==p.inner_text('#results')
    for width in (375,1440):
        p.set_viewport_size(dict(width=width,height=960))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('dynamic retrieval OK')
    b.close()
