"""Build clean, deduplicated rules_concepts.json with consistent entity src/rho,
clinically calibrated provisional L1/L2/L3 severities, stratified seen/unseen splits,
and core Guard v0.28-v0.29 TCM/clinical rules alongside FDA DailyMed pairs.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List, Set, Tuple

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().with_name("rules_concepts.json")

DEFAULT_RHO = {
    "medication": 0.85,
    "symptom": 0.90,
    "history": 0.80,
    "lab": 0.65,
    "otc_herb": 0.35,
}

# Canonical botanical / OTC / dietary supplement terms (consistent src=otc_herb, rho=0.35)
OTC_BOTANICAL_TERMS = {
    "st. john's wort", "echinacea", "garlic", "ginkgo", "ginseng",
    "grapefruit juice", "coq10", "coenzyme q10", "co-enzyme q 10", "co-enzyme q10",
    "goldenseal", "curcumin", "cranberry", "dong quai",
    "danshen", "turmeric", "milk thistle", "green tea", "valerian",
    "圣约翰草", "贯叶连翘", "何首乌", "生何首乌", "制何首乌", "黄药子",
    "甘草", "海藻", "附子", "川乌", "草乌", "半夏", "当归", "川芎",
    "丹参", "红花", "三七", "白鲜皮", "人参", "党参", "五灵脂",
    "中成药", "散剂", "附子理中丸", "平消胶囊",
}

# Canonical alias mapping so CN/EN pairs deduplicate cleanly
CANON_ALIAS = {
    "irinotecan": "irinotecan",
    "伊立替康": "irinotecan",
    "st. john's wort": "st_johns_wort",
    "st. john’s wort": "st_johns_wort",
    "圣约翰草": "st_johns_wort",
    "贯叶连翘": "st_johns_wort",
    "warfarin": "warfarin",
    "华法林": "warfarin",
    "clopidogrel": "clopidogrel",
    "氯吡格雷": "clopidogrel",
    "rivaroxaban": "rivaroxaban",
    "利伐沙班": "rivaroxaban",
    "apixaban": "apixaban",
    "阿哌沙班": "apixaban",
    "capecitabine": "capecitabine",
    "卡培他滨": "capecitabine",
}

SEVERITY_DEFINITIONS = {
    "L1": "致命/严重风险：默认必须拦停并提醒当场修方，或经医师填理由双签/例外确认（不可静默放行）。",
    "L2": "中度/需复核风险：弹窗/卡片提示人工核对实际用药、剂量、配伍或检验基线，确认后可继续。",
    "L3": "低度/留意提示：旁注提醒（如常规监测或一般注意事项），不阻塞开单。",
}

# Core TCM, oncology chemo & clinical red-flag rules reflecting Guard v0.28-v0.29 (all pending clinician sign-off)
CORE_TCM_RULES: List[dict] = [
    {
        "rule_id": "TCM-HSW",
        "severity": "L1",
        "title": "何首乌（未标生/制或长疗程）肝损伤风险",
        "mechanism": "肝毒性 / 炮制与疗程",
        "seen": True,
        "concepts": [
            {"cid": "TCM-HSW.c1", "text": "确认处方含何首乌（未标生制或拟连服≥14剂）", "src": "otc_herb", "rho": 0.35},
            {"cid": "TCM-HSW.c2", "text": "确认存在肝功/胆红素异常或缺近期肝功基线", "src": "lab", "rho": 0.65},
        ],
        "trigger_groups": [["TCM-HSW.c1"], ["TCM-HSW.c2"]],
        "evidence_src": ["NMPA 含何首乌保健食品/药品肝损伤风险提示（待对照现行《中国药典》复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "TCM-HYZ",
        "severity": "L1",
        "title": "黄药子（散剂直服/剂量偏重）强肝毒风险",
        "mechanism": "肝毒性 / 剂型与剂量",
        "seen": False,
        "concepts": [
            {"cid": "TCM-HYZ.c1", "text": "确认处方含黄药子散剂冲服或剂量超常规上限", "src": "otc_herb", "rho": 0.35},
            {"cid": "TCM-HYZ.c2", "text": "确认伴随肿瘤化疗/肝损药或缺失近期肝功化验", "src": "lab", "rho": 0.65},
        ],
        "trigger_groups": [["TCM-HYZ.c1"], ["TCM-HYZ.c2"]],
        "evidence_src": ["《中国药典》黄药子项下毒性与用量提示（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "TCM-DUAL-LIVER",
        "severity": "L1",
        "title": "双重肝毒中药叠加（黄药子 + 何首乌 / 白鲜皮）",
        "mechanism": "肝毒性叠加",
        "seen": False,
        "concepts": [
            {"cid": "TCM-DUAL-LIVER.c1", "text": "确认同方含黄药子", "src": "otc_herb", "rho": 0.35},
            {"cid": "TCM-DUAL-LIVER.c2", "text": "确认同方或院外合并何首乌或白鲜皮", "src": "otc_herb", "rho": 0.35},
        ],
        "trigger_groups": [["TCM-DUAL-LIVER.c1"], ["TCM-DUAL-LIVER.c2"]],
        "evidence_src": ["Guard v0.28 肝毒叠加规则草案（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "TCM-GC-HZ",
        "severity": "L2",
        "title": "十八反配伍复核（甘草 × 海藻）",
        "mechanism": "中药配伍禁忌",
        "seen": True,
        "concepts": [
            {"cid": "TCM-GC-HZ.c1", "text": "确认处方或院外中成药含甘草", "src": "otc_herb", "rho": 0.35},
            {"cid": "TCM-GC-HZ.c2", "text": "确认处方含海藻", "src": "otc_herb", "rho": 0.35},
        ],
        "trigger_groups": [["TCM-GC-HZ.c1"], ["TCM-GC-HZ.c2"]],
        "evidence_src": ["《中国药典》十八反配伍核对项（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "TCM-19WEI",
        "severity": "L2",
        "title": "十九畏配伍复核（人参 × 五灵脂，含平消胶囊等中成药展开成分）",
        "mechanism": "中药配伍禁忌",
        "seen": False,
        "concepts": [
            {"cid": "TCM-19WEI.c1", "text": "确认处方或扶正制剂含人参", "src": "otc_herb", "rho": 0.35},
            {"cid": "TCM-19WEI.c2", "text": "确认同方或院外中成药（如平消胶囊）含五灵脂", "src": "otc_herb", "rho": 0.35},
        ],
        "trigger_groups": [["TCM-19WEI.c1"], ["TCM-19WEI.c2"]],
        "evidence_src": ["北京市药监局《中药用药禁忌》附录 III 十九畏 CN28-RS（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "TCM-TOX-PROC",
        "severity": "L1",
        "title": "毒性饮片/含毒性成分中成药（附子/川乌/草乌/生半夏）炮制核定",
        "mechanism": "毒性药材 / 炮制与剂量",
        "seen": True,
        "concepts": [
            {"cid": "TCM-TOX-PROC.c1", "text": "确认处方或自带中成药含附子/乌头类/生半夏", "src": "otc_herb", "rho": 0.35},
            {"cid": "TCM-TOX-PROC.c2", "text": "确认处方医嘱未注明炮制规格或先煎要求", "src": "medication", "rho": 0.85},
        ],
        "trigger_groups": [["TCM-TOX-PROC.c1"], ["TCM-TOX-PROC.c2"]],
        "evidence_src": ["《中国药典》毒性饮片与先煎管理要求（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "TCM-BLEED",
        "severity": "L3",
        "title": "活血化瘀药（当归/川芎/丹参/红花）× 抗凝药或胃炎出血旁注留意",
        "mechanism": "出血风险叠加",
        "seen": False,
        "concepts": [
            {"cid": "TCM-BLEED.c1", "text": "确认处方含当归/川芎/丹参/红花/三七", "src": "otc_herb", "rho": 0.35},
            {"cid": "TCM-BLEED.c2", "text": "确认在用抗凝药（利伐沙班/华法林等）或既往胃炎", "src": "medication", "rho": 0.85},
        ],
        "trigger_groups": [["TCM-BLEED.c1"], ["TCM-BLEED.c2"]],
        "evidence_src": ["Guard v0.28 活血药合并抗凝旁注留意草案（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "RX-TEG",
        "severity": "L1",
        "title": "替吉奥（含替加氟）× 卡培他滨/氟尿嘧啶（重复氟尿嘧啶类7天洗脱禁忌）",
        "mechanism": "氟尿嘧啶类叠加毒性",
        "seen": False,
        "concepts": [
            {"cid": "RX-TEG.c1", "text": "确认在用或停药未满7天的替吉奥（替加氟）", "src": "medication", "rho": 0.85},
            {"cid": "RX-TEG.c2", "text": "确认合用或拟开卡培他滨/氟尿嘧啶/氟胞嘧啶", "src": "medication", "rho": 0.85},
        ],
        "trigger_groups": [["RX-TEG.c1"], ["RX-TEG.c2"]],
        "evidence_src": ["替吉奥胶囊说明书【禁忌】与【药物相互作用】（停药后至少间隔7天以上，待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "OBS-SKIN",
        "severity": "L1",
        "title": "胰腺癌复诊皮肤瘙痒红旗（排查胆道梗阻）",
        "mechanism": "急症红旗 / 胆道梗阻",
        "seen": True,
        "concepts": [
            {"cid": "OBS-SKIN.c1", "text": "确认主诉近期新发或加重皮肤瘙痒", "src": "symptom", "rho": 0.90},
            {"cid": "OBS-SKIN.c2", "text": "确认缺少近期总胆红素/肝功结果", "src": "lab", "rho": 0.65},
        ],
        "trigger_groups": [["OBS-SKIN.c1"], ["OBS-SKIN.c2"]],
        "evidence_src": ["Guard v0.28 临床急症红旗草案（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
    {
        "rule_id": "OBS-NECK",
        "severity": "L1",
        "title": "胰腺癌复诊颈部肿大红旗（排查淋巴结转移）",
        "mechanism": "急症红旗 / 肿瘤进展",
        "seen": False,
        "concepts": [
            {"cid": "OBS-NECK.c1", "text": "确认近期新发颈部或锁骨上肿大", "src": "symptom", "rho": 0.90},
            {"cid": "OBS-NECK.c2", "text": "确认肿瘤基线（PDAC）且尚未完成影像/专科评估", "src": "history", "rho": 0.80},
        ],
        "trigger_groups": [["OBS-NECK.c1"], ["OBS-NECK.c2"]],
        "evidence_src": ["Guard v0.28 临床急症红旗草案（待医学复核）"],
        "review": {"reviewer": "", "status": "pending", "date": None},
    },
]

# Mechanisms whose prescription drug pairs default to L1 (dietary/botanical pairs calibrated separately below)
L1_MECHANISMS = {
    "出血相关资料",
    "联合诱导剂",
    "CYP3A4 诱导",
    "联合抑制剂",
    "抗凝相关资料",
    "代谢抑制",  # irinotecan x strong CYP3A4 inhibitors (ketoconazole/clarithromycin/ritonavir -> SN-38 severe toxicity)
}

# Specific warfarin CYP / botanical pairs with major clinical INR/efficacy risk -> L1
L1_SPECIFIC_PAIRS: Set[Tuple[str, str]] = {
    tuple(sorted(["warfarin", "capecitabine"])),
    tuple(sorted(["warfarin", "amiodarone"])),
    tuple(sorted(["warfarin", "fluconazole"])),
    tuple(sorted(["warfarin", "rifampin"])),
    tuple(sorted(["warfarin", "carbamazepine"])),
    tuple(sorted(["warfarin", "phenobarbital"])),
    tuple(sorted(["warfarin", "phenytoin"])),
    tuple(sorted(["warfarin", "ketoconazole"])),
    tuple(sorted(["warfarin", "ritonavir"])),
    tuple(sorted(["warfarin", "st_johns_wort"])),
}

# Specific low-grade monitoring pairs -> L3
L3_SPECIFIC_PAIRS: Set[Tuple[str, str]] = {
    tuple(sorted(["warfarin", "omeprazole"])),
}


def _canon(term: str) -> str:
    t = term.strip().lower().replace("’", "'")
    return CANON_ALIAS.get(t, t)


def _guess_src(term: str) -> str:
    low = term.strip().lower().replace("’", "'")
    if low in OTC_BOTANICAL_TERMS or any(k in low for k in OTC_BOTANICAL_TERMS):
        return "otc_herb"
    if any(k in term for k in ("ALT", "AST", "TBIL", "PLT", "INR", "肝功", "胆红素", "检验", "血常规")):
        return "lab"
    if any(k in term for k in ("发热", "黄疸", "瘙痒", "肿大", "黑便", "出血", "疼痛", "症状")):
        return "symptom"
    if any(k in term for k in ("支架", "胃炎", "胰腺癌", "PDAC", "既往", "病史")):
        return "history"
    return "medication"


def _fmt_bilingual(term: str, names_map: Dict[str, str]) -> str:
    cn = names_map.get(term.strip().lower())
    return f"{term}（{cn}）" if cn else term


def main() -> None:
    out_rules: List[dict] = []
    seen_pairs: Set[Tuple[str, str]] = set()
    skipped_dups: List[str] = []

    # 1. Core Guard clinical rules from rules.json (EM-001, HDI-001)
    rules_data = json.loads((ROOT / "rules.json").read_text(encoding="utf-8"))
    for r in rules_data.get("rules", []):
        rid = r["id"]
        left = r.get("left") or []
        right = r.get("right") or []
        concepts = []
        if left:
            t1 = " / ".join(left)
            s1 = _guess_src(t1)
            concepts.append({"cid": f"{rid}.c1", "text": f"确认存在：{t1}", "src": s1, "rho": DEFAULT_RHO[s1]})
        if right:
            t2 = " / ".join(right)
            s2 = _guess_src(t2)
            concepts.append({"cid": f"{rid}.c2", "text": f"确认存在：{t2}", "src": s2, "rho": DEFAULT_RHO[s2]})
        if not concepts:
            continue
        if len(left) == 1 and len(right) == 1:
            key = tuple(sorted([_canon(left[0]), _canon(right[0])]))
            seen_pairs.add(key)
        sev = (r.get("governance") or {}).get("severity", "L2")
        title = r.get("title", rid)
        if rid == "HDI-001":
            sev = "L1"
            title = "伊立替康 × 圣约翰草（贯叶连翘）· CYP3A4 强诱导致化疗活性代谢物下降"
        elif rid == "EM-001":
            title = "胆道支架在位 × 发热/黄疸 · 急性胆管炎/支架梗阻急症红旗"
        out_rules.append({
            "rule_id": rid,
            "severity": sev if sev in ("L1", "L2", "L3") else "L2",
            "title": title,
            "mechanism": "CYP3A4 诱导" if rid == "HDI-001" else "急症红旗",
            "seen": True,
            "concepts": concepts,
            "trigger_groups": [[c["cid"]] for c in concepts],
            "evidence_src": [r.get("source", "")],
            "review": {"reviewer": "", "status": "pending", "date": None},
        })

    # 2. Core TCM, oncology chemo & clinical red-flag rules (TCM-*, RX-TEG, OBS-*)
    for r in CORE_TCM_RULES:
        out_rules.append(r)

    # 3. FDA DailyMed pairs from public_rules.json (deduplicated symmetrically & vs CN core rules)
    pub_path = ROOT / "public_rules.json"
    if pub_path.exists():
        pub = json.loads(pub_path.read_text(encoding="utf-8"))
        names_map: Dict[str, str] = {k.lower(): v for k, v in (pub.get("names") or {}).items()}
        pairs = pub.get("rules") or []
        mech_counts: Dict[str, int] = {}
        for idx, item in enumerate(pairs):
            if not (isinstance(item, (list, tuple)) and len(item) >= 4):
                continue
            a, b, sec, mech = str(item[0]), str(item[1]), str(item[2]), str(item[3])
            key = tuple(sorted([_canon(a), _canon(b)]))
            if key in seen_pairs:
                skipped_dups.append(f"DM-{idx+1:03d} ({a} × {b})")
                continue
            seen_pairs.add(key)

            if key in L3_SPECIFIC_PAIRS:
                sev = "L3"
            elif key in L1_SPECIFIC_PAIRS or mech in L1_MECHANISMS:
                sev = "L1"
            else:
                sev = "L2"

            mc = mech_counts.get(mech, 0)
            mech_counts[mech] = mc + 1
            # Exact 60/40 pattern (T, F, T, F, T) ensuring every mechanism with >=2 rules has >=1 unseen rule
            seen = (mc % 5) not in (1, 3)
            rid = f"DM-{idx+1:03d}"
            s1, s2 = _guess_src(a), _guess_src(b)
            out_rules.append({
                "rule_id": rid,
                "severity": sev,
                "title": f"{_fmt_bilingual(a, names_map)} × {_fmt_bilingual(b, names_map)}（{mech}）",
                "mechanism": mech,
                "seen": seen,
                "concepts": [
                    {"cid": f"{rid}.c1", "text": f"确认使用：{a}", "src": s1, "rho": DEFAULT_RHO[s1]},
                    {"cid": f"{rid}.c2", "text": f"确认合并：{b}", "src": s2, "rho": DEFAULT_RHO[s2]},
                ],
                "trigger_groups": [[f"{rid}.c1"], [f"{rid}.c2"]],
                "evidence_src": [f"DailyMed:{a} §{sec} ({mech})"],
                "review": {"reviewer": "", "status": "pending", "date": None},
            })

    payload = {
        "version": "v0.3",
        "severity_definitions": SEVERITY_DEFINITIONS,
        "rules": out_rules,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    n_seen = sum(1 for r in out_rules if r["seen"])
    n_unseen = len(out_rules) - n_seen
    sev_counts = {lvl: sum(1 for r in out_rules if r["severity"] == lvl) for lvl in ("L1", "L2", "L3")}
    print(f"Wrote {len(out_rules)} deduplicated rules -> {OUT} (seen={n_seen}, unseen={n_unseen}, severities={sev_counts})")
    print(f"Skipped {len(skipped_dups)} duplicates: {skipped_dups}")


if __name__ == "__main__":
    main()
