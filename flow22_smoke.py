"""Delayed enrichment, public snapshots and live end-to-end verification."""
from pathlib import Path
import sys,threading
from playwright.sync_api import sync_playwright,expect


def exercise(p, url, online=False):
    p.goto(url)
    public=url.startswith('file:')
    gate=[]
    if not online and not public:
        def delay(route):
            if route.request.post_data_json.get('model'):
                gate.append(route)
            else:
                route.continue_()
        p.route('**/api/intake',delay)
        p.route('**/api/rag',lambda r:r.fulfill(status=503,body='{}'))
    for n,key in enumerate(['stent22','combo20','neg22','lab22']):
        p.click('#orb-'+key)
        p.click('#orb-next15')
        p.wait_for_selector('#orb-speed22')
        p.wait_for_function('metrics22?.firstMs != null')
        fast=p.evaluate("alerts.filter(c=>c.high||c.urgent).map(c=>c.id).sort()")
        print(key,fast,p.inner_text('#orb-speed22'),flush=True)
        assert fast==[['EM-001'],['HDI-001','HDI-020'],['OBS-BLEED'],[]][n],fast
        if n!=1:
            assert not p.locator('.active23[data-risk="HDI-001"]').count()
        if n==3:
            assert p.locator('.labs22 span').count()==4
        if not online and not public:
            expect(p.locator('#orb-task16')).to_be_visible()
            d=p.locator('#orb-output15 .item15 .graph23').first
            d.locator('summary').click()
            if n<3:
                expect(d.locator('.quote mark').first).to_be_visible()
            assert gate
            gate.pop().fulfill(json=dict(facts=[],trace=[],origin=None,status='模型候选 0 项',failure=None))
            expect(p.locator('#orb-task16')).to_be_hidden()
            assert d.evaluate('el=>el.open')
        if online:
            expect(p.locator('#orb-task16')).to_be_hidden(timeout=240000)
            print(p.inner_text('#orb-msg15'),p.evaluate("modelStatus"),flush=True)
            assert p.evaluate('extraction.some(t=>t.tool==="model"&&t.status==="完成")')
            if n==1:
                counts=p.evaluate('history099.findLast(r=>r.result?.retrieval).result.retrieval')
                print(counts)
                assert counts['dense_candidates'] and counts['reranked']
        assert fast==p.evaluate("alerts.filter(c=>c.high||c.urgent).map(c=>c.id).sort()")
        p.click('#orb-back15')


if __name__=='__main__':
    online=len(sys.argv)>1
    if online:
        url=sys.argv[1]
    else:
        from guard import app
        from werkzeug.serving import make_server
        server=make_server('127.0.0.1',0,app,threaded=True)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        url='http://127.0.0.1:'+str(server.server_port)
    with sync_playwright() as pw:
        b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        errors=[]
        p=b.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(10000)
        exercise(p,url,online)
        if not online:
            p.unroute_all()
            p.context.set_offline(True)
            p.set_viewport_size(dict(width=390,height=844))
            exercise(p,Path('docs/index.html').resolve().as_uri())
        assert not errors,errors
        print('roadshow OK')
