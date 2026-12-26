"""Version 1 scenario: an unnamed stop plus a product added today, on the server and on the static page."""
import sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from werkzeug.serving import make_server
from guard import app

server=make_server('127.0.0.1',0,app)
threading.Thread(target=server.serve_forever,daemon=True).start()
snaps=Path(sys.argv[1]) if len(sys.argv)>1 else None
if snaps:
    snaps.mkdir(parents=True,exist_ok=True)


def run(p,url,static):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(8000)
    p.goto(url)
    p.select_option('#orb-caseSelect27','case:5')
    expect(p.locator('#orb-rxBody27')).to_contain_text('本院常备规格')
    out=p.locator('#orb-output15')
    if not static:
        p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    gate=p.locator('#orb-gate27')
    expect(gate).to_contain_text('L1 红灯')
    card=lambda text:out.locator('.item15',has_text=text)
    stop=out.locator('.item15').first
    # Asked once, before the warnings, and every warning stays.
    expect(stop).to_contain_text('停药对象待核')
    expect(stop).to_contain_text('家属称上周停了一种药，不记得名字')
    assert stop.locator('.chip27').all_inner_texts()==['圣约翰草','利伐沙班','伊立替康','都不是，另有其药','暂不清楚']
    assert out.inner_text().count('停用的是哪一种药？')==1
    expect(out).to_contain_text('利伐沙班与圣约翰草 · 避免合用')
    expect(out).to_contain_text('补中益气丸（含当归） · 出血风险留意（L2）')
    if snaps and not static:
        p.locator('#orb-output15').evaluate('e=>e.parentElement.scrollTop=0')
        p.screenshot(path=str(snaps/'1_question.png'))
    # The herb was stopped last week: the gate stays until the interval is checked.
    stop.locator('.chip27',has_text='圣约翰草').click()
    expect(out.locator('.item15').first).to_contain_text('已选停用药物 · 圣约翰草')
    expect(out).to_contain_text('近期停用，影响期待核')
    expect(gate).to_contain_text('L1 红灯')
    if snaps and not static:
        p.screenshot(path=str(snaps/'2_picked.png'))
    # Changing the answer restores the first state. The anticoagulant keeps its bleeding prompt.
    out.locator('.item15').first.locator('.chip27',has_text='利伐沙班').click()
    expect(out).to_contain_text('利伐沙班与圣约翰草 · 时间待核')
    expect(out).to_contain_text('出血风险留意（L2）')
    out.locator('.item15').first.locator('.chip27',has_text='暂不清楚').click()
    expect(out).to_contain_text('利伐沙班与圣约翰草 · 避免合用')
    # Printed sheet carries the open stop statement.
    p.check('#orb-gateConfirm27')
    p.fill('#orb-gateReason27','已请家属带药盒核对')
    p.fill('#orb-signoff28 input[type=text]','测试医师')
    p.check('#orb-signoff28 input[type=checkbox]')
    p.click('#orb-next15')
    sheet=p.locator('#report #content .rp-sheet')
    expect(sheet).to_contain_text('停药说法待核')
    expect(sheet).to_contain_text('含当归/川芎')
    if snaps and not static:
        sheet.screenshot(path=str(snaps/'3_sheet.png'))
    p.keyboard.press('Escape')
    # A phone-sized window has no sideways scroll.
    p.set_viewport_size(dict(width=390,height=800))
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors


with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    size=dict(width=1366,height=900)
    run(browser.new_page(viewport=size,device_scale_factor=2 if snaps else 1),f'http://127.0.0.1:{server.server_port}',False)
    run(browser.new_page(viewport=size),(Path(__file__).parent/'docs/index.html').as_uri(),True)
    browser.close()
print('v0.28 unnamed-stop flow OK')
