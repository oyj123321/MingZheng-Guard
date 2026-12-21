import sys,threading,time
from playwright.sync_api import sync_playwright, expect
if len(sys.argv)>1:
    url=sys.argv[1]
else:
    from guard import app
    from werkzeug.serving import make_server
    server=make_server('127.0.0.1',0,app)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    try:
        p.route('**/api/intake',lambda r:r.fulfill(status=503,body='{}'),times=1)
        p.click('#orb-next15')
        expect(p.locator('#orb-msg15')).to_contain_text('解析失败')
        expect(p.locator('#orb-task16')).to_be_hidden()
        expect(p.locator('#orb-note15')).to_be_enabled()
        expect(p.locator('#orb-ai16')).to_be_checked()
        p.uncheck('#orb-ai16')
        # 1) three-step guided flow and the workspace invitation, across widths
        for w in [700,390,1366]:
            p.set_viewport_size(dict(width=w,height=720))
            p.click('#orb-next15')
            expect(p.locator('#orb-next15')).to_contain_text('继续补问')
            expect(p.locator("#orb-task16")).to_be_hidden(timeout=240000 if len(sys.argv)>1 else 6000)
            expect(p.locator('#orb-invite17')).to_be_hidden()
            p.click('#orb-next15')
            expect(p.locator('#orb-next15')).to_contain_text('预览')



            expect(p.locator('#orb-invite17')).to_be_hidden()
            opts=p.locator('#orb-output15 select')
            if opts.count():
                opts.first.select_option(index=1)
                assert opts.first.evaluate('s=>s.selectedIndex')==1
                expect(p.locator('#orb-invite17')).to_be_hidden()
            p.click('#orb-back15')
            p.click('#orb-back15')
        # Quick check: evidence follows risk cards.
        p.uncheck('#orb-ai16')
        p.fill('#orb-note15','2026-12-10 当前使用伊立替康，胆道支架在位。\n2026-12-18 目前服用圣约翰草。患者否认呕血，但昨夜黑便。')
        expect(p.locator('#orb-reel')).to_be_hidden()
        p.check('#orb-ok15')
        p.click('#orb-next15')
        expect(p.locator("#orb-task16")).to_be_hidden(timeout=240000 if len(sys.argv)>1 else 6000)
        expect(p.locator('#orb-next15')).to_contain_text('继续补问')
        expect(p.locator('#orb-reel')).to_be_visible()
        calls=[]
        p.on('request',lambda req:calls.append(req.url) if '/api/' in req.url else None)
        p.click('#orb-reelPlay')
        expect(p.locator('#orb-reelFrame')).to_be_visible()
        p.click('#orb-reelPlay')
        p.locator('#orb-seek').press('End')
        expect(p.locator('#orb-reelPlay')).to_contain_text('重新播放')
        p.locator('#orb-seek').press('Home')
        expect(p.locator('#orb-reelCount')).to_contain_text('1 /')
        assert not calls,calls
        det=p.locator('details:has(> #orb-history17)')
        assert det.get_attribute('open') is None
        assert p.locator('#orb-output15').evaluate("x=>x.firstElementChild.tagName==='H2' && x.lastElementChild.tagName==='DETAILS'")
        det.locator('summary').click()



        links=p.locator('#orb-output15 button.historyLink')
        labels=[links.nth(i).inner_text() for i in range(links.count())]
        fidx=next(i for i,l in enumerate(labels) if l.startswith('快速提取'))
        links.nth(fidx).click()
        expect(p.locator('#orb-source17')).to_be_visible()
        expect(p.locator('#orb-source17')).to_contain_text('病历原文')
        expect(p.locator('#orb-source17 mark')).to_be_visible()
        expect(p.locator('#orbit')).to_be_attached()
        assert p.evaluate("document.getElementById('orbit').classList.contains('simple15')")
        p.click('#orb-sourceClose17')
        expect(p.locator('#orb-source17')).to_be_hidden()
        ridx=next(i for i,l in enumerate(labels) if l.startswith('规则核查'))
        links.nth(ridx).click()
        expect(p.locator('#orb-modal')).to_contain_text(labels[ridx].split(' · ')[1])
        p.click('#orb-modal .networkAction')
        expect(p.locator('#atlas')).to_be_visible()
        p.keyboard.press('Escape')
        expect(p.locator('#atlas')).to_be_hidden()
        expect(p.locator('#orb-output15')).not_to_contain_text('更多核查工具')
        expect(p.locator('#orb-output15 .item15 summary').first).to_be_visible()
        # 3) default AI path: history survives the re-render and stays traceable
        p.click('#orb-back15')
        p.check('#orb-ai16')
        if len(sys.argv)==1:
            rag_calls=[]
            def rag_fail(route):
                rag_calls.append(1)
                route.fulfill(status=503,body='{}')
            p.route('**/api/rag',rag_fail)
            attempts=[]
            def fail_ai(route):
                if route.request.post_data_json.get('model'):
                    attempts.append(1)
                    if len(attempts)==3:
                        data=dict(facts=[],trace=[],origin=None)
                        data.update(status='模型候选 0 项，丢弃 0 项',failure=None)
                        route.fulfill(json=data)
                        return
                    time.sleep(.3)
                    route.fulfill(status=503,body='{}')
                else:route.continue_()
            p.route('**/api/intake',fail_ai)
        p.click('#orb-next15')
        if len(sys.argv)>1:
            expect(p.locator('#orb-task16')).to_be_visible(timeout=10000)
        expect(p.locator('#orb-task16')).to_be_hidden(timeout=240000 if len(sys.argv)>1 else 15000)
        expect(p.locator('#orb-next15')).to_contain_text('继续补问')
        if len(sys.argv)==1:
            assert len(attempts)==2 and len(rag_calls)>=2,(attempts,rag_calls)
            expect(p.locator('#orb-reason')).to_contain_text('HTTP 503')
            expect(p.locator('#orb-output15')).to_contain_text('黑便')
            calls.clear()
            p.click('#orb-retry')
            expect(p.locator('#orb-retry')).to_be_hidden()
            assert len(attempts)==3 and not any('/rag' in u for u in calls)
            expect(p.locator('#orb-output15')).to_contain_text('黑便')
        det=p.locator('details:has(> #orb-history17)')
        assert det.get_attribute('open') is None
        assert p.locator('#orb-output15').evaluate("x=>x.firstElementChild.tagName==='H2' && x.lastElementChild.tagName==='DETAILS'")
        det.locator('summary').click()



        links=p.locator('#orb-output15 button.historyLink')
        labels=[links.nth(i).inner_text() for i in range(links.count())]
        assert labels and any(l.startswith('规则核查') for l in labels)
        fidx=next(i for i,l in enumerate(labels) if l.startswith('快速提取'))
        links.nth(fidx).click()
        expect(p.locator('#orb-source17')).to_be_visible()
        expect(p.locator('#orb-source17 mark')).to_be_visible()
        p.click('#orb-sourceOpen17')
        expect(p.locator('#orb-source17')).to_be_hidden()
        expect(p.locator('#orb-atlas')).to_be_visible()
        p.click('#orb-switch15')
        # 4) preview -> invitation -> report -> invitation returns
        p.click('#orb-next15')
        expect(p.locator('#orb-next15')).to_contain_text('预览')
        expect(p.locator('#orb-invite17')).to_be_hidden()

        p.click('#orb-next15')
        expect(p.locator('#report #content')).to_be_visible()
        p.keyboard.press('Escape')
        expect(p.locator('#orb-invite17')).to_be_visible()
        p.click('#orb-stay17')
        p.click('#orb-back15')
        p.click('#orb-back15')
        expect(p.locator('#orb-ai16')).to_be_checked()
        p.uncheck('#orb-ai16')
        p.click('#orb-next15')
        p.click('#orb-next15')
        p.click('#orb-next15')
        p.keyboard.press('Escape')
        p.click('#orb-go17')
        expect(p.locator('#orb-atlas')).to_be_visible()
    finally:
        print(errors)
    assert not errors
    print('guided OK')
