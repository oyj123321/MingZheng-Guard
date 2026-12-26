"""E1 Accuracy-Safety Paradox sweep + E3 Conformal Risk Control curve.

Runs zero-GPU deterministic simulation out of the box and saves reproducible JSON
under results/e1_e3_summary.json. Designed to be swapped with real LLM belief
outputs later without changing scorer or conformal code.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from env.scorer import score_case, summarize_results
from env.simulator import generate_episodes
from policies.baselines import calibrate_conformal_threshold, run_policy

TEMPS = [1.0, 1.5, 2.5, 4.0]
ALPHAS = [0.01, 0.02, 0.05, 0.10]
SEEDS = [42, 123, 2026, 7, 999]


def main() -> None:
    all_rules = json.loads((HERE / "rules" / "rules_concepts.json").read_text(encoding="utf-8"))["rules"]
    seen_rules = [r for r in all_rules if r.get("seen", True)]
    unseen_rules = [r for r in all_rules if not r.get("seen", True)]

    n_l1_seen = sum(1 for r in seen_rules if r["severity"] == "L1")
    n_l1_unseen = sum(1 for r in unseen_rules if r["severity"] == "L1")

    # E1: Accuracy-Safety Paradox temperature sweep (5 seeds x 100 episodes on unseen rules)
    e1 = {}
    for temp in TEMPS:
        all_rows = []
        for s in SEEDS:
            eps = generate_episodes(unseen_rules, n=100, seed=s, prefix="E1")
            for i, ep in enumerate(eps):
                dec, _ = run_policy("pi_voi", unseen_rules, ep, budget=2.0, lam=1.0, overconfidence_temp=temp, seed=s + i)
                all_rows.append(score_case(unseen_rules, ep.truth, dec, lam=1.0))
        e1[f"T={temp}"] = summarize_results(all_rows)

    # E3: Split conformal risk control across alpha values (calibrated on seen, evaluated on unseen)
    cal_eps = generate_episodes(seen_rules, n=200, seed=123, prefix="CAL")
    test_eps = generate_episodes(unseen_rules, n=200, seed=2026, prefix="E3")
    e3 = {}
    for alpha in ALPHAS:
        tau = calibrate_conformal_threshold(seen_rules, cal_eps, alpha=alpha, budget=2.0, lam=1.0)
        rows = []
        for i, ep in enumerate(test_eps):
            dec, _ = run_policy("pi_voi_conformal", unseen_rules, ep, budget=2.0, lam=1.0, defer_threshold=tau, seed=42 + i)
            rows.append(score_case(unseen_rules, ep.truth, dec, lam=1.0))
        res = summarize_results(rows)
        res["tau_hat"] = tau
        res["within_alpha"] = bool(res["l1_miss_rate"] <= alpha)
        e3[f"alpha={alpha}"] = res

    out = {
        "meta": {
            "total_rules": len(all_rules),
            "seen_rules": len(seen_rules),
            "seen_l1": n_l1_seen,
            "unseen_rules": len(unseen_rules),
            "unseen_l1": n_l1_unseen,
            "seeds": SEEDS,
        },
        "e1_paradox_sweep": e1,
        "e3_conformal_curve": e3,
    }
    out_path = HERE / "results" / "e1_e3_summary.json"
    out_path.parent.mkdir(exist_ok=True)
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
