"""Run baseline budgeted risk-aware acquisition experiments on Zoe's 118-rule draft."""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from env.scorer import score_case, summarize_results
from env.simulator import generate_episodes
from policies.baselines import calibrate_conformal_threshold, run_policy

RULES_PATH = HERE / "rules" / "zoe_v1" / "rules_118_mlhc_draft.json"
CASES_PATH = HERE / "rules" / "zoe_v1" / "mingzheng_guard_21_eval_cases_v1.1.json"
OUT_PATH = HERE / "results" / "zoe_v1_baseline_summary.json"


def main() -> int:
    if not RULES_PATH.exists():
        raise SystemExit("Run rules/zoe_v1/prepare_zoe_eval.py first.")

    doc = json.loads(RULES_PATH.read_text(encoding="utf-8"))
    all_rules = doc["rules"]
    seen_rules = [r for r in all_rules if r["seen"]]
    unseen_rules = [r for r in all_rules if not r["seen"]]

    # Match the same protocol as smoke/E1: calibrate conformal threshold on seen, evaluate on unseen
    cal_eps = generate_episodes(seen_rules, n=250, seed=123, prefix="ZCAL")
    test_eps = generate_episodes(unseen_rules, n=150, seed=2026, prefix="ZTST")
    tau_05 = calibrate_conformal_threshold(seen_rules, cal_eps, alpha=0.05, budget=2.0, lam=1.0)

    policies = ("no_ask", "pi_rule", "max_entropy", "static_severity", "pi_voi", "pi_voi_conformal")
    pol_results = {}
    for pol in policies:
        rows = []
        for i, ep in enumerate(test_eps):
            dec, _ = run_policy(
                pol,
                unseen_rules,
                ep,
                budget=2.0,
                lam=1.0,
                defer_threshold=tau_05 if pol == "pi_voi_conformal" else None,
                seed=42 + i,
            )
            rows.append(score_case(unseen_rules, ep.truth, dec, lam=1.0))
        pol_results[pol] = summarize_results(rows)

    # Summarize Zoe's 21 real-world-style cases (counts & severity profile)
    cases_doc = json.loads(CASES_PATH.read_text(encoding="utf-8"))
    cases = cases_doc["cases"]
    by_id = {r["rule_id"]: r for r in all_rules}
    trig_sevs = Counter()
    for cs in cases:
        for t in cs.get("expected_triggers") or []:
            trig_sevs[t.get("severity", "unknown")] += 1

    summary = {
        "meta": {
            "source_version": doc["version"],
            "total_rules": len(all_rules),
            "seen_rules": len(seen_rules),
            "unseen_rules": len(unseen_rules),
            "l1_seen": sum(1 for r in seen_rules if r["severity"] == "L1"),
            "l1_unseen": sum(1 for r in unseen_rules if r["severity"] == "L1"),
            "cal_n": len(cal_eps),
            "test_n": len(test_eps),
            "budget": 2.0,
            "lam": 1.0,
            "tau_alpha_0.05": tau_05,
            "eval_cases_21": {
                "total": len(cases),
                "positive": cases_doc.get("positive_cases"),
                "negative_control": cases_doc.get("negative_control_cases"),
                "expected_trigger_severities": dict(trig_sevs),
                "case_seen_coverage": doc["counts"]["case_seen_coverage"],
            },
            "caveat": (
                "Provisional draft run: 33 expansion rules use auto-draft 6:4 `seen` flags "
                "pending Zoe sign-off, and 50 rules still contain TODO_VERIFY notes."
            ),
        },
        "policies": pol_results,
    }
    OUT_PATH.parent.mkdir(exist_ok=True)
    OUT_PATH.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
