import sys
from playwright.sync_api import sync_playwright
from pathlib import Path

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
    b=pw.chromium.launch()
    p=b.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(8000)
    p.goto(url)
    def expect(s):
        p.wait_for_function("s=>document.querySelector('#results').innerText.includes(s)",arg=s)
    for width in (1440,375):
        p.set_viewport_size(dict(width=width,height=920))
        p.click('#reset')
        p.select_option('#sample',index=0)
        expect('优先复核')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if width==1440:
            p.screenshot(path='preview.png',full_page=True)
        p.fill('#herb','贯叶连翘')
        p.click('#insert')
        assert 'RX-HDI-001' in p.inner_text('#delta')
        p.click('#currentRx button:last-child')
        assert '撤去提醒' in p.inner_text('#delta') and '保留' in p.inner_text('#delta')
        p.locator('#results summary').first.click()
        p.locator('#results textarea').first.fill('逐条核对')
        p.get_by_text('保存本项').first.click()
        assert '逐条核对' in p.text_content('#sheet')
        p.click('.fact')
        assert p.inner_text('mark')
        p.click('#evidence button')
        p.select_option('#answer','既往')
        expect('末次停用日期')
        p.fill('#HDI-001-last','2026-10-01')
        assert '2026-10-01' in p.text_content('#sheet')
        if not p.is_visible('#round'): p.click('#trace summary')
        assert '急症核查' in p.inner_text('#steps')
        p.select_option('#round',index=1)
        assert '2026-10-01' not in p.inner_text('#steps')
        p.select_option('#answer',index=0)
        assert '2026-10-01' not in p.text_content('#sheet')
        expect('优先复核')
        p.fill('#why','核对日期')
        p.click('#save')
        p.click('#preview')
        assert '核对日期' in p.inner_text('#content')
        p.click('#report button')
        p.fill('#draft','草药甲、组成不详')
        expect('补齐组成')
        assert '尚未记录' in p.text_content('#sheet')
        for i,t in [(1,'时间关系'),(2,'分歧'),(3,'急症优先'),(4,'未命中')]:
            p.select_option('#sample',index=i)
            expect(t)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.fill('#input','2026-12-01 正在服用伊立替康。\n2026-12-12 今日头晕，仍在服用圣约翰草。')
        assert p.is_disabled('#preview')
        p.check('#ok')
        p.click('#scan')
        expect('优先复核')
        if not p.is_visible('#ref'): p.click('summary:has-text("补录")')
        p.select_option('#ref','R2')
        p.fill('#term','头晕')
        p.select_option('#kind','症状')
        p.click('#add')
        p.locator('#facts select').last.select_option('当前')
        if not p.is_visible('#export'): p.click('summary:has-text("导出")')
        with p.expect_download() as dl:
            p.click('#export')
        import json
        graph=json.loads(dl.value.path().read_text(encoding='utf8'))
        assert graph['facts'][-1]['edited']
        assert graph['runs'][-1]['sha256']==graph['rulebook']['sha256']
        assert any(t['tool']=='ask' for t in graph['runs'][-1]['trace'])
        p.select_option('#sample',index=5)
        p.wait_for_selector('#insights:has-text("日期交集")')
        assert '2026-11-06 至 2026-11-10' in p.inner_text('#insights')
        p.click('#showMap')
        assert p.locator('#canvas path').count()>3
        p.click('#omit')
        assert '仅模拟' in p.inner_text('#diff')
        p.click('#map button')
        p.click('#openKB')
        p.fill('#search','Camptosar')
        assert '伊立替康' in p.inner_text('#catalog')
        p.click('#library button')
        p.select_option('#sample',index=6)
        p.wait_for_selector('#insights:has-text("标准组成")')
        assert '潜在合用' not in p.inner_text('#results')
    p.click('#reset')
    p.wait_for_selector('#showMap:enabled')
    p.on('dialog',lambda d:d.accept())
    p.click('#tour')
    p.wait_for_selector('#cue')
    for i in range(6): p.click('#next')
    p.click('#report button')
    p.click('#openCompare')
    p.click('#direct')
    p.wait_for_selector('#direct:enabled',timeout=205000)
    print(p.inner_text('#raw')[:80])
    if len(sys.argv)>1:
        data=p.evaluate('comparison')
        assert data and data['data']['output']
        Path('comparison-local.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    else:
        assert '未完成' in p.inner_text('#raw')
    p.click('#compare button')
    if len(sys.argv)>1:
        p.click('#model')
        p.wait_for_function("!document.querySelector('#model').disabled",timeout=205000)
        print(p.inner_text('#state'))
        assert '模型候选' in p.inner_text('#state')
    assert not errors,errors
    b.close()
    print('v0.7 browser OK')
