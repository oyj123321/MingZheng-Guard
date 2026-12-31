"""Read-only integrity & readiness audit for Zoe's 118-rule / 21-case delivery package (zoe_v1)."""
from __future__ import annotations

import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
RULES_FILE = HERE / "mingzheng_guard_rules_merged_118_v1.0.json"
CASES_FILE = HERE / "mingzheng_guard_21_eval_cases_v1.1.json"
CASES_MD = HERE / "mingzheng_guard_21_eval_cases_v1.1.md"
REPORT_FILE = HERE / "readiness_report.json"

EXPECTED_SHA = {
    RULES_FILE.name: "bf1c435bd29b8175b1a30b3d9d33ee555f2ece09fff8a33ce143289d477b0fb6",
    CASES_FILE.name: "f10fb30adfb0bb01c2615d9731bbb23d57eadffc80b520f6b0c1a8ff01341521",
    CASES_MD.name: "8890154f0925c29fec2fa629ba3c04e1b7cabeb7d195661ea7e8b51555105092",
}


def sha256_of(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    sha_checks = {}
    for fname, expected in EXPECTED_SHA.items():
        actual = sha256_of(HERE / fname)
        ok = actual == expected
        sha_checks[fname] = {"ok": ok, "sha256": actual}
        if not ok:
            print(f"ERROR: SHA-256 mismatch for {fname}: got {actual}, expected {expected}")
            return 1

    rules_doc = json.loads(RULES_FILE.read_text(encoding="utf-8"))
    cases_doc = json.loads(CASES_FILE.read_text(encoding="utf-8"))
    rules = rules_doc["rules"]
    cases = cases_doc["cases"]
    by_id = {r["rule_id"]: r for r in rules}

    # 1. Rule checks
    dup_ids = [rid for rid, c in Counter(r["rule_id"] for r in rules).items() if c > 1]
    canon_meta = defaultdict(set)
    missing_canon = []
    for r in rules:
        for c in r.get("concepts") or []:
            cid = c.get("cid")
            canon = c.get("canonical_id")
            if not canon:
                missing_canon.append((r["rule_id"], cid))
            else:
                canon_meta[canon].add((c.get("src"), c.get("rho")))
    canon_conflicts = {k: sorted(v) for k, v in canon_meta.items() if len(v) > 1}
    seen_null = [r["rule_id"] for r in rules if type(r.get("seen")) is not bool]
    composite_sev = [
        {"rule_id": r["rule_id"], "severity": r.get("severity")}
        for r in rules
        if r.get("severity") not in ("L1", "L2", "L3")
    ]
    todo_rules = [r["rule_id"] for r in rules if "TODO_VERIFY" in json.dumps(r, ensure_ascii=False)]

    # 2. Case checks
    broken_refs = []
    sev_mismatches = []
    note_flags = []
    covered_rules = set()
    for cs in cases:
        cid = cs["case_id"]
        ui = cs.get("ui_form") or {}
        if len(ui) < 4:
            note_flags.append(f"{cid}: ui_form has only {len(ui)} sections")
        for trig in cs.get("expected_triggers") or []:
            rid = trig.get("rule_id")
            exp_sev = trig.get("severity")
            note = trig.get("note", "")
            if rid not in by_id:
                broken_refs.append({"case_id": cid, "rule_id": rid})
                continue
            covered_rules.add(rid)
            rule_sev = str(by_id[rid].get("severity", ""))
            allowed = set(rule_sev.split("/"))
            if exp_sev and exp_sev not in allowed:
                sev_mismatches.append({
                    "case_id": cid,
                    "rule_id": rid,
                    "case_expected": exp_sev,
                    "rule_declared": rule_sev,
                    "note": note,
                })
            if note and ("升L1" in note or "L2→L1" in note or "L3→L1" in note) and exp_sev != "L1":
                note_flags.append(f"{cid}/{rid}: expected={exp_sev} but note says '{note}'")

    report = {
        "sha256_verified": sha_checks,
        "rules": {
            "total": len(rules),
            "duplicate_rule_ids": dup_ids,
            "missing_canonical_id": missing_canon,
            "canonical_src_rho_conflicts": canon_conflicts,
            "seen_counts": {str(k): v for k, v in Counter(r.get("seen") for r in rules).items()},
            "severity_counts": dict(Counter(r.get("severity") for r in rules)),
            "review_status_counts": dict(Counter((r.get("review") or {}).get("status") for r in rules)),
            "seen_missing_count": len(seen_null),
            "seen_missing_rule_ids": seen_null,
            "composite_severity_rules": composite_sev,
            "todo_verify_count": len(todo_rules),
        },
        "cases": {
            "total": len(cases),
            "positive": cases_doc.get("positive_cases"),
            "negative_control": cases_doc.get("negative_control_cases"),
            "broken_rule_refs": broken_refs,
            "unique_rules_triggered": len(covered_rules),
            "severity_mismatches": sev_mismatches,
            "note_flags": note_flags,
        },
    }
    REPORT_FILE.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print("ZOE V1 READINESS AUDIT OK")
    print(f"  SHA-256 checks          : {len(sha_checks)}/{len(sha_checks)} MATCH")
    print(f"  Rules                   : {len(rules)} total (dups={len(dup_ids)}, canon_conflicts={len(canon_conflicts)})")
    print(f"  Missing seen (bool)     : {len(seen_null)} rules")
    print(f"  Composite severities    : {len(composite_sev)} rules -> {[x['rule_id'] for x in composite_sev]}")
    print(f"  Rules w/ TODO_VERIFY    : {len(todo_rules)}/{len(rules)}")
    print(f"  Eval cases              : {len(cases)} total ({cases_doc.get('positive_cases')} pos / {cases_doc.get('negative_control_cases')} neg)")
    print(f"  Broken rule_id refs     : {len(broken_refs)}")
    print(f"  Severity mismatches     : {len(sev_mismatches)} -> {sev_mismatches}")
    print(f"  Note flags              : {note_flags}")
    print(f"  Report saved            : {REPORT_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
