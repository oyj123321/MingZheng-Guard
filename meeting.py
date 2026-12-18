"""Build and verify the self-contained synthetic meeting replay after online smoke."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from guard import app


def bundle(page):
    client = app.test_client()
    html = client.get('/').get_data(as_text=True)
    page.route('http://meeting.test/', lambda route: route.fulfill(
        status=200, content_type='text/html; charset=utf-8', body=html))
    page.route('http://meeting.test/api/intake', lambda route: route.abort())
    page.goto('http://meeting.test/')
    samples = page.evaluate('samples')
    scans = []
    for sample in samples[:-1]:
        resp = client.post('/api/intake', headers={'X-Guard':'synthetic'},
                           json={'text':sample,'model':False})
        assert resp.status_code == 200
        scans.append(resp.json)
    data = dict(scans=scans, text=samples[0], draft=page.input_value('#draft'))
    cached = json.loads(Path('comparison-local.json').read_text('utf8'))
    assert json.loads(cached['input']) == dict(text=data['text'],draft=data['draft'])
    data['direct'] = cached['data']
    encoded = json.dumps(data,ensure_ascii=False).replace('<',r'\u003c')
    return html.replace('const playback=null','const playback='+encoded,1)


def verify(browser,path):
    ctx = browser.new_context(offline=True,viewport={'width':1440,'height':1024})
    p = ctx.new_page()
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto(path.as_uri())
    assert '离线回放' in p.inner_text('#mode')
    p.screenshot(path=str(path.with_suffix('.png')),full_page=True)
    p.click('#openCompare')
    assert '已保存回放' in p.inner_text('#raw')
    p.click('#compare button')
    p.fill('#draft','组成不详')
    p.click('#openCompare')
    assert '没有对应' in p.inner_text('#raw')
    p.click('#compare button')
    for i in range(7):
        p.select_option('#sample',index=i)
        assert p.is_enabled('#preview')
    p.click('#tour')
    p.locator('#results .link').nth(1).click()
    p.click('#omit')
    assert p.inner_text('#diff')
    p.click('#undo')
    assert not p.inner_text('#diff')
    p.click('#map button')
    for i in range(6):
        p.click('#next')
    assert '处方前核查单' in p.inner_text('#content')
    p.click('#report button')
    p.pdf(path=str(path.with_suffix('.pdf')),format='A4',print_background=True)
    assert not errors,errors
    ctx.close()


if __name__ == '__main__':
    path=Path(sys.argv[1]).resolve()
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        contents=bundle(browser.new_page())
        path.write_text(contents,encoding='utf8')
        verify(browser,path)
        browser.close()
    print('verified offline:',path)
