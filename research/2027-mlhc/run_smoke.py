"""End-to-end zero-GPU smoke experiment for research/2027-mlhc."""
from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from env.scorer import score_case, summarize_results
from env.simulator import generate_episodes
from policies.baselines import calibrate_conformal_threshold, run_policy


def main() -> None:
    rules_path = HERE / "rules" / "rules_concepts.json"
    if not rules_path.exists():
        raise SystemExit("Run rules/build_rules.py first.")
    all_rules = json.loads(rules_path.read_text(encoding="utf-8"))["rules"]
    seen_rules = [r for r in all_rules if r.get("seen", True)]
    unseen_rules = [r for r in all_rules if not r.get("seen", True)]
    eval_rules = unseen_rules if len(unseen_rules) >= 5 else seen_rules

    cal_eps = generate_episodes(seen_rules, n=200, seed=123, prefix="CAL")
    test_eps = generate_episodes(eval_rules, n=100, seed=2026, prefix="TST")

    tau_05 = calibrate_conformal_threshold(seen_rules, cal_eps, alpha=0.05, budget=2.0, lam=1.0)
    summary = {"meta": {"seen_rules": len(seen_rules), "unseen_rules": len(unseen_rules), "eval_rules": len(eval_rules), "tau_alpha_0.05": tau_05}, "policies": {}}

    for pol in ("no_ask", "pi_rule", "pi_voi", "pi_voi_conformal"):
        rows = []
        for i, ep in enumerate(test_eps):
            dec, _ = run_policy(
                pol, eval_rules, ep,
                budget=2.0, lam=1.0,
                defer_threshold=tau_05 if pol == "pi_voi_conformal" else None,
                seed=42 + i,
            )
            rows.append(score_case(eval_rules, ep.truth, dec, lam=1.0))
        summary["policies"][pol] = summarize_results(rows)

    out_dir = HERE / "results"
    out_dir.mkdir(exist_ok=True)
    out_path = out_dir / "smoke_summary.json"
    out_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
