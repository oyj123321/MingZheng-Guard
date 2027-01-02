"""Build the offline, synthetic-only GitHub Pages static demo (docs/index.html)
from the unified blue-white workstation.html with full embedded public rules,
493 patent-medicine expansions, and autocomplete vocabulary (zero API keys, zero private datasets).
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

from guard import app
from public_book import DATA as PUBLIC
from workstation_engine import PRODUCTS_BY_NAME

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / "docs"
DOCS.mkdir(exist_ok=True)


def build_offline_bundle() -> dict:
    client = app.test_client()
    rules_resp = client.get("/api/workstation/rules").get_json()
    vocab_resp = client.get("/api/workstation/vocab").get_json()

    # Compact patent map: {name: {id, items}}
    patents = {
        nm: {"name": row.get("name"), "id": row.get("id", ""), "items": row.get("items") or []}
        for nm, row in PRODUCTS_BY_NAME.items()
    }
    dailymed_pairs = []
    labels = PUBLIC.get("labels") or {}
    names = PUBLIC.get("names") or {}
    for idx, row in enumerate(PUBLIC.get("rules") or [], 1):
        if len(row) < 4:
            continue
        a, b, sec, mech = str(row[0]).lower(), str(row[1]).lower(), str(row[2]), str(row[3])
        if {a, b} == {"irinotecan", "st. john's wort"}:
            continue
        lbl = labels.get(a) or labels.get(b) or {}
        dailymed_pairs.append({
            "id": f"DM-{idx:03d}",
            "a": a, "zh_a": names.get(a, ""),
            "b": b, "zh_b": names.get(b, ""),
            "sec": sec, "mech": mech,
            "url": lbl.get("url") or "https://dailymed.nlm.nih.gov/dailymed/",
        })
    return {
        "rulesCatalog": rules_resp.get("rules") or [],
        "vocabItems": vocab_resp.get("items") or [],
        "patents": patents,
        "dailymedPairs": dailymed_pairs,
    }


OFFLINE_SHIM_JS = r"""
<script>
// Static GitHub Pages offline adapter (injected by build_workstation_pages.py; zero API keys)
window.__STATIC_PAGES_BUNDLE__ = __BUNDLE_JSON__;
(function(){
  const B = window.__STATIC_PAGES_BUNDLE__;
  const L1_MECHS = new Set(["出血相关资料","联合诱导剂","CYP3A4 诱导","联合抑制剂","抗凝相关资料","代谢抑制"]);
  const L1_WARF = new Set(["capecitabine","amiodarone","fluconazole","rifampin","carbamazepine","phenobarbital","phenytoin","ketoconazole","ritonavir","st. john's wort"]);
  const PAIRS_18_19 = [
    ["CN25-GC","十八反：甘草反甘遂/大戟/海藻/芫花",["甘草"],["海藻","甘遂","大戟","京大戟","芫花"]],
    ["CN25-WT","十八反：乌头/附子反半夏/瓜蒌/贝母/白蔹/白及",["附子","川乌","草乌","黑顺片","炮附片"],["半夏","瓜蒌","贝母","川贝","浙贝","白蔹","白及"]],
    ["CN25-LL","十八反：藜芦反人参/丹参/玄参/沙参/细辛/芍药",["藜芦"],["人参","丹参","玄参","沙参","细辛","白芍","赤芍"]],
    ["CN28-RS","十九畏：人参畏五灵脂",["人参"],["五灵脂"]],
    ["CN28-DX","十九畏：丁香畏郁金",["丁香"],["郁金"]],
    ["CN28-GC2","十九畏：官桂（肉桂/桂枝）畏赤石脂",["肉桂","桂枝","官桂"],["赤石脂"]],
    ["CN28-SL","十九畏：芒硝（牙硝）畏三棱",["芒硝","牙硝","朴硝"],["三棱"]],
    ["CN28-BD","十九畏：巴豆畏牵牛子",["巴豆"],["牵牛子"]],
  ];

  function foldZh(s){
    return String(s||"")
      .replace(/鬱/g,"郁").replace(/膠/g,"胶").replace(/烏/g,"乌").replace(/藥/g,"药")
      .replace(/黃/g,"黄").replace(/聖/g,"圣").replace(/約/g,"约").replace(/貫/g,"贯")
      .replace(/葉/g,"叶").replace(/翹/g,"翘").replace(/鮮/g,"鲜").replace(/補/g,"补")
      .replace(/癢/g,"痒").replace(/腫/g,"肿").replace(/參/g,"参").replace(/靈/g,"灵").toLowerCase();
  }

  function hasTerm(txt, en, zh){
    if (en && new RegExp("(?<![a-z])" + en.replace(/[.*+?^${}()|[\]\\]/g,"\\$&") + "(?![a-z])", "i").test(txt)) return true;
    if (zh && txt.includes(zh)) return true;
    return false;
  }

  function runOfflineCheck(note, herbs){
    const noteNorm = foldZh(note);
    const herbNames = (herbs||[]).map(h => foldZh(h.name||"")).filter(Boolean);
    const combined = noteNorm + "\n" + herbNames.join("\n");

    const expanded = [];
    const expIng = new Set();
    for (const [k, row] of Object.entries(B.patents || {})) {
      if (combined.includes(k)) {
        expanded.push(row);
        (row.items||[]).forEach(x => expIng.add(foldZh(x)));
      }
    }
    const allHerbBlob = herbNames.concat(Array.from(expIng)).join(" ");
    const risks = [];
    const seen = new Set();
    const add = (r) => { if (!seen.has(r.id)) { seen.add(r.id); risks.push(r); } };

    // Core red flags & TCM rules
    if (/(胆道支架|ptcd|ptbd)/.test(combined) && /(发热|发烧|寒战|黄疸|低体温)/.test(combined)) {
      add({id:"EM-001",level:"L1",title:"急症红旗：胆道支架/引流管在位伴发热或黄疸",pair:"胆道支架/PTCD + 发热/寒战/黄疸",ruleExpr:"IF 胆道支架/PTCD在位 AND (发热 OR 寒战 OR 低体温 OR 新发黄疸) → L1",text:"高度警惕急性胆管炎或支架梗阻，请立即评估急诊转诊需求。",caveat:"排除支架术后下降期残留黄疸。",src:"NHS Northern Care Alliance · Post-ERCP Biliary Stents",url:"https://www.northerncarealliance.nhs.uk/patient-information/patient-leaflets/gastroenterology-post-ercp-biliary-stents"});
    }
    if (/(瘙痒|皮肤痒)/.test(noteNorm) && /(缺|未见|无近期).{0,10}(胆红素|肝功)/.test(noteNorm)) {
      add({id:"OBS-SKIN",level:"L1",title:"急症红旗：皮肤瘙痒缺近期肝功/胆红素",pair:"皮肤瘙痒 + 缺失总胆红素/肝功",ruleExpr:"IF 主诉含[皮肤瘙痒] AND 检验状态 ∈ {缺失, 异常}(总胆红素/肝功) → L1",text:"胰腺癌患者新发或加重瘙痒伴缺近期胆红素/肝功，需优先排查胆道梗阻。",caveat:"独立红旗规则（防漏报）。",src:"NCI PDQ · Pancreatic Cancer & Biliary Obstruction",url:"https://www.cancer.gov/types/pancreatic/hp/pancreatic-treatment-pdq"});
    }
    if (/(颈部|锁骨上).{0,8}(肿大|结节|肿块)/.test(noteNorm) && /(胰腺|pdac)/.test(noteNorm)) {
      add({id:"OBS-NECK",level:"L1",title:"急症红旗：新发颈部肿大结节",pair:"颈部/锁骨上肿大 + PDAC 基线",ruleExpr:"IF 症状含[颈部/锁骨上肿大] AND 病史含[PDAC/胰腺癌] → L1",text:"提示需警惕淋巴结转移或中心静脉相关异常，建议先完善影像/专科评估。",caveat:"独立红旗规则。",src:"NCI PDQ · Pancreatic Cancer Clinical Evaluation",url:"https://www.cancer.gov/types/pancreatic/hp/pancreatic-treatment-pdq"});
    }
    if (/(伊立替康|irinotecan|folfirinox|onivyde|cpt-?11)/.test(combined) && /(圣约翰草|贯叶连翘|贯叶金丝桃|st\.?\s*john|舒肝解郁胶囊)/.test(combined)) {
      add({id:"HDI-001",level:"L1",title:"高危中西药交互：圣约翰草 × 伊立替康",pair:"伊立替康/FOLFIRINOX + 贯叶连翘（含舒肝解郁胶囊）",ruleExpr:"IF 方案含[伊立替康/FOLFIRINOX] AND (在用 OR 停药≤14天)[圣约翰草/舒肝解郁胶囊] → L1",text:"贯叶金丝桃强诱导 CYP3A4，可显著降低活性代谢物 SN-38 暴露量。",caveat:"已兼容繁简体别名及含贯叶金丝桃中成药展开。",src:"FDA DailyMed · Irinotecan §7.2 & PubMed PMID 12189228",url:"https://pubmed.ncbi.nlm.nih.gov/12189228/"});
    }
    if (/(替吉奥|替加氟|爱斯万|维康达|s-?1)/.test(combined) && /(卡培他滨|capecitabine|氟尿嘧啶|fluorouracil|5-?fu|氟胞嘧啶)/.test(combined)) {
      add({id:"RX-TEG",level:"L1",title:"替吉奥 × 卡培他滨/氟尿嘧啶（7 天洗脱禁忌）",pair:"替吉奥（替加氟） + 卡培他滨/氟尿嘧啶",ruleExpr:"IF 在用或停药<7天[替吉奥] AND 拟开/在用[卡培他滨/氟尿嘧啶] → L1",text:"替吉奥与卡培他滨/氟尿嘧啶合用或洗脱未满 7 天可致严重骨髓抑制与黏膜毒性。",caveat:"请核对末次停药日期，确保间隔 ≥7 天。",src:"替吉奥胶囊说明书【禁忌】 / Guard KB28",url:"https://ypk.39.net/2012282/manual/"});
    }
    const hswRoots = (herbs||[]).filter(h => { const n = foldZh(h.name); return !/(首乌藤|夜交藤|白首乌)/.test(n) && /(何首乌|首乌黑发)/.test(n); });
    const isProcHsw = (h) => { const n = foldZh(h.name); return (h.proc === "制" || h.proc === "炙" || /^制(何)?首乌/.test(n)) && !/(散剂|冲服)/.test(h.form||""); };
    const rawHsw = hswRoots.filter(h => !isProcHsw(h));
    const procHsw = hswRoots.filter(h => isProcHsw(h));
    if (rawHsw.length) {
      add({id:"TCM-HSW-RAW",level:"L1",title:"生/未标生制何首乌强肝毒风险",pair:rawHsw.map(x=>`${x.name}（${x.proc||"未标生制"} ${x.dose}g）`).join("、"),ruleExpr:"IF 实体=何首乌块根(排除首乌藤/夜交藤) AND 炮制 ∈ {生品, 未标生制/常规未知} → L1 直接拦停",text:"「常规」未明确标注制何首乌即按未知/生品处理，无需等待肝功异常直接触发 L1：请明确炮制规格、排除生品及高危冲服剂型。",caveat:"已自动排除首乌藤/夜交藤。",src:"NIH LiverTox · Polygonum multiflorum (NBK548795)",url:"https://www.ncbi.nlm.nih.gov/books/NBK548795/"});
    }
    if (procHsw.length) {
      const overDose = procHsw.some(x => parseFloat(x.dose) > 12);
      const longCourse = /(连服|连续).{0,4}(1[4-9]|[2-9]\d)\s*(天|日|剂)/.test(combined) || procHsw.some(x => /(1[4-9]|[2-9]\d)\s*(天|日|剂)/.test(x.form||""));
      add({id:"TCM-HSW-PROC",level:(overDose||longCourse)?"L1":"L2",title:(overDose||longCourse)?"制何首乌超剂量（>12g）或长疗程（≥14天）肝毒升级":"制何首乌常规核对 · 建议核查肝功基线与疗程",pair:procHsw.map(x=>`${x.name}（制 ${x.dose}g · ${x.form}）`).join("、"),ruleExpr:(overDose||longCourse)?"IF 实体=制何首乌 AND (日剂量 > 12g OR 连服 ≥ 14天) → L1":"IF 实体=制何首乌 AND 日剂量 ≤ 12g AND 短疗程 → L2",text:(overDose||longCourse)?"制何首乌日剂量超过 12g 或连续服用 ≥14 天显著增加肝损伤风险，需当场减量/缩程或复核肝功。":"低剂量短疗程制何首乌仍建议核对近期肝功基线。",caveat:"已区分炮制规格并校核日剂量与疗程阈值。",src:"NIH LiverTox · Polygonum multiflorum (NBK548795)",url:"https://www.ncbi.nlm.nih.gov/books/NBK548795/"});
    }
    const hyz = (herbs||[]).find(h => /(黄药子|黄独)/.test(foldZh(h.name)));
    if (hyz && (/(散剂|冲服)/.test(hyz.form||"") || hyz.proc === "未标生制")) {
      add({id:"TCM-HYZ",level:"L1",title:"黄药子散剂直接冲服 · 强肝毒拦截",pair:`${hyz.name}（${hyz.form} ${hyz.dose}g）`,ruleExpr:"IF 实体=黄药子(黄独) AND 剂型 ∈ {散剂冲服, 未知} → L1",text:"黄药子散剂直服肝毒风险极高，默认拦停。",caveat:"对照药典与患者肝功基线复核。",src:"NIH LiverTox · Herbal Hepatotoxicity",url:"https://www.ncbi.nlm.nih.gov/books/NBK548441/"});
    }
    const hswExp = Array.from(expIng).some(x => x.includes("何首乌") && !/(首乌藤|夜交藤|白首乌)/.test(x));
    if (hyz && (hswRoots.length || hswExp)) {
      add({id:"TCM-DUAL-LIVER",level:"L1",title:"双重高危肝毒中药叠加",pair:`${hyz.name} + ${hswRoots.length?hswRoots[0].name:"何首乌（中成药展开）"}`,ruleExpr:"IF 命中高危肝毒中药池 ≥ 2 味 → L1",text:"同方或院内外中成药展开合并命中肝毒中药池 ≥2 味不同药材。",caveat:"已纳入 493 个注册中成药展开成分。",src:"NIH LiverTox · Herb-Induced Liver Injury",url:"https://www.ncbi.nlm.nih.gov/books/NBK548441/"});
    }
    for (const [rid, title, lTerms, rTerms] of PAIRS_18_19) {
      const hl = lTerms.find(t => allHerbBlob.includes(t));
      const hr = rTerms.find(t => allHerbBlob.includes(t));
      if (hl && hr) {
        add({id:rid,level:"L2",title,pair:`${hl} × ${hr}`,ruleExpr:`IF 同方或中成药展开同时命中[${hl}] AND [${hr}] → L2`,text:"命中传统配伍复核项，请核对炮制规格与同方必要性。",caveat:"已穿透 493 个注册中成药标签成分。",src:"北京市药监局《中药用药禁忌》附录 III",url:"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9"});
      }
    }
    const topicalKeto = (combined.includes("洗发水") || combined.includes("外用")) && combined.includes("酮康唑") && !/口服.{0,6}酮康唑|酮康唑.{0,6}(片|胶囊|口服)/.test(combined);
    for (const dm of (B.dailymedPairs || [])) {
      if (topicalKeto && (dm.a === "ketoconazole" || dm.b === "ketoconazole")) continue;
      if (hasTerm(combined, dm.a, dm.zh_a) && hasTerm(combined, dm.b, dm.zh_b)) {
        let lvl = "L2";
        if ((dm.a === "warfarin" && L1_WARF.has(dm.b)) || (dm.b === "warfarin" && L1_WARF.has(dm.a)) || L1_MECHS.has(dm.mech)) lvl = "L1";
        else if ((dm.a === "warfarin" && dm.b === "omeprazole") || (dm.b === "warfarin" && dm.a === "omeprazole")) lvl = "L3";
        const ca = dm.zh_a ? `${dm.a}（${dm.zh_a}）` : dm.a;
        const cb = dm.zh_b ? `${dm.b}（${dm.zh_b}）` : dm.b;
        add({id:dm.id,level:lvl,title:`FDA DailyMed 交互：${ca} × ${cb}`,pair:`${ca} + ${cb} · ${dm.mech}`,ruleExpr:`IF 在用[${dm.zh_a||dm.a}] AND 合并[${dm.zh_b||dm.b}] → ${lvl}（${dm.mech}）`,text:`FDA DailyMed 说明书 §${dm.sec} 提示「${dm.mech}」风险，请核实实际在用状态与剂量。`,caveat:"公开说明书结构化抽取。",src:`FDA DailyMed · ${dm.a.toUpperCase()} §${dm.sec}`,url:dm.url});
      }
    }
    const blood = (herbs||[]).filter(h => /(当归|川芎|丹参|红花|三七)/.test(foldZh(h.name)) && !/(土三七|菊三七)/.test(foldZh(h.name)));
    if (/(利伐沙班|华法林|阿哌沙班|胃炎)/.test(combined) && blood.length) {
      add({id:"TCM-BLEED",level:"L3",title:"活血化瘀药合并抗凝/胃炎出血旁注留意",pair:`${blood.map(x=>x.name).join("/")} × 抗凝药/胃炎`,ruleExpr:"IF 处方含[当归/川芎/丹参/红花/三七](排除土三七) AND 在用[抗凝药/胃炎] → L3",text:"建议留意牙龈出血、皮肤瘀斑或黑便征兆；避免再叠加丹参/红花。",caveat:"常规旁注提示，已排除土三七。",src:"NIH NCCIH · Herb–Drug Interactions Digest",url:"https://www.nccih.nih.gov/health/providers/digest/herb-drug-interactions"});
    }
    const ord = {L1:0, L2:1, L3:2};
    risks.sort((x,y) => (ord[x.level]??9) - (ord[y.level]??9));
    return { risks, expanded_patents: expanded };
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function(url, opts){
    const u = String(url || "");
    if (u.endsWith("/api/workstation/rules")) {
      return new Response(JSON.stringify({total:B.rulesCatalog.length, rules:B.rulesCatalog}), {status:200, headers:{"Content-Type":"application/json"}});
    }
    if (u.endsWith("/api/workstation/vocab")) {
      return new Response(JSON.stringify({total:B.vocabItems.length, items:B.vocabItems}), {status:200, headers:{"Content-Type":"application/json"}});
    }
    if (u.endsWith("/api/workstation/check")) {
      const body = opts && opts.body ? JSON.parse(opts.body) : {};
      return new Response(JSON.stringify(runOfflineCheck(body.note||"", body.herbs||[])), {status:200, headers:{"Content-Type":"application/json"}});
    }
    if (u.endsWith("/api/workstation/llm_extract")) {
      return new Response(JSON.stringify({available:false, reason:"GitHub Pages 纯静态演示模式（无后台 API Key），已启用完整本地确定性规则引擎"}), {status:200, headers:{"Content-Type":"application/json"}});
    }
    if (u.endsWith("/api/intake")) {
      return new Response(JSON.stringify({facts:[]}), {status:200, headers:{"Content-Type":"application/json"}});
    }
    return origFetch(url, opts);
  };
})();
</script>
"""


def main() -> int:
    # Preserve previous dark CT viewer demo as docs/legacy.html if not yet backed up
    old_index = DOCS / "index.html"
    legacy_out = DOCS / "legacy.html"
    if old_index.exists() and not legacy_out.exists():
        shutil.copy2(old_index, legacy_out)

    bundle = build_offline_bundle()
    bundle_json = json.dumps(bundle, ensure_ascii=False).replace("<", r"\u003c")
    shim = OFFLINE_SHIM_JS.replace("__BUNDLE_JSON__", bundle_json)

    src_html = (ROOT / "workstation.html").read_text(encoding="utf-8")
    # Update legacy link for static pages & inject offline shim before main script
    static_html = src_html.replace('href="/legacy"', 'href="./legacy.html"')
    static_html = static_html.replace("v0.29 · 全站统一版", "v0.29 · 公开演示")
    static_html = static_html.replace("<script>\nconst STEPS_ZH =", shim + "\n<script>\nconst STEPS_ZH =", 1)
    assert "__STATIC_PAGES_BUNDLE__" in static_html

    old_index.write_text(static_html, encoding="utf-8")
    print(f"Built static GitHub Pages demo -> {old_index} ({old_index.stat().st_size} bytes)")

    # Verify offline via file:// in headless Chromium!
    errors = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": 1440, "height": 900})
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(old_index.as_uri(), wait_until="load")
        assert pg.input_value("#caseNote") == "", "Must start blank!"

        # Test offline autocomplete ('白' and '平消')
        pg.fill("#caseNote", "合成复诊：院外自服平消胶囊。")
        pg.click("#btnToStep2")
        pg.fill("#addName", "白")
        pg.wait_for_timeout(100)
        assert "白芍" in pg.inner_text("#acMenu")
        pg.fill("#addName", "人参")
        pg.click("#btnAddHerb")
        pg.click("#btnToStep3")
        pg.wait_for_timeout(2400)
        assert "十九畏" in pg.inner_text("#riskCards"), "Offline patent expansion 平消胶囊+人参 must trigger 十九畏!"

        # Test offline Evidence Knowledge Base (81 rules)
        pg.click('.side-link[data-view="rules"]')
        pg.wait_for_timeout(150)
        assert "/ 81" in pg.inner_text("#rulesCountPill")
        b.close()

    assert not errors, f"Page errors in static demo: {errors}"
    print("OFFLINE GITHUB PAGES STATIC DEMO E2E PASSED (0 errors)!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
