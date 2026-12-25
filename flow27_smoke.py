"""End-to-end Playwright smoke & PDF verification for v0.27 clinical redesign."""
import sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

if len(sys.argv)>1 and sys.argv[1].startswith('http'):
    url=sys.argv[1]
else:
    from guard import app
    from werkzeug.serving import make_server
    server=make_server('127.0.0.1',0,app)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}'

snap_dir=Path(sys.argv[2]) if len(sys.argv)>2 else None
if snap_dir:
    snap_dir.mkdir(parents=True,exist_ok=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(viewport={'width':1366,'height':900})
    p.set_default_timeout(8000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)

    # 1. Single demo switcher + Main Demo Case loaded by default + structured Rx table (11 herbs)
    expect(p.locator('#orb-caseSelect27')).to_be_visible()
    assert p.locator('#orb-cases22').count()==0
    assert p.locator('#orb-rxBody27 tr').count()==11
    assert p.locator('#orb-rxBody27 .prepWarn27').count()>=1
    if snap_dir:
        p.screenshot(path=str(snap_dir/'01_intake.png'),full_page=True)

    # 2. Local + Concept Search modal (TCM tags, boolean, shared pathway, botanical guard)
    p.click('#orb-searchBtn27')
    p.fill('#orb-queryLocal','何首乌')
    expect(p.locator('#orb-modal')).to_contain_text('CONCEPT:HSW')
    expect(p.locator('#orb-modal')).to_contain_text('LiverTox')
    p.fill('#orb-queryLocal','伊立替康 利伐沙班')
    expect(p.locator('#orb-modal')).to_contain_text('CYP3A4')
    expect(p.locator('#orb-modal')).to_contain_text('圣约翰草')
    if snap_dir:
        p.screenshot(path=str(snap_dir/'03_search_pathway.png'))
    p.fill('#orb-queryLocal','首乌藤')
    expect(p.locator('#orb-modal')).to_contain_text('严禁自动合并')
    p.click('#orb-close')

    # 3. Run Main Demo Case check -> single-screen review with Big Red Box, L1/L2 cards, inline chips, 2D evidence graph & Gate 1
    p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    expect(p.locator('#orb-gate27')).to_be_visible()
    expect(p.locator('.lead20')).to_contain_text('避忌药味')
    expect(p.locator('.lead20')).to_contain_text('必查检验')
    expect(p.locator('.lead20')).to_contain_text('安全原则')
    expect(p.locator('#orb-output15')).to_contain_text('L1 高危红灯')
    expect(p.locator('#orb-output15')).to_contain_text('L2 / L3 临床留意与基线排查')
    # Expand 2D Clinical Rules & Evidence Graph in-place + test Global Rule Network entry
    p.locator('.graph23 summary').first.click()
    expect(p.locator('.graph2d27').first).to_be_visible()
    expect(p.locator('.graph2d27').first).to_contain_text('临床规则与循证证据图谱')
    expect(p.locator('.graph2d27 .networkAction').first).to_be_visible()
    p.click('#orb-atlasBtn27')
    expect(p.locator('#atlas')).to_be_visible()
    expect(p.locator('#atCounts')).to_contain_text('节点')
    p.click('#atClose')
    if snap_dir:
        p.screenshot(path=str(snap_dir/'02_review.png'),full_page=True)

    # 4. Gate 1 blocks until high-risk exception confirmed with clinical reason, Gate 2 requires physician sign-off
    assert p.locator('#orb-next15').is_disabled()
    p.check('#orb-gateConfirm27')
    p.fill('#orb-gateReason27','已告知患者停用圣约翰草并急查肝功胆红素，门诊双签确认')
    assert p.locator('#orb-next15').is_disabled()
    p.fill('#orb-signoff28 input[type=text]','张医师')
    p.check('#orb-signoff28 input[type=checkbox]')
    expect(p.locator('#orb-next15')).to_be_enabled()
    p.click('#orb-next15')
    expect(p.locator('#report #content .rp-sheet')).to_be_visible()
    rp_text=p.inner_text('#report #content')
    assert '处方前安全核对附单（明证 Guard）' in rp_text
    assert '样张｜不替代 HIS 正式处方' in rp_text
    assert '【非本方高危干扰与急症排查置顶栏】' in rp_text
    assert '伊立替康' in rp_text and '利伐沙班' in rp_text
    assert '执业医师手写双签' in rp_text
    assert '执业医师签核：张医师' in rp_text
    assert '调配：' in rp_text and '发药：' in rp_text
    if snap_dir:
        p.locator('#report #content .rp-sheet').screenshot(path=str(snap_dir/'04_rp_sheet.png'))
        p.pdf(path=str(snap_dir/'rp_page1.pdf'),prefer_css_page_size=True)
    p.keyboard.press('Escape')

    # 5. Test 1-click Confirmation Chip recomputation (St. John's wort -> 曾用，已停用>4周) + inline revise buttons
    p.locator('.chip27',has_text='曾用，已停用>4周').first.click()
    p.locator('.reviseBtn27',has_text='移除黄药子').click()
    p.locator('.reviseBtn27',has_text='标为制何首乌').click()
    # Now change course days? Even if HSW longCourse=14 remains L1 or cleared, check live recomputation worked without errors
    assert not errors,errors

    # 6. Demo Case 2: Patent medicine decomposition without printing #Z20044273 in Rx table
    p.click('#orb-back15')
    p.select_option('#orb-caseSelect27','case:1')
    expect(p.locator('#orb-rxBody27')).to_contain_text('本院常备规格')
    assert 'Z20044273' not in p.locator('#orb-rxBody27').inner_text()
    p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    expect(p.locator('#orb-output15')).to_contain_text('甘草 × 海藻')
    expect(p.locator('#orb-output15')).to_contain_text('同名成分重复 · 党参')

    # 7. Demo Case 4: Low-risk zero-friction pass (Gate 1) + mandatory Gate 2 sign-off, no double-signature box
    p.click('#orb-back15')
    p.select_option('#orb-caseSelect27','case:3')
    p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    expect(p.locator('#orb-gate27')).to_contain_text('常规无红灯，零干扰放行')
    assert p.locator('#orb-next15').is_disabled()
    p.fill('#orb-signoff28 input[type=text]','李医师')
    p.check('#orb-signoff28 input[type=checkbox]')
    p.click('#orb-next15')
    expect(p.locator('#report #content .rp-sheet')).to_be_visible()
    assert '执业医师手写双签' not in p.inner_text('#report #content')
    assert '执业医师签核：李医师' in p.inner_text('#report #content')
    p.keyboard.press('Escape')

    # 8. Candidate formula drafting: rule-based, avoids L1 herbs with reasons, clinician adopts
    p.click('#orb-back15')
    p.select_option('#orb-caseSelect27','case:0')
    expect(p.locator('#orb-candBtn27')).to_be_visible()
    p.click('#orb-candBtn27')
    expect(p.locator('#orb-candOut27 .candCard27').first).to_be_visible()
    assert '已规避：' in p.inner_text('#orb-candOut27')
    assert '为什么出这个方' in p.inner_text('#orb-candOut27')
    p.locator('#orb-candOut27 .candCard27').first.locator('button.candApply27').click()
    assert p.locator('#orb-rxBody27 tr').count()==7
    expect(p.locator('#orb-candTrace28')).to_be_visible()
    assert '养血祛风止痒方' in p.inner_text('#orb-candTrace28') or '温中健脾和胃方' in p.inner_text('#orb-candTrace28')

    # 9. Source risk annotation + trace persistence through edit & print on Rp. sheet
    p.uncheck('#orb-ai16')
    p.click('#orb-next15')
    p.wait_for_selector('.annSec28',timeout=25000)
    expect(p.locator('.annSec28')).to_be_visible()
    assert p.locator('.annSec28 mark.hl28').count() > 0
    p.locator('.annSec28 mark.hl28').first.click()
    expect(p.locator('.annSec28 .annDetail28 .annCard28').first).to_be_visible()
    p.click('#orb-back15')
    # Modify one dose -> trace is retained and records the edit delta
    p.locator('#orb-rxBody27 input[aria-label$="单剂量"]').first.fill('15')
    p.locator('#orb-rxBody27 input[aria-label$="单剂量"]').first.dispatch_event('change')
    assert '医师后续调整' in p.text_content('#orb-candTrace28')
    p.click('#orb-next15')
    p.wait_for_selector('#orb-signoff28',timeout=25000)
    if p.locator('#orb-gateConfirm27').count():
        p.check('#orb-gateConfirm27')
        p.fill('#orb-gateReason27','已复核风险并确认医师调整剂量')
    p.fill('#orb-signoff28 input[type=text]','王医师')
    p.check('#orb-signoff28 input[type=checkbox]')
    p.click('#orb-next15')
    expect(p.locator('#report .rp-trace')).to_be_visible()
    assert '王医师' in p.inner_text('#report')
    p.keyboard.press('Escape')

    assert not errors,errors
    print('v0.27 E2E smoke & PDF verification OK!')
    browser.close()
