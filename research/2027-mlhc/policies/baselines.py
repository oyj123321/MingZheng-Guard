"""Baseline & proposed policies for budgeted risk-aware information acquisition."""
from __future__ import annotations

import math
import random
from typing import Dict, List, Optional, Tuple

from env.scorer import Decision, LOSS_FP, LOSS_L1_MISS, LOSS_L2_MISS
from env.simulator import COST_ASK, COST_CHECK, Episode, execute_action


def _rule_prob(rule: dict, belief: Dict[str, float]) -> float:
    groups = rule.get("trigger_groups")
    if not groups:
        p = 1.0
        for c in rule.get("concepts", []):
            p *= belief.get(c["cid"], 0.0)
        return p
    p = 1.0
    for grp in groups:
        p_none = 1.0
        for cid in grp:
            p_none *= (1.0 - belief.get(cid, 0.0))
        p *= (1.0 - p_none)
    return p


def _rule_severity_weight(rule: dict) -> float:
    return LOSS_L1_MISS if rule.get("severity") == "L1" else LOSS_L2_MISS


def _residual_risk(rules: List[dict], belief: Dict[str, float]) -> float:
    return sum(_rule_severity_weight(r) * _rule_prob(r, belief) for r in rules)


def _residual_l1_risk(rules: List[dict], belief: Dict[str, float]) -> float:
    """Estimate probability that at least one un-alerted L1 rule fires."""
    p_none = 1.0
    for r in rules:
        if r.get("severity") != "L1":
            continue
        pr = _rule_prob(r, belief)
        if pr < 0.8:  # uncertain / not yet alerted
            p_none *= (1.0 - pr)
    return 1.0 - p_none


def _finalize_decision(
    rules: List[dict],
    belief: Dict[str, float],
    actions: List[dict],
    cost: float,
    defer_threshold: Optional[float] = None,
    overconfidence_temp: float = 1.0,
) -> Decision:
    """Convert final beliefs into alerts or deferral (with optional conformal threshold)."""
    alerted = set()
    for r in rules:
        pr = _rule_prob(r, belief)
        # Apply optional temperature distortion to demonstrate Accuracy-Safety Paradox
        if overconfidence_temp != 1.0:
            p_clamped = min(1 - 1e-6, max(1e-6, pr))
            logit = math.log(p_clamped / (1.0 - p_clamped)) * overconfidence_temp
            pr = 1.0 / (1.0 + math.exp(-logit))
        if r.get("severity") == "L1":
            thresh = LOSS_FP / LOSS_L1_MISS  # Bayes-optimal ~0.08
        else:
            thresh = LOSS_FP / LOSS_L2_MISS  # ~0.40
        if pr >= thresh:
            alerted.add(r["rule_id"])

    deferred = False
    if defer_threshold is not None:
        # Compute residual L1 risk among rules NOT alerted
        p_none = 1.0
        for r in rules:
            if r.get("severity") == "L1" and r["rule_id"] not in alerted:
                p_none *= (1.0 - _rule_prob(r, belief))
        u_l1 = 1.0 - p_none
        if u_l1 > defer_threshold:
            deferred = True

    return Decision(alerted=alerted, deferred=deferred, actions=actions, total_cost=cost)


def run_policy(
    policy: str,
    rules: List[dict],
    ep: Episode,
    budget: float = 2.0,
    lam: float = 1.0,
    defer_threshold: Optional[float] = None,
    overconfidence_temp: float = 1.0,
    seed: int = 42,
) -> Tuple[Decision, float]:
    """Run one policy on one episode and return (Decision, final_residual_L1_risk)."""
    rng = random.Random(seed)
    belief = dict(ep.belief)
    asked = set()
    actions: List[dict] = []
    spent = 0.0

    concept_map: Dict[str, Tuple[dict, dict]] = {}
    for r in rules:
        for c in r.get("concepts", []):
            concept_map[c["cid"]] = (r, c)

    if policy != "no_ask":
        while spent < budget:
            candidates = [
                (cid, r, c)
                for cid, (r, c) in concept_map.items()
                if cid not in asked and 0.02 < belief.get(cid, 0.0) < 0.98
            ]
            if not candidates:
                break

            chosen = None
            if policy == "pi_rule":
                # Fixed rule order: L1 first, then L2
                candidates.sort(key=lambda x: (0 if x[1]["severity"] == "L1" else 1, x[0]))
                cid, r, c = candidates[0]
                if spent + COST_ASK > budget:
                    break
                chosen = ("ask", cid, c, 0.0)
            elif policy in ("pi_voi", "pi_voi_conformal"):
                base_risk = _residual_risk(rules, belief)
                best_score = 0.0
                for cid, r, c in candidates:
                    p_c = belief[cid]
                    # Expected uncertainty reduction on the rule's loss if resolved
                    for act, cost, reliability in (("ask", COST_ASK, float(c.get("rho", 0.7))), ("check", COST_CHECK, 1.0)):
                        if spent + cost > budget:
                            continue
                        b1 = dict(belief); b1[cid] = 0.99
                        b0 = dict(belief); b0[cid] = 0.01
                        # Approximate EVOI as risk reduction proportional to resolved belief uncertainty
                        delta_r = base_risk - (p_c * _residual_risk(rules, b1) + (1 - p_c) * _residual_risk(rules, b0))
                        # Even better: value of resolving a single uncertain premise in an active risk rule
                        rule_p = _rule_prob(r, belief)
                        info_gain = _rule_severity_weight(r) * max(delta_r / max(base_risk, 1.0), 4.0 * p_c * (1 - p_c) * max(rule_p, 0.15))
                        evoi = reliability * info_gain - lam * cost
                        if evoi > best_score:
                            best_score = evoi
                            chosen = (act, cid, c, round(evoi, 4))
                if chosen is None:
                    break
            else:
                raise ValueError(f"Unknown policy: {policy}")

            act, cid, cmeta, evoi_val = chosen
            obs, cost = execute_action(ep, act, cid, cmeta, rng)
            asked.add(cid)
            spent += cost
            before = belief[cid]
            if obs is not None:
                belief[cid] = 0.99 if obs == 1 else 0.01
            actions.append({
                "action": act,
                "target": cid,
                "cost": cost,
                "answer": "unknown" if obs is None else str(obs),
                "belief_before": before,
                "belief_after": belief[cid],
                "evoi": evoi_val,
            })

    decision = _finalize_decision(
        rules, belief, actions, spent,
        defer_threshold=defer_threshold if policy == "pi_voi_conformal" else None,
        overconfidence_temp=overconfidence_temp,
    )
    res_l1 = _residual_l1_risk(rules, belief)
    return decision, res_l1


def calibrate_conformal_threshold(
    rules: List[dict],
    cal_episodes: List[Episode],
    alpha: float = 0.05,
    budget: float = 2.0,
    lam: float = 1.0,
    overconfidence_temp: float = 1.0,
    seed: int = 42,
) -> float:
    """Split conformal risk control threshold for residual L1 risk U(b).

    Picks the largest threshold tau_hat such that empirical L1 miss rate
    (without deferring cases with U <= tau_hat) stays <= alpha.
    """
    scores = []
    for i, ep in enumerate(cal_episodes):
        dec, _ = run_policy(
            "pi_voi", rules, ep, budget=budget, lam=lam,
            overconfidence_temp=overconfidence_temp, seed=seed + i,
        )
        # Non-conformity: residual L1 risk among un-alerted L1 rules
        p_none = 1.0
        for r in rules:
            if r.get("severity") == "L1" and r["rule_id"] not in dec.alerted:
                p_none *= (1.0 - _rule_prob(r, ep.belief))
        u_l1 = 1.0 - p_none
        # Check if episode has an actual missed L1 rule
        missed = any(
            r.get("severity") == "L1"
            and all(ep.truth.get(c["cid"], 0) == 1 for c in r.get("concepts", []))
            and r["rule_id"] not in dec.alerted
            for r in rules
        )
        scores.append((u_l1, int(missed)))

    if not scores:
        return 1.0
    # Scan candidate thresholds from strict (0.0) to lenient (1.0)
    best_tau = 0.0
    n = len(scores)
    for k in range(0, 101):
        tau = k / 100.0
        # Under threshold tau, we miss L1 iff missed==1 AND u_l1 <= tau
        # Add +1 finite-sample correction
        miss_cnt = sum(1 for u, m in scores if m == 1 and u <= tau)
        if (miss_cnt + 1) / (n + 1) <= alpha:
            best_tau = tau
    return best_tau
