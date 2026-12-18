"""Run python workbench.py first. Optional URL tests live GPU as well."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on("pageerror",lambda error: errors.append(str(error)))
    online = len(sys.argv)>1
    page.goto(sys.argv[1] if online else Path('Guard-Demo.html').resolve().as_uri())
    click = page.click
    text = page.inner_text
    page.set_default_timeout(5000)
    assert page.is_visible('#run') == online
    for width in (1440,375):
        page.set_viewport_size(dict(width=width,height=980))
        click('#reset')
        assert '优先复核' in text('#results') and '历史回放' in text('#model')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if width==1440:
            page.screenshot(path='preview.png',full_page=True)
        click('#clear')
        assert '优先复核' in text('#results') and '尚未录入' in text('#results')
        click('#rx button:last-child')
        assert '缺少组成' in text('#results')
        click('#save')
        assert '请先' in text('#status')
        page.fill('#why','模拟补问')
        click('#save')
        assert '模拟补问' in text('#status')
        for k,expected in [('unclear','末次服用日期'),('unknown','成分未知'),('denied','未命中'),('active','优先复核')]:
            click('[data-key='+k+']')
            assert expected in text('#results')
            assert '模拟补问' not in text('#status')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        click('#urgent')
        assert page.is_visible('#banner') and '急诊' in text('#results')
        click('#urgent')
        assert not page.is_visible('#banner')
        click('#herb')
        assert 'SHA-256' in text('#audit') and '圣约翰草' in text('#audit')
        click('#evidence button')
        page.fill('#why','<b>保留待办</b>')
        page.select_option('#action',index=1)
        click('#save')
        click('#preview')
        assert '<b>保留待办</b>' in text('#content') and '转交药师' in text('#content')
        click('#report button')
        if width==1440:
            page.pdf(path='sample.pdf',prefer_css_page_size=True)
    if online:
        click('#reset')
        click('#run')
        page.wait_for_function("document.querySelector('#model').textContent.includes('本次实时')",timeout=200000)
        print(text('#model'))
        page.route('**/api/live',lambda r:r.abort())
        click('#run')
        page.wait_for_selector('#progress:has-text("未完成")')
        assert '优先复核' in text('#results')
    assert not errors, errors
    browser.close()
    print('Desktop and mobile OK')
