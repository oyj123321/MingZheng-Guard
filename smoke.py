from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page()
    assert p.goto('http://127.0.0.1:5192/lab').ok
    for width in (1440,375):
        p.set_viewport_size(dict(width=width,height=850))
        for key,word in zip(['denied','unclear','unknown','active','herb','drug','none'],
                            ['未命中','停用时间','成分未知','SN-38','缺少','缺少','SN-38']):
            with p.expect_response('**/api/check*') as response:
                p.click('[data-key='+key+']')
            assert response.value.ok
            p.wait_for_selector('#view:visible')
            assert word in p.inner_text('#result')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.click('summary')
        assert '27B' in p.inner_text('#audit')
        p.click('summary')
        for key,word in [('early','影像'),('stable','未命中'),('missing','证据不足'),('urgent','急诊'),('yellow','急诊'),('herb','证据不足'),('none','急诊'),('negative','未命中'),('pending','证据不足'),('med','SN-38')]:
            p.click('[data-key='+key+']')
            p.wait_for_selector('#view:visible')
            assert word in p.inner_text('#result'),key
            assert p.is_visible('#urgent') == (word=='急诊')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.click('[data-key=urgent]')
    p.click('#run')
    p.wait_for_selector('#pair:has-text("本次实时推理")',timeout=200000)
    print(p.inner_text('#pair'))
    b.close()
    print('5192 desktop and mobile OK')
