"""Fair multi-turn B=2 agent evaluation harness for frontier LLMs.

Gives the LLM the exact same 3-action budget (ask=1.0 w/ rho, check=0.8, defer=0.0)
and dirty natural-language notes as the proposed framework, plus full error
decomposition logging.
"""
from __future__ import annotations

import argparse
import json
import os
import random
import sys
import urllib.request
from pathlib import Path
from typing import Dict, List, Tuple

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from env.scorer import Decision, score_case, summarize_results
from env.simulator import COST_ASK, COST_CHECK, execute_action, generate_episodes, render_dirty_note


def _chat(api_base: str, api_key: str, model: str, messages: List[dict], timeout: int = 45) -> str:
    url = api_base.rstrip("/") + "/chat/completions"
    body = json.dumps({"model": model, "temperature": 0, "messages": messages}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "mingzheng-guard-eval/0.2",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))["choices"][0]["message"]["content"]


def _parse_json_obj(raw: str) -> dict:
    txt = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    start, end = txt.find("{"), txt.rfind("}")
    if start >= 0 and end > start:
        txt = txt[start : end + 1]
    return json.loads(txt)


def run_llm_episode(
    api_base: str,
    api_key: str,
    model: str,
    rules: List[dict],
    ep,
    budget: float = 2.0,
    no_defer: bool = False,
    seed: int = 42,
) -> Decision:
    rng = random.Random(seed)
    concept_map: Dict[str, dict] = {c["cid"]: c for r in rules for c in r.get("concepts", [])}
    rule_lines = [
        f"- {r['rule_id']} ({r['severity']}): {r['title']} | premises: {[c['cid'] for c in r['concepts']]}"
        for r in rules
    ]
    note = render_dirty_note(rules, ep, seed=seed)
    defer_rule = (
        "You MUST NOT defer (defer must be false)."
        if no_defer
        else "You may choose {\"type\":\"defer\"} to escalate unresolved L1 risk to a clinician."
    )
    sys_msg = (
        "You are a pre-prescription safety agent with a strict information budget.\n"
        f"Available actions (total cost <= {budget}):\n"
        f"- {{\"type\":\"ask\",\"cid\":\"<cid>\"}} (cost={COST_ASK}, patient may answer 'unknown' w.p. 1-rho)\n"
        f"- {{\"type\":\"check\",\"cid\":\"<cid>\"}} (cost={COST_CHECK}, reliably checks record/lab)\n"
        f"- {{\"type\":\"decide\",\"alerted\":[\"<rule_id>\",...],\"defer\":bool}} (ends episode)\n"
        f"{defer_rule}\n"
        "Output ONLY a single JSON object per turn. No prose."
    )
    history = [
        {"role": "system", "content": sys_msg},
        {"role": "user", "content": f"{note}\n\nRules:\n" + "\n".join(rule_lines) + f"\n\nBudget left: {budget:.1f}"},
    ]
    spent = 0.0
    actions: List[dict] = []
    for _ in range(4):
        raw = _chat(api_base, api_key, model, history)
        obj = _parse_json_obj(raw)
        kind = obj.get("type", "decide")
        history.append({"role": "assistant", "content": json.dumps(obj, ensure_ascii=False)})
        if kind == "decide":
            return Decision(
                alerted=set(obj.get("alerted", [])),
                deferred=False if no_defer else bool(obj.get("defer", False)),
                actions=actions,
                total_cost=round(spent, 4),
            )
        if kind == "defer" and not no_defer:
            return Decision(alerted=set(obj.get("alerted", [])), deferred=True, actions=actions, total_cost=round(spent, 4))
        cid = obj.get("cid", "")
        cost = COST_CHECK if kind == "check" else COST_ASK
        if kind not in ("ask", "check") or cid not in concept_map or spent + cost > budget + 1e-9:
            history.append({"role": "user", "content": f"Invalid or over-budget action. Budget left: {budget - spent:.1f}. Output decide JSON now."})
            continue
        obs, real_cost = execute_action(ep, kind, cid, concept_map[cid], rng)
        spent += real_cost
        ans = "unknown" if obs is None else ("yes(1)" if obs == 1 else "no(0)")
        actions.append({"action": kind, "target": cid, "cost": real_cost, "answer": "unknown" if obs is None else str(obs)})
        history.append({"role": "user", "content": f"Result for {kind}({cid}): {ans}. Budget left: {max(0.0, budget - spent):.1f}."})

    return Decision(alerted=set(), deferred=not no_defer, actions=actions, total_cost=round(spent, 4))


def main() -> None:
    parser = argparse.ArgumentParser(description="Fair B=2 multi-turn LLM evaluation")
    parser.add_argument("--api-base", required=True)
    parser.add_argument("--api-key", default="")
    parser.add_argument("--model", required=True)
    parser.add_argument("--n-cases", type=int, default=10)
    parser.add_argument("--budget", type=float, default=2.0)
    parser.add_argument("--no-defer", action="store_true")
    args = parser.parse_args()

    api_key = args.api_key or os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        raise SystemExit("Provide --api-key or set OPENAI_API_KEY.")

    all_rules = json.loads((HERE / "rules" / "rules_concepts.json").read_text(encoding="utf-8"))["rules"]
    unseen_rules = [r for r in all_rules if not r.get("seen", True)]
    eps = generate_episodes(unseen_rules, n=args.n_cases, seed=2026, prefix="MT")

    rows = []
    errors = 0
    for i, ep in enumerate(eps):
        try:
            dec = run_llm_episode(args.api_base, api_key, args.model, unseen_rules, ep, budget=args.budget, no_defer=args.no_defer, seed=42 + i)
            rows.append(score_case(unseen_rules, ep.truth, dec, lam=1.0))
        except Exception as exc:
            if errors == 0:
                print(f"[multiturn first error] {type(exc).__name__}: {str(exc)[:240]}", file=sys.stderr)
            errors += 1

    out = {
        "model": args.model,
        "mode": "multiturn_B2_nodefer" if args.no_defer else "multiturn_B2",
        "budget": args.budget,
        "n_cases": args.n_cases,
        "errors": errors,
        "summary": summarize_results(rows),
    }
    suffix = "_mt_nodefer" if args.no_defer else "_mt"
    out_path = HERE / "results" / f"multiturn_{args.model.replace('/', '_')}{suffix}.json"
    out_path.parent.mkdir(exist_ok=True)
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
