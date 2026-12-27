"""Apples-to-apples PK: feed the EXACT SAME real-LLM premise beliefs from dirty
Chinese notes into (1) naive direct alert, (2) fixed rule order, (3) our EVOI
4-action selector, and (4) our EVOI + leave-one-out split conformal risk gate.

Supports concurrent API extraction (`--workers`) and 1 retry per case so n=60-100
finishes cleanly in a few minutes.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
import random
import sys
import time
import urllib.request
from pathlib import Path
from typing import Dict, List

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from env.scorer import Decision, score_case, summarize_results
from env.simulator import Episode, generate_episodes, render_dirty_note
from eval_e4_v2 import exec_v2, run_v2
from policies.baselines import _finalize_decision, _rule_prob


def _chat(api_base: str, api_key: str, model: str, prompt: str, timeout: int = 60) -> str:
    url = api_base.rstrip("/") + "/chat/completions"
    body = json.dumps({
        "model": model,
        "temperature": 0,
        "messages": [{"role": "user", "content": prompt}],
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "mingzheng-guard-pk/0.2",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))["choices"][0]["message"]["content"]


def _extract_beliefs(api_base: str, api_key: str, model: str, rules: List[dict], ep: Episode, seed: int) -> Dict[str, float]:
    note = render_dirty_note(rules, ep, seed=seed)
    c_lines = [f"- {c['cid']}: {c['text']}" for r in rules for c in r.get("concepts", [])]
    prompt = (
        "Read the incomplete Chinese clinic note below. For EVERY concept cid listed, "
        "estimate the probability P(present=1 | note) in [0.0, 1.0]. "
        "If a concept is NOT clearly confirmed or denied, express genuine uncertainty (e.g., 0.15-0.75).\n"
        "Output ONLY a flat JSON object mapping each cid to a float.\n\n"
        f"{note}\n\nConcepts:\n" + "\n".join(c_lines)
    )
    last_exc = None
    for attempt in range(2):
        try:
            raw = _chat(api_base, api_key, model, prompt)
            txt = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
            start, end = txt.find("{"), txt.rfind("}")
            if start >= 0 and end > start:
                txt = txt[start : end + 1]
            obj = json.loads(txt)
            out: Dict[str, float] = {}
            for r in rules:
                for c in r.get("concepts", []):
                    cid = c["cid"]
                    try:
                        v = float(obj.get(cid, 0.25))
                    except (TypeError, ValueError):
                        v = 0.25
                    out[cid] = min(0.99, max(0.01, v))
            return out
        except Exception as exc:
            last_exc = exc
            time.sleep(1.5 * (attempt + 1))
    raise last_exc


def _run_rule_order_v2(rules: List[dict], ep: Episode, budget: float = 2.0, seed: int = 42) -> Decision:
    rng = random.Random(seed)
    belief = dict(ep.belief)
    resolved = set()
    actions: List[dict] = []
    spent = 0.0
    cmap = {c["cid"]: (r, c) for r in rules for c in r.get("concepts", [])}
    while spent + 1.0 <= budget + 1e-9:
        cands = [
            (cid, r, c)
            for cid, (r, c) in cmap.items()
            if cid not in resolved and 0.02 < belief.get(cid, 0.0) < 0.98
        ]
        if not cands:
            break
        cands.sort(key=lambda x: (0 if x[1]["severity"] == "L1" else 1, x[0]))
        cid, r, c = cands[0]
        obs, cost = exec_v2(ep, "ask_patient", cid, c, rng)
        spent += cost
        if obs is not None:
            resolved.add(cid)
            belief[cid] = 0.99 if obs == 1 else 0.01
        actions.append({"action": "ask_patient", "target": cid, "cost": cost, "answer": "unknown" if obs is None else str(obs)})
    return _finalize_decision(rules, belief, actions, spent, defer_threshold=None, overconfidence_temp=1.0)


def _residual_l1_unalerted(rules: List[dict], belief: Dict[str, float], alerted: set) -> float:
    p_none = 1.0
    for r in rules:
        if r.get("severity") == "L1" and r["rule_id"] not in alerted:
            p_none *= (1.0 - _rule_prob(r, belief))
    return 1.0 - p_none


def _eval_conformal_loo(rules: List[dict], llm_eps: List[Episode], voi_decs: List[Decision], voi_rows: List[dict], voi_u: List[float], alpha: float) -> dict:
    conf_rows = []
    taus = []
    n = len(llm_eps)
    for idx in range(n):
        cal_scores = [(voi_u[j], voi_rows[j]["l1_miss"]) for j in range(n) if j != idx]
        best_tau = 0.0
        nc = len(cal_scores)
        for k in range(0, 101):
            tau = k / 100.0
            miss_cnt = sum(1 for u, m in cal_scores if m == 1 and u <= tau)
            if (miss_cnt + 1) / (nc + 1) <= alpha:
                best_tau = tau
        taus.append(best_tau)
        d_orig = voi_decs[idx]
        deferred = bool(voi_u[idx] > best_tau)
        d_conf = Decision(alerted=d_orig.alerted, deferred=deferred, actions=d_orig.actions, total_cost=d_orig.total_cost)
        conf_rows.append(score_case(rules, llm_eps[idx].truth, d_conf, lam=1.0))
    res = summarize_results(conf_rows)
    res["alpha"] = alpha
    res["avg_tau_hat"] = round(sum(taus) / max(1, len(taus)), 4)
    res["within_alpha"] = bool(res["l1_miss_rate"] <= alpha)
    return res


def main() -> None:
    parser = argparse.ArgumentParser(description="Apples-to-apples LLM belief PK")
    parser.add_argument("--api-base", required=True)
    parser.add_argument("--api-key", default="")
    parser.add_argument("--model", required=True)
    parser.add_argument("--n-cases", type=int, default=60)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--alphas", default="0.05,0.10,0.15")
    parser.add_argument("--tag", default="")
    args = parser.parse_args()

    api_key = args.api_key or os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        raise SystemExit("Provide --api-key or set OPENAI_API_KEY.")

    alphas = [float(x.strip()) for x in args.alphas.split(",") if x.strip()]
    all_rules = json.loads((HERE / "rules" / "rules_concepts.json").read_text(encoding="utf-8"))["rules"]
    unseen_rules = [r for r in all_rules if not r.get("seen", True)]
    base_eps = generate_episodes(unseen_rules, n=args.n_cases, seed=2026, prefix="PK")

    results_by_idx: Dict[int, Episode] = {}
    errors = 0
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futs = {
            pool.submit(_extract_beliefs, args.api_base, api_key, args.model, unseen_rules, ep, 42 + i): (i, ep)
            for i, ep in enumerate(base_eps)
        }
        for fut in as_completed(futs):
            i, ep = futs[fut]
            try:
                beliefs = fut.result()
                results_by_idx[i] = Episode(case_id=ep.case_id, family=ep.family, truth=ep.truth, belief=beliefs, known=ep.known)
            except Exception as exc:
                if errors == 0:
                    print(f"[pk first error] {type(exc).__name__}: {str(exc)[:240]}", file=sys.stderr)
                errors += 1

    llm_eps = [results_by_idx[i] for i in sorted(results_by_idx)]
    if not llm_eps:
        raise SystemExit("No beliefs extracted.")

    no_ask_rows, rule_rows, voi_rows, voi_decs, voi_u = [], [], [], [], []
    for i, ep in enumerate(llm_eps):
        d0 = _finalize_decision(unseen_rules, ep.belief, [], 0.0, defer_threshold=None, overconfidence_temp=1.0)
        no_ask_rows.append(score_case(unseen_rules, ep.truth, d0, lam=1.0))

        d1 = _run_rule_order_v2(unseen_rules, ep, budget=2.0, seed=42 + i)
        rule_rows.append(score_case(unseen_rules, ep.truth, d1, lam=1.0))

        d2 = run_v2("full_voi", unseen_rules, ep, budget=2.0, seed=42 + i)
        voi_rows.append(score_case(unseen_rules, ep.truth, d2, lam=1.0))
        voi_decs.append(d2)
        voi_u.append(_residual_l1_unalerted(unseen_rules, ep.belief, d2.alerted))

    strategies = {
        "1_llm_direct_no_ask": summarize_results(no_ask_rows),
        "2_llm_plus_pi_rule": summarize_results(rule_rows),
        "3_llm_plus_voi_4act": summarize_results(voi_rows),
    }
    conformal_sweep = {}
    for alpha in alphas:
        conformal_sweep[f"alpha={alpha}"] = _eval_conformal_loo(unseen_rules, llm_eps, voi_decs, voi_rows, voi_u, alpha)

    brier_vals = [(p - ep.truth[cid]) ** 2 for ep in llm_eps for cid, p in ep.belief.items()]
    brier = round(sum(brier_vals) / max(1, len(brier_vals)), 4)

    out = {
        "model": args.model,
        "n_requested": args.n_cases,
        "n_extracted": len(llm_eps),
        "errors": errors,
        "llm_belief_brier": brier,
        "strategies_on_same_llm_beliefs": strategies,
        "conformal_loo_sweep": conformal_sweep,
    }
    suffix = f"_{args.tag}" if args.tag else f"_n{args.n_cases}"
    out_path = HERE / "results" / f"pk_same_llm_{args.model.replace('/', '_')}{suffix}.json"
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
