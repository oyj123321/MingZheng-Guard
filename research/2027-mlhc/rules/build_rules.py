"""Build research/2027-mlhc/rules/rules_concepts.json from repo rules.json + public_rules.json."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().with_name("rules_concepts.json")

DEFAULT_RHO = {
    "medication": 0.85,
    "symptom": 0.90,
    "history": 0.80,
    "lab": 0.65,
    "otc_herb": 0.35,
}


def _guess_src(text: str) -> str:
    if any(k in text for k in ("圣约翰草", "贯叶连翘", "中成药", "何首乌", "黄药子", "散剂", "herb")):
        return "otc_herb"
    if any(k in text for k in ("ALT", "AST", "TBIL", "PLT", "INR", "肝功", "胆红素", "检验", "血常规")):
        return "lab"
    if any(k in text for k in ("发热", "黄疸", "瘙痒", "肿大", "黑便", "出血", "疼痛", "症状")):
        return "symptom"
    if any(k in text for k in ("支架", "胃炎", "胰腺癌", "PDAC", "既往", "病史")):
        return "history"
    return "medication"


def main() -> None:
    rules_data = json.loads((ROOT / "rules.json").read_text(encoding="utf-8"))
    out_rules = []

    # 1. Core curated rules from rules.json (marked seen=True)
    for r in rules_data.get("rules", []):
        rid = r["id"]
        sev = (r.get("governance") or {}).get("severity", "L2")
        left = r.get("left") or []
        right = r.get("right") or []
        concepts = []
        if left:
            t1 = " / ".join(left)
            s1 = _guess_src(t1)
            concepts.append({
                "cid": f"{rid}.c1",
                "text": f"确认存在：{t1}",
                "src": s1,
                "rho": DEFAULT_RHO[s1],
            })
        if right:
            t2 = " / ".join(right)
            s2 = _guess_src(t2)
            concepts.append({
                "cid": f"{rid}.c2",
                "text": f"确认存在：{t2}",
                "src": s2,
                "rho": DEFAULT_RHO[s2],
            })
        if not concepts:
            continue
        out_rules.append({
            "rule_id": rid,
            "severity": sev if sev in ("L1", "L2", "L3") else "L2",
            "title": r.get("title", rid),
            "seen": True,
            "concepts": concepts,
            "trigger_groups": [[c["cid"]] for c in concepts],
            "evidence_src": [r.get("source", "")],
            "review": {"reviewer": "pending", "status": "pending", "date": None},
        })

    # 2. All 71 real FDA DailyMed pairs from public_rules.json (stratified seen/unseen by mechanism)
    L1_MECHANISMS = {
        "出血相关资料",
        "联合诱导剂",
        "CYP3A4 诱导",
        "联合抑制剂",
        "抗凝相关资料",
        "植物产品与抗凝作用",
        "植物产品与出血",
    }
    pub_path = ROOT / "public_rules.json"
    if pub_path.exists():
        pub = json.loads(pub_path.read_text(encoding="utf-8"))
        pairs = pub.get("rules") or []
        mech_counts: dict[str, int] = {}
        for idx, item in enumerate(pairs):
            if not (isinstance(item, (list, tuple)) and len(item) >= 4):
                continue
            a, b, sec, mech = str(item[0]), str(item[1]), str(item[2]), str(item[3])
            sev = "L1" if mech in L1_MECHANISMS else "L2"
            # Stratified split within each mechanism so seen/unseen share distribution
            mc = mech_counts.get(mech, 0)
            mech_counts[mech] = mc + 1
            seen = (mc % 5) < 3  # ~60% seen, ~40% unseen
            rid = f"DM-{idx+1:03d}"
            s1, s2 = _guess_src(a), ("otc_herb" if "植物产品" in mech else _guess_src(b))
            out_rules.append({
                "rule_id": rid,
                "severity": sev,
                "title": f"{a} × {b}（{mech}）",
                "mechanism": mech,
                "seen": seen,
                "concepts": [
                    {"cid": f"{rid}.c1", "text": f"确认使用：{a}", "src": s1, "rho": DEFAULT_RHO[s1]},
                    {"cid": f"{rid}.c2", "text": f"确认合并：{b}", "src": s2, "rho": DEFAULT_RHO[s2]},
                ],
                "trigger_groups": [[f"{rid}.c1"], [f"{rid}.c2"]],
                "evidence_src": [f"DailyMed:{a} §{sec} ({mech})"],
                "review": {"reviewer": "pending", "status": "pending", "date": None},
            })

    OUT.write_text(json.dumps({"version": "v0.1", "rules": out_rules}, ensure_ascii=False, indent=2), encoding="utf-8")
    n_seen = sum(1 for r in out_rules if r["seen"])
    n_unseen = len(out_rules) - n_seen
    print(f"Wrote {len(out_rules)} rules -> {OUT} (seen={n_seen}, unseen={n_unseen})")


if __name__ == "__main__":
    main()
