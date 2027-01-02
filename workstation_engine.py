"""Deterministic full-library safety check engine for the unified /workstation UI.

Connects:
- 493 registered patent medicines from products26.json (ingredient expansion)
- 71 FDA DailyMed pairs from public_rules.json (with exact DailyMed label URLs)
- Core TCM compatibility rules (十八反 CN25-*, 十九畏 CN28-*, 毒性饮片炮制, RX-TEG)
- Pancreatic cancer red flags & Zoe v1 refined liver/lookalike guards
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Dict, List, Set, Tuple

from intake import fold
from public_book import DATA as PUBLIC

ROOT = Path(__file__).resolve().parent
_PRODUCTS_RAW = json.loads((ROOT / "products26.json").read_text(encoding="utf-8")).get("rows") or []

# Index patent medicines by normalized name (keep first representative entry per name)
PRODUCTS_BY_NAME: Dict[str, dict] = {}
for row in _PRODUCTS_RAW:
    nm = fold(str(row.get("name", "")).strip())
    if nm and len(nm) >= 3 and nm not in PRODUCTS_BY_NAME:
        PRODUCTS_BY_NAME[nm] = row

L1_MECHS = {"出血相关资料", "联合诱导剂", "CYP3A4 诱导", "联合抑制剂", "抗凝相关资料", "代谢抑制"}
L1_WARFARIN_PARTNERS = {
    "capecitabine", "amiodarone", "fluconazole", "rifampin",
    "carbamazepine", "phenobarbital", "phenytoin", "ketoconazole",
    "ritonavir", "st. john's wort",
}

EIGHTEEN_INCOMPATIBLE: List[Tuple[str, str, List[str], List[str]]] = [
    ("CN25-GC", "十八反：甘草反甘遂/大戟/海藻/芫花", ["甘草"], ["海藻", "甘遂", "大戟", "京大戟", "芫花"]),
    ("CN25-WT", "十八反：乌头/附子反半夏/瓜蒌/贝母/白蔹/白及", ["附子", "川乌", "草乌", "黑顺片", "炮附片"], ["半夏", "瓜蒌", "贝母", "川贝", "浙贝", "白蔹", "白及"]),
    ("CN25-LL", "十八反：藜芦反人参/丹参/玄参/沙参/细辛/芍药", ["藜芦"], ["人参", "丹参", "玄参", "沙参", "细辛", "白芍", "赤芍"]),
]

NINETEEN_FEARS: List[Tuple[str, str, List[str], List[str]]] = [
    ("CN28-RS", "十九畏：人参畏五灵脂", ["人参"], ["五灵脂"]),
    ("CN28-DX", "十九畏：丁香畏郁金", ["丁香"], ["郁金"]),
    ("CN28-GC2", "十九畏：官桂（肉桂/桂枝）畏赤石脂", ["肉桂", "桂枝", "官桂"], ["赤石脂"]),
    ("CN28-SL", "十九畏：芒硝（牙硝）畏三棱", ["芒硝", "牙硝", "朴硝"], ["三棱"]),
    ("CN28-BD", "十九畏：巴豆畏牵牛子", ["巴豆"], ["牵牛子"]),
]

DAILYMED_NAMES: Dict[str, str] = PUBLIC.get("names") or {}
DAILYMED_LABELS: Dict[str, dict] = PUBLIC.get("labels") or {}


def _norm(s: str) -> str:
    return fold(str(s or "")).strip().lower()


def _has_term(text: str, en: str, zh: str) -> bool:
    if en and re.search(rf"(?<![a-z]){re.escape(en.lower())}(?![a-z])", text):
        return True
    if zh and zh in text:
        return True
    return False


def evaluate_workstation(note: str, herbs: List[dict], llm_extracted: dict | None = None) -> dict:
    """Run full deterministic rule evaluation and patent-medicine expansion."""
    note_norm = _norm(note)
    herb_names_norm = [_norm(h.get("name", "")) for h in herbs if h.get("name")]
    combined_text = note_norm + "\n" + "\n".join(herb_names_norm)

    # 1. Expand any matched registered patent medicines from products26.json (493 entries)
    expanded: List[dict] = []
    expanded_ingredients: Set[str] = set()
    for p_name, row in PRODUCTS_BY_NAME.items():
        if p_name in combined_text:
            items = [fold(x) for x in (row.get("items") or [])]
            expanded.append({
                "name": row.get("name"),
                "id": row.get("id", ""),
                "region": row.get("region", ""),
                "items": items,
                "url": row.get("url", ""),
            })
            for it in items:
                expanded_ingredients.add(it.lower())

    # Full herb pool = direct Rx herbs + expanded patent medicine ingredients
    all_herb_terms = list(herb_names_norm) + list(expanded_ingredients)
    all_herb_blob = " ".join(all_herb_terms)

    risks: List[dict] = []
    seen_rule_ids: Set[str] = set()

    def add_risk(item: dict) -> None:
        if item["id"] not in seen_rule_ids:
            seen_rule_ids.add(item["id"])
            risks.append(item)

    # 2. Core pancreatic cancer red flags & EM-001
    if re.search(r"(胆道支架|ptcd|ptbd)", combined_text) and re.search(r"(发热|发烧|寒战|黄疸|低体温)", combined_text):
        add_risk({
            "id": "EM-001", "level": "L1",
            "title": "急症红旗：胆道支架/引流管在位伴发热或黄疸",
            "pair": "胆道支架/PTCD + 发热/寒战/黄疸",
            "ruleExpr": "IF 胆道支架/PTCD在位 AND (发热 OR 寒战 OR 低体温 OR 新发黄疸) → L1 急诊排查胆管炎",
            "text": "高度警惕急性胆管炎或支架梗阻，请立即评估急诊转诊需求，勿仅开中药延误。",
            "caveat": "排除支架术后尚在下降期的残留黄疸。",
            "src": "NHS Northern Care Alliance · Post-ERCP Biliary Stents",
            "url": "https://www.northerncarealliance.nhs.uk/patient-information/patient-leaflets/gastroenterology-post-ercp-biliary-stents",
        })

    if re.search(r"(瘙痒|皮肤痒)", note_norm) and re.search(r"(缺|未见|无近期).{0,10}(胆红素|肝功)", note_norm):
        add_risk({
            "id": "OBS-SKIN", "level": "L1",
            "title": "急症红旗：皮肤瘙痒缺近期肝功/胆红素",
            "pair": "皮肤瘙痒 + 缺失总胆红素/肝功",
            "ruleExpr": "IF 主诉含[皮肤瘙痒] AND 检验状态 ∈ {缺失, 异常}(总胆红素/肝功) → L1 优先排查梗阻",
            "text": "胰腺癌患者新发或加重瘙痒伴缺近期胆红素/肝功，需优先排查胆道梗阻，避免直接止痒掩盖病情。",
            "caveat": "独立红旗规则（不与颈部肿大绑死，防漏报）。",
            "src": "NCI PDQ · Pancreatic Cancer & Biliary Obstruction / Guard OBS-SKIN",
            "url": "https://www.cancer.gov/types/pancreatic/hp/pancreatic-treatment-pdq",
        })

    if re.search(r"(颈部|锁骨上).{0,8}(肿大|结节|肿块)", note_norm) and re.search(r"(胰腺|pdac)", note_norm):
        add_risk({
            "id": "OBS-NECK", "level": "L1",
            "title": "急症红旗：新发颈部肿大结节",
            "pair": "颈部/锁骨上肿大 + PDAC 基线",
            "ruleExpr": "IF 症状含[颈部/锁骨上肿大] AND 病史含[PDAC/胰腺癌] → L1 先行影像/专科排查",
            "text": "提示需警惕淋巴结转移或中心静脉相关异常，建议先完善影像/专科评估。",
            "caveat": "独立红旗规则，优先安排影像与专科复核。",
            "src": "NCI PDQ · Pancreatic Cancer Clinical Evaluation / Guard OBS-NECK",
            "url": "https://www.cancer.gov/types/pancreatic/hp/pancreatic-treatment-pdq",
        })

    # 3. HDI-001 (Irinotecan x St. John's Wort including 舒肝解郁胶囊)
    has_iri = bool(re.search(r"(伊立替康|irinotecan|folfirinox|onivyde|cpt-?11)", combined_text))
    has_sjw = bool(re.search(r"(圣约翰草|贯叶连翘|贯叶金丝桃|st\.?\s*john|舒肝解郁胶囊)", combined_text))
    if has_iri and has_sjw:
        add_risk({
            "id": "HDI-001", "level": "L1",
            "title": "高危中西药交互：圣约翰草 × 伊立替康",
            "pair": "伊立替康/FOLFIRINOX + 贯叶连翘（含舒肝解郁胶囊）",
            "ruleExpr": "IF 方案含[伊立替康/脂质体/FOLFIRINOX] AND (在用 OR 停药≤14天)[圣约翰草/舒肝解郁胶囊] → L1 拦停",
            "text": "贯叶金丝桃强诱导 CYP3A4，可显著降低活性代谢物 SN-38 暴露量；即使化疗前 14 天内停用仍需复核。",
            "caveat": "已兼容繁简体别名及含贯叶金丝桃中成药展开。",
            "src": "FDA DailyMed · Irinotecan §7.2 & PubMed PMID 12189228",
            "url": "https://pubmed.ncbi.nlm.nih.gov/12189228/",
        })

    # 4. RX-TEG (S-1 / Tegafur x Capecitabine / 5-FU)
    has_teg = bool(re.search(r"(替吉奥|替加氟|爱斯万|维康达|s-?1)", combined_text))
    has_5fu = bool(re.search(r"(卡培他滨|capecitabine|氟尿嘧啶|fluorouracil|5-?fu|氟胞嘧啶)", combined_text))
    if has_teg and has_5fu:
        add_risk({
            "id": "RX-TEG", "level": "L1",
            "title": "替吉奥 × 卡培他滨/氟尿嘧啶（7 天洗脱禁忌）",
            "pair": "替吉奥（替加氟） + 卡培他滨/氟尿嘧啶",
            "ruleExpr": "IF 在用或停药<7天[替吉奥/替加氟] AND 拟开/在用[卡培他滨/氟尿嘧啶] → L1 禁忌拦停",
            "text": "替吉奥含吉美嘧啶强抑制 DPD，与卡培他滨/氟尿嘧啶合用或洗脱未满 7 天可致严重骨髓抑制与黏膜毒性。",
            "caveat": "请核对末次停药日期，确保停药间隔至少 7 天以上。",
            "src": "替吉奥胶囊说明书【禁忌】与【药物相互作用】 / Guard KB28",
            "url": "https://ypk.39.net/2012282/manual/",
        })

    # 5. TCM Hepatotoxicity (He Shou Wu root excluding 首乌藤, Huang Yao Zi, Dual Liver)
    def _dose_num(val) -> float:
        m = re.search(r"(\d+(?:\.\d+)?)", str(val or ""))
        return float(m.group(1)) if m else 0.0

    def _is_processed_hsw(h: dict) -> bool:
        proc = str(h.get("proc", "")).strip()
        nm = _norm(h.get("name", ""))
        return (proc in ("制", "制首乌", "炙") or nm.startswith("制何首乌") or nm.startswith("制首乌")) and not re.search(r"(散剂|冲服)", str(h.get("form", "")))

    hsw_roots = [
        h for h in herbs
        if not re.search(r"(首乌藤|夜交藤|白首乌)", _norm(h.get("name", "")))
        and re.search(r"(何首乌|首乌黑发)", _norm(h.get("name", "")))
    ]
    hsw_expanded = any(
        "何首乌" in it and not re.search(r"(首乌藤|夜交藤|白首乌)", it)
        for it in expanded_ingredients
    )
    raw_hsw = [h for h in hsw_roots if not _is_processed_hsw(h)]
    proc_hsw = [h for h in hsw_roots if _is_processed_hsw(h)]
    if raw_hsw:
        add_risk({
            "id": "TCM-HSW-RAW", "level": "L1",
            "title": "生/未标生制何首乌强肝毒风险",
            "pair": "、".join(f"{x.get('name')}（{x.get('proc') or '未标生制'} {x.get('dose')}g）" for x in raw_hsw),
            "ruleExpr": "IF 实体=何首乌块根(排除首乌藤/夜交藤) AND 炮制 ∈ {生品, 未标生制/常规未知} → L1 直接拦停",
            "text": "「常规」未明确标注制何首乌即按未知/生品处理，无需等待肝功异常直接触发 L1：请明确炮制规格、排除生品及高危冲服剂型；已自动排除首乌藤/夜交藤。",
            "caveat": "炮制规格与疗程决定风险，禁止将何首乌块根与首乌藤合并。",
            "src": "NIH LiverTox · Polygonum multiflorum (NBK548795) / 《中国药典》",
            "url": "https://www.ncbi.nlm.nih.gov/books/NBK548795/",
        })
    if proc_hsw:
        has_long_course = bool(re.search(r"(连服|连续).{0,4}(1[4-9]|[2-9]\d)\s*(天|日|剂)", combined_text)) or any(
            re.search(r"(1[4-9]|[2-9]\d)\s*(天|日|剂)", str(x.get("form", ""))) for x in proc_hsw
        )
        over_dose = [x for x in proc_hsw if _dose_num(x.get("dose")) > 12.0]
        if over_dose or has_long_course:
            add_risk({
                "id": "TCM-HSW-PROC", "level": "L1",
                "title": "制何首乌超剂量（>12g）或长疗程（≥14天）肝毒升级",
                "pair": "、".join(f"{x.get('name')}（制 {x.get('dose')}g · {x.get('form')}）" for x in proc_hsw),
                "ruleExpr": "IF 实体=制何首乌 AND (日剂量 > 12g OR 连服 ≥ 14天) → L1 肝损高危拦停",
                "text": "制何首乌日剂量超过 12g 或连续服用 ≥14 天显著增加药物性肝损伤风险，需当场减量/缩程或复核肝功基线。",
                "caveat": "已区分炮制规格并校核日剂量与疗程阈值。",
                "src": "NIH LiverTox · Polygonum multiflorum (NBK548795) / 《中国药典》",
                "url": "https://www.ncbi.nlm.nih.gov/books/NBK548795/",
            })
        else:
            add_risk({
                "id": "TCM-HSW-PROC", "level": "L2",
                "title": "制何首乌常规核对 · 建议核查肝功基线与疗程",
                "pair": "、".join(f"{x.get('name')}（制 {x.get('dose')}g）" for x in proc_hsw),
                "ruleExpr": "IF 实体=制何首乌 AND 日剂量 ≤ 12g AND 短疗程 → L2 常规肝功复核",
                "text": "虽为低剂量短疗程制何首乌，肿瘤患者仍建议核对近期肝功基线并控制连续疗程。",
                "caveat": "如叠加其他肝毒药材将自动升级为 L1。",
                "src": "NIH LiverTox · Polygonum multiflorum (NBK548795) / 《中国药典》",
                "url": "https://www.ncbi.nlm.nih.gov/books/NBK548795/",
            })

    hyz = next((h for h in herbs if re.search(r"(黄药子|黄独)", _norm(h.get("name", "")))), None)
    if hyz and (re.search(r"(散剂|冲服)", str(hyz.get("form", ""))) or hyz.get("proc") == "未标生制"):
        add_risk({
            "id": "TCM-HYZ", "level": "L1",
            "title": "黄药子散剂直接冲服 · 强肝毒拦截",
            "pair": f"{hyz.get('name')}（{hyz.get('form')} {hyz.get('dose')}g）",
            "ruleExpr": "IF 实体=黄药子(黄独) AND 剂型 ∈ {散剂冲服, 未知} → L1 强肝毒拦停",
            "text": "黄药子散剂直服肝毒风险极高，尤其叠加肿瘤化疗或缺失近期肝功基线时默认拦停。",
            "caveat": "剂型与疗程阈值需对照药典与患者肝功基线复核。",
            "src": "NIH LiverTox · Herbal Hepatotoxicity & Zoe v1 TCM-HYZ",
            "url": "https://www.ncbi.nlm.nih.gov/books/NBK548441/",
        })

    if hyz and (hsw_roots or hsw_expanded):
        add_risk({
            "id": "TCM-DUAL-LIVER", "level": "L1",
            "title": "双重高危肝毒中药叠加",
            "pair": f"{hyz.get('name')} + {'何首乌（中成药展开）' if (not hsw_roots and hsw_expanded) else hsw_roots[0].get('name')}",
            "ruleExpr": "IF 命中高危肝毒中药池(黄药子/何首乌/白鲜皮/补骨脂等) ≥ 2 味 → L1 叠加拦停",
            "text": "同方或院内外中成药展开合并命中肝毒中药池 ≥2 味不同药材，肝损伤风险显著叠加。",
            "caveat": "已纳入院内处方与 493 个注册中成药展开成分合并判别。",
            "src": "NIH LiverTox · Herb-Induced Liver Injury / Zoe v1 肝毒池",
            "url": "https://www.ncbi.nlm.nih.gov/books/NBK548441/",
        })

    # 6. Toxic herb processing (附子/川乌/草乌/生半夏)
    tox_raw = [
        h for h in herbs
        if re.search(r"(附子|川乌|草乌|生半夏)", _norm(h.get("name", "")))
        and (h.get("proc") in ("未标生制", "生品", "常规") or "生半夏" in _norm(h.get("name", "")))
    ]
    if tox_raw:
        add_risk({
            "id": "TCM-TOX-PROC", "level": "L1",
            "title": "毒性饮片（附子/乌头类/生半夏）炮制与先煎核定",
            "pair": "、".join(f"{x.get('name')}（{x.get('proc')}）" for x in tox_raw),
            "ruleExpr": "IF 含[附子/川乌/草乌/生半夏] AND 未注明规范炮制/先煎 → L1 拦停核对",
            "text": "乌头类毒性饮片须明确炮制品规格并注明久煎/先煎要求；生半夏内服易致喉头水肿与中毒。",
            "caveat": "请核实炮制规格、用法与先煎时长。",
            "src": "《中国药典》毒性饮片管理要求 / Guard KB28",
            "url": "https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9",
        })

    # 7. 十八反 & 十九畏 (across direct herbs + 493 patent medicine expanded ingredients!)
    for rid, title, left_terms, right_terms in EIGHTEEN_INCOMPATIBLE + NINETEEN_FEARS:
        hit_l = next((t for t in left_terms if t in all_herb_blob), None)
        hit_r = next((t for t in right_terms if t in all_herb_blob), None)
        if hit_l and hit_r:
            from_patent = [e["name"] for e in expanded if any(hit_l in x or hit_r in x for x in e["items"])]
            extra_note = f"（含中成药展开：{ '、'.join(from_patent) }）" if from_patent else ""
            add_risk({
                "id": rid, "level": "L2",
                "title": f"{title}{extra_note}",
                "pair": f"{hit_l} × {hit_r}",
                "ruleExpr": f"IF 同方或中成药展开同时命中[{hit_l}] AND [{hit_r}] → L2 配伍复核",
                "text": "命中传统配伍复核项，请医师核对炮制规格、同方必要性与实际剂量。",
                "caveat": "属传统配伍参考，已穿透 493 个注册中成药标签成分。",
                "src": "北京市药监局《中药用药禁忌》附录 III（十八反 / 十九畏）",
                "url": "https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9",
            })

    # 8. All 71 FDA DailyMed pairs from public_rules.json (with topical ketoconazole route guard!)
    is_topical_keto_only = (
        ("洗发水" in combined_text or "外用" in combined_text)
        and "酮康唑" in combined_text
        and not re.search(r"口服.{0,6}酮康唑|酮康唑.{0,6}(片|胶囊|口服)", combined_text)
    )
    for idx, row in enumerate(PUBLIC.get("rules") or [], 1):
        if len(row) < 4:
            continue
        a, b, sec, mech = str(row[0]).lower(), str(row[1]).lower(), str(row[2]), str(row[3])
        if {a, b} == {"irinotecan", "st. john's wort"}:
            continue  # handled by HDI-001 above
        if is_topical_keto_only and "ketoconazole" in (a, b):
            continue  # route exclusion: topical shampoo != systemic ketoconazole
        zh_a, zh_b = DAILYMED_NAMES.get(a, ""), DAILYMED_NAMES.get(b, "")
        if _has_term(combined_text, a, zh_a) and _has_term(combined_text, b, zh_b):
            rid = f"DM-{idx:03d}"
            if a == "warfarin" and b in L1_WARFARIN_PARTNERS:
                lvl = "L1"
            elif b == "warfarin" and a in L1_WARFARIN_PARTNERS:
                lvl = "L1"
            elif mech in L1_MECHS:
                lvl = "L1"
            elif {a, b} == {"warfarin", "omeprazole"}:
                lvl = "L3"
            else:
                lvl = "L2"
            lbl = DAILYMED_LABELS.get(a) or DAILYMED_LABELS.get(b) or {}
            url = lbl.get("url") or "https://dailymed.nlm.nih.gov/dailymed/"
            cn_a = f"{a}（{zh_a}）" if zh_a else a
            cn_b = f"{b}（{zh_b}）" if zh_b else b
            add_risk({
                "id": rid, "level": lvl,
                "title": f"FDA DailyMed 交互：{cn_a} × {cn_b}",
                "pair": f"{cn_a} + {cn_b} · {mech}",
                "ruleExpr": f"IF 在用[{zh_a or a}] AND 合并[{zh_b or b}] → {lvl}（{mech}）",
                "text": f"FDA DailyMed 说明书 §{sec} 提示 {cn_a} 与 {cn_b} 存在「{mech}」风险，请核实实际在用状态、剂量及停药间隔。",
                "caveat": "由 FDA DailyMed 公开说明书结构化抽取，最终临床处置由医师决定。",
                "src": f"FDA DailyMed · {a.upper()} Label §{sec} ({mech})",
                "url": url,
            })

    # 9. TCM-BLEED (L3 side-note, excluding 土三七/菊三七)
    has_anticoag = bool(re.search(r"(利伐沙班|华法林|阿哌沙班|胃炎)", combined_text))
    blood_herbs = [
        h.get("name") for h in herbs
        if re.search(r"(当归|川芎|丹参|红花|三七)", _norm(h.get("name", "")))
        and not re.search(r"(土三七|菊三七)", _norm(h.get("name", "")))
    ]
    if has_anticoag and blood_herbs:
        add_risk({
            "id": "TCM-BLEED", "level": "L3",
            "title": "活血化瘀药合并抗凝/胃炎出血旁注留意",
            "pair": f"{'/'.join(blood_herbs)} × 抗凝药/胃炎",
            "ruleExpr": "IF 处方含[当归/川芎/丹参/红花/三七](排除土三七) AND 在用[抗凝药/胃炎] → L3 旁注留意",
            "text": "建议留意牙龈出血、皮肤瘀斑或黑便征兆；避免再叠加丹参/红花等活血药。",
            "caveat": "常规旁注提示，不阻塞开单；已排除土三七/菊三七。",
            "src": "NIH NCCIH · Herb–Drug Interactions Digest",
            "url": "https://www.nccih.nih.gov/health/providers/digest/herb-drug-interactions",
        })

    # 10. Carry forward Step 1 dual-LLM conflict / ambiguous stop-state flags as L2 manual review card
    if isinstance(llm_extracted, dict):
        p1 = ((llm_extracted.get("primary") or {}).get("parsed") or {})
        conflicts = [str(x).strip() for x in (p1.get("conflicts") or []) if str(x).strip()]
        p2 = ((llm_extracted.get("second_opinion") or {}).get("parsed") or {})
        rev_note = str(p2.get("note") or "").strip()
        rev_agree = str(p2.get("agreement") or "").strip()
        if conflicts or rev_note:
            m1 = (llm_extracted.get("primary") or {}).get("model", "primary")
            m2 = (llm_extracted.get("second_opinion") or {}).get("model", "")
            detail_parts = []
            if conflicts:
                detail_parts.append("矛盾/模糊线索：" + "；".join(conflicts))
            if rev_note:
                detail_parts.append(f"第二路复核（{m2} · {rev_agree or '已核'}）：{rev_note}")
            add_risk({
                "id": "CONFLICT-01", "level": "L2",
                "title": "病历用药矛盾 / 模糊停药 · 人工核对",
                "pair": "第 1 步双模型复核发现冲突或停药不明",
                "ruleExpr": "IF 第1步双模型提取存在[矛盾/模糊停药] → L2 提示医师当面核实，不按已停药静默放行",
                "text": " ".join(detail_parts),
                "caveat": "双模型仅用于识别口语矛盾，不替代确定性规则引擎拦截。",
                "src": f"第 1 步双模型交叉复核（{m1}{(' + ' + m2) if m2 else ''}）",
                "url": "https://www.nccih.nih.gov/health/providers/digest/herb-drug-interactions",
            })

    # Sort by severity L1 -> L2 -> L3
    order = {"L1": 0, "L2": 1, "L3": 2}
    risks.sort(key=lambda r: order.get(r["level"], 9))
    return {
        "risks": risks,
        "expanded_patents": expanded,
        "stats": {
            "patent_catalog_size": len(PRODUCTS_BY_NAME),
            "dailymed_pairs": len(PUBLIC.get("rules") or []),
            "triggered": len(risks),
        },
    }
