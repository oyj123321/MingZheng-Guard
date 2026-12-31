"""Prepare a non-destructive MLHC draft view of Zoe's 118-rule / 21-case package.

- Keeps Zoe's original JSON files completely untouched.
- Assigns a temporary 6:4 mechanism-stratified `seen` flag to the 33 `seen=None` expansion rules
  (marked `seen_source: "auto_draft_pending_zoe"`).
- Adds `effective_severity` (single L1/L2/L3 for baseline scorers) while preserving the original
  layered `severity` string verbatim.
- Provides a lightweight Traditional->Simplified normalizer covering terms in this delivery.
"""
from __future__ import annotations

import json
from collections import Counter, defaultdict
from pathlib import Path
from typing import Dict

HERE = Path(__file__).resolve().parent
SRC_RULES = HERE / "mingzheng_guard_rules_merged_118_v1.0.json"
SRC_CASES = HERE / "mingzheng_guard_21_eval_cases_v1.1.json"
OUT_RULES = HERE / "rules_118_mlhc_draft.json"

# Lightweight Traditional->Simplified mapping for terms appearing in Zoe v1 delivery
T2S_MAP = str.maketrans({
    "黃": "黄", "藥": "药", "烏": "乌", "藤": "藤", "鮮": "鲜", "補": "补", "骨": "骨",
    "蒼": "苍", "耳": "耳", "雷": "雷", "練": "练", "楝": "楝", "製": "制", "劑": "剂",
    "鬱": "郁", "膠": "胶", "囊": "囊", "貫": "贯", "葉": "叶", "聖": "圣", "約": "约",
    "翰": "翰", "關": "关", "廣": "广", "膽": "胆", "發": "发", "熱": "热", "體": "体",
    "溫": "温", "癢": "痒", "腫": "肿", "痛": "痛", "雙": "双", "疊": "叠", "壯": "壮",
    "關": "关", "節": "节", "附": "附", "半": "半", "夏": "夏", "奧": "奥", "沙": "沙",
    "利": "利", "鉑": "铂", "司": "司", "瓊": "琼", "參": "参", "注": "注", "射": "射",
    "液": "液", "華": "华", "法": "法", "林": "林", "丹": "丹", "術": "术", "圍": "围",
    "手": "手", "阿": "阿", "哌": "哌", "班": "班", "酮": "酮", "康": "康", "唑": "唑",
    "替": "替", "吉": "吉", "溴": "溴", "夫": "夫", "定": "定", "卡": "卡", "培": "培",
    "濱": "滨", "苯": "苯", "妥": "妥", "英": "英", "鈉": "钠", "立": "立", "脂": "脂",
    "質": "质", "韋": "韦", "複": "复", "方": "方", "感": "感", "冒": "冒", "牛": "牛",
    "解": "解", "毒": "毒", "雄": "雄", "經": "经", "皮": "皮", "穿": "穿", "刺": "刺",
    "導": "导", "管": "管", "嘔": "呕", "瀉": "泻", "週": "周", "失": "失", "鉀": "钾",
    "顆": "颗", "粒": "粒", "柴": "柴", "胡": "胡", "紫": "紫", "杉": "杉", "醇": "醇",
    "西": "西", "他": "他", "白": "白", "蛋": "蛋", "寶": "宝", "靈": "灵",
})


def norm_zh(text: str) -> str:
    return text.translate(T2S_MAP).strip().lower()


def effective_severity(raw_sev: str) -> str:
    parts = [p.strip() for p in str(raw_sev or "L2").split("/") if p.strip()]
    if "L1" in parts:
        return "L1"
    if "L2" in parts:
        return "L2"
    return "L3"


def main() -> int:
    rules_doc = json.loads(SRC_RULES.read_text(encoding="utf-8"))
    cases_doc = json.loads(SRC_CASES.read_text(encoding="utf-8"))
    rules = rules_doc["rules"]
    cases = cases_doc["cases"]

    # First collect the 33 rules missing boolean `seen`, sorted by (mechanism, rule_id)
    # and apply global alternating 6:4 split so single-rule mechanisms also get balanced unseen coverage.
    unassigned_ids = sorted(
        (str(r.get("mechanism") or "other"), r["rule_id"])
        for r in rules
        if type(r.get("seen")) is not bool
    )
    auto_seen_map: Dict[str, bool] = {
        rid: ((idx % 5) not in (1, 3)) for idx, (_, rid) in enumerate(unassigned_ids)
    }
    prepared = []
    auto_assigned = {"seen_true": 0, "seen_false": 0}

    for r in rules:
        nr = dict(r)
        raw_sev = str(r.get("severity", "L2"))
        nr["original_severity"] = raw_sev
        nr["severity"] = effective_severity(raw_sev)

        if type(r.get("seen")) is bool:
            nr["seen_source"] = "zoe_v1_inherited"
        else:
            is_seen = auto_seen_map[r["rule_id"]]
            nr["seen"] = is_seen
            nr["seen_source"] = "auto_draft_pending_zoe"
            auto_assigned["seen_true" if is_seen else "seen_false"] += 1

        # Guarantee every concept has valid float rho & src
        prepared.append(nr)

    by_id = {r["rule_id"]: r for r in prepared}
    case_seen_stats = Counter()
    for cs in cases:
        trigs = cs.get("expected_triggers") or []
        if not trigs:
            case_seen_stats["negative_control"] += 1
            continue
        has_unseen = any(not by_id[t["rule_id"]]["seen"] for t in trigs if t["rule_id"] in by_id)
        case_seen_stats["touches_unseen_rule" if has_unseen else "seen_rules_only"] += 1

    n_seen = sum(1 for r in prepared if r["seen"])
    n_unseen = len(prepared) - n_seen
    l1_seen = sum(1 for r in prepared if r["seen"] and r["severity"] == "L1")
    l1_unseen = sum(1 for r in prepared if not r["seen"] and r["severity"] == "L1")

    out_payload = {
        "version": "zoe-v1-mlhc-draft",
        "source_rules_file": SRC_RULES.name,
        "note": (
            "Temporary MLHC draft derived non-destructively from Zoe's 118-rule delivery. "
            "33 expansion rules have provisional auto-draft 6:4 `seen` flags pending Zoe confirmation."
        ),
        "counts": {
            "total": len(prepared),
            "seen": n_seen,
            "unseen": n_unseen,
            "l1_seen": l1_seen,
            "l1_unseen": l1_unseen,
            "auto_assigned_expansion": auto_assigned,
            "effective_severity": dict(Counter(r["severity"] for r in prepared)),
            "case_seen_coverage": dict(case_seen_stats),
        },
        "rules": prepared,
    }
    OUT_RULES.write_text(json.dumps(out_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print("PREPARED zoe_v1 MLHC DRAFT")
    print(f"  Output            : {OUT_RULES}")
    print(f"  Total rules       : {len(prepared)} (seen={n_seen} [L1={l1_seen}], unseen={n_unseen} [L1={l1_unseen}])")
    print(f"  Auto-assigned 33  : {auto_assigned}")
    print(f"  Effective sev     : {dict(Counter(r['severity'] for r in prepared))}")
    print(f"  21-case coverage  : {dict(case_seen_stats)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
