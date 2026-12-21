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


    online=len(sys.argv)>1
    calls=[]
    def fixture(r):
        obj=r.request.post_data_json
        q=obj['query']
        calls.append(q)
        text='Evidence for '+q
        match=dict(quote=text,start=1,end=len(text)+1)
        doc=dict(title=q,body=text,section='test',version='1',start=1,end=match['end'],match=match)
        if q=='neck mass':
            r.fulfill(status=503,body='{}')
            return
        result=dict(query=q,mode='FTS5',snapshot='test',items=[doc] if '圣约翰草' in q else [])
        if obj.get('question'):
            result['answer']=dict(match,index=0)
            if obj['question']=='bad':
                result['answer']['quote']='invented'
        r.fulfill(json=result)
    if not online:
        p.route('**/api/rag',fixture)
        p.uncheck('#orb-ai16')
    p.click('#orb-combo20')
    p.click('#orb-next15')
    expect(p.locator('#orb-task16')).to_be_hidden(timeout=240000)
    def card(key):
        return p.locator('.active23[data-risk="'+key+'"]')
    for key,drug,other in [('HDI-001','伊立替康','利伐沙班'),('HDI-020','利伐沙班','伊立替康')]:
        panel=card(key)
        print(panel.inner_text())
        expect(panel).to_contain_text('检索到')
        panel.get_by_text('查看原文',exact=False).first.click()
        expect(panel.locator('.ref23').first).to_be_visible()
        assert other not in panel.inner_text()
        assert drug in panel.inner_text()
        panel.get_by_text('追问',exact=True).first.click()
        for label in ('为什么提示？','证据有多强？','还需核实什么？'):
            panel.get_by_text(label,exact=True).click()
            assert panel.locator('.answer23').inner_text()
    if online:
        for tag in ('RX-HYZ','OBS-SKIN','OBS-NECK'):
            expect(card(tag)).to_contain_text(__import__('re').compile('导读|检索到'),timeout=30000)
    else:assert '未命中' in card('RX-HYZ').inner_text()
    if not online:
        assert len(calls)==len(set(calls))==5,calls
        expect(card('OBS-NECK')).to_contain_text('检索未完成')
    panel=card('HDI-020')
    def ask(question):
        panel.locator('input').fill(question)
        panel.get_by_text('查原句').click()
        expect(panel.get_by_text('查原句')).to_be_enabled(timeout=195000)
        return panel.locator('.answer23')
    answer=ask('原文如何描述圣约翰草与利伐沙班合用？')
    print(answer.inner_text()[:160])
    expect(answer.locator('mark')).to_be_visible()
    if not online:
        expect(ask('bad')).to_contain_text('没有可逐字核对')
        assert 'invented' not in panel.inner_text()
    p.click('#orb-back15')
    p.click('#orb-neg22')
    p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    expect(card('OBS-BLEED')).to_be_visible()
    expect(p.locator('#orb-task16')).to_be_hidden(timeout=30000)
    assert not card('HDI-020').count() and not card('HDI-001').count()
    if online:
        p.click('#orb-desk22')
        p.click('#orb-ref')
        pane=p.locator('#assess099 .rag010')
        pane.locator('input').first.fill('阿哌沙班 圣约翰草')
        pane.get_by_text('检索原文',exact=True).click()
        expect(pane.locator('.entry a').first).to_be_visible(timeout=30000)
        print('professional search OK')
    assert not errors,errors
    print('active evidence OK')
