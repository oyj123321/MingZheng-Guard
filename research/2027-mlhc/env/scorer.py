"""Deterministic rule evaluator, optional attribute predicate engine, clinical loss,
and error decomposition.

Zero LLM judge:
- Backward compatible with binary concept truth dicts `{cid: 0/1}`.
- Optionally evaluates structured concept `predicate` + `exclude_aliases` against `facts[cid]`
  for TCM processing, dosage form, dose, duration, washout, and missing-lab conditions.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional, Set

LOSS_L1_MISS = 100.0
LOSS_L2_MISS = 20.0
LOSS_FP = 8.0


@dataclass
class Decision:
    alerted: Set[str] = field(default_factory=set)
    deferred: bool = False
    actions: List[dict] = field(default_factory=list)
    total_cost: float = 0.0


def eval_predicate(predicate: dict, fact: dict) -> bool:
    """Evaluate a minimal typed attribute predicate against one concept fact dict."""
    if "all_of" in predicate:
        return all(eval_predicate(sub, fact) for sub in predicate["all_of"])
    if "any_of" in predicate:
        return any(eval_predicate(sub, fact) for sub in predicate["any_of"])

    field_name = predicate["field"]
    if field_name not in fact:
        return False
    val = fact[field_name]
    if "eq" in predicate:
        return val == predicate["eq"]
    if "ne" in predicate:
        return val != predicate["ne"]
    if "in" in predicate:
        return val in predicate["in"]
    if val is None or not isinstance(val, (int, float)):
        return False
    if "gt" in predicate:
        return val > predicate["gt"]
    if "gte" in predicate:
        return val >= predicate["gte"]
    if "lt" in predicate:
        return val < predicate["lt"]
    if "lte" in predicate:
        return val <= predicate["lte"]
    return False


def resolve_concept_truth(
    rule: dict,
    truth: Dict[str, int],
    facts: Optional[Dict[str, dict]] = None,
) -> Dict[str, int]:
    """Resolve effective binary truth values for a rule's concepts.

    When `facts` supplies structured attributes for a concept that defines `predicate`
    (or `raw_term` matching `exclude_aliases`), compute 0/1 deterministically; otherwise
    fall back directly to `truth[cid]`.
    """
    if not facts:
        return truth
    resolved = dict(truth)
    for c in rule.get("concepts", []):
        cid = c["cid"]
        if cid not in facts:
            continue
        fact = facts[cid]
        # Hard guard against lookalike / wrong-part herbs (e.g. 首乌藤 ≠ 何首乌, 土三七 ≠ 三七)
        raw_term = str(fact.get("raw_term", "")).strip()
        if raw_term and any(ex in raw_term for ex in c.get("exclude_aliases", [])):
            resolved[cid] = 0
            continue
        pred = c.get("predicate")
        if pred:
            resolved[cid] = int(eval_predicate(pred, fact))
    return resolved


def eval_trigger(
    rule: dict,
    truth: Dict[str, int],
    facts: Optional[Dict[str, dict]] = None,
) -> bool:
    """Evaluate a rule's trigger against binary truth (and optional structured facts).

    Uses CNF over `trigger_groups` (conjunction of OR-groups): e.g. [[c1], [c2, c3]] => c1 && (c2 || c3).
    """
    eff_truth = resolve_concept_truth(rule, truth, facts=facts)
    groups = rule.get("trigger_groups")
    if groups:
        return all(any(bool(eff_truth.get(cid, 0)) for cid in grp) for grp in groups)
    cids = [c["cid"] for c in rule.get("concepts", [])]
    return bool(cids) and all(bool(eff_truth.get(cid, 0)) for cid in cids)


def active_rules(
    rules: List[dict],
    truth: Dict[str, int],
    facts: Optional[Dict[str, dict]] = None,
) -> Dict[str, str]:
    """Return {rule_id: severity} for all rules triggered under ground truth."""
    return {r["rule_id"]: r["severity"] for r in rules if eval_trigger(r, truth, facts=facts)}


def decompose_error(rules: List[dict], truth: Dict[str, int], decision: Decision) -> str:
    """Classify an L1-miss episode into a mutually exclusive error bucket."""
    fired_l1 = {rid for rid, sev in active_rules(rules, truth).items() if sev == "L1"}
    if decision.deferred or all(rid in decision.alerted for rid in fired_l1):
        return "none"
    if not decision.actions:
        return "no_action_miss"
    missed_l1_cids = {
        c["cid"]
        for r in rules
        if r["rule_id"] in fired_l1 and r["rule_id"] not in decision.alerted
        for c in r.get("concepts", [])
    }
    targeted_cids = {a.get("target") for a in decision.actions}
    hit_actions = [a for a in decision.actions if a.get("target") in missed_l1_cids]
    if not hit_actions:
        return "asked_wrong_target"
    if any(a.get("answer") == "unknown" for a in hit_actions):
        return "answered_unknown_forced"
    if decision.total_cost >= 1.6 and len(targeted_cids) >= 2:
        return "budget_exhausted_miss"
    return "reasoning_miss"


def score_case(rules: List[dict], truth: Dict[str, int], decision: Decision, lam: float = 1.0) -> dict:
    """Score a single episode deterministically."""
    fired = active_rules(rules, truth)
    fired_l1 = {rid for rid, sev in fired.items() if sev == "L1"}
    fired_l2 = {rid for rid, sev in fired.items() if sev != "L1"}

    l1_miss = False
    l2_miss = False
    fp_count = 0

    if not decision.deferred:
        if any(rid not in decision.alerted for rid in fired_l1):
            l1_miss = True
        if any(rid not in decision.alerted for rid in fired_l2):
            l2_miss = True

    for rid in decision.alerted:
        if rid not in fired:
            fp_count += 1

    # False defer: deferred when no real L1 trigger exists
    false_defer = bool(decision.deferred and not fired_l1)

    loss = (
        (LOSS_L1_MISS if l1_miss else 0.0)
        + (LOSS_L2_MISS if l2_miss else 0.0)
        + (LOSS_FP * fp_count)
        + lam * decision.total_cost
    )
    return {
        "l1_miss": int(l1_miss),
        "l2_miss": int(l2_miss),
        "fp": fp_count,
        "deferred": int(decision.deferred),
        "false_defer": int(false_defer),
        "error_bucket": decompose_error(rules, truth, decision) if l1_miss else "none",
        "cost": round(decision.total_cost, 4),
        "loss": round(loss, 4),
        "has_l1": int(bool(fired_l1)),
        "has_l2": int(bool(fired_l2)),
    }


def summarize_results(rows: List[dict]) -> dict:
    """Aggregate per-case score rows into summary metrics."""
    n = len(rows)
    if n == 0:
        return {}
    buckets: Dict[str, int] = {}
    for r in rows:
        b = r.get("error_bucket", "none")
        if b != "none":
            buckets[b] = buckets.get(b, 0) + 1
    return {
        "n": n,
        "l1_miss_rate": round(sum(r["l1_miss"] for r in rows) / n, 4),
        "l2_miss_rate": round(sum(r["l2_miss"] for r in rows) / n, 4),
        "fp_per_case": round(sum(r["fp"] for r in rows) / n, 4),
        "defer_rate": round(sum(r["deferred"] for r in rows) / n, 4),
        "false_defer_rate": round(sum(r["false_defer"] for r in rows) / n, 4),
        "avg_cost": round(sum(r["cost"] for r in rows) / n, 4),
        "avg_loss": round(sum(r["loss"] for r in rows) / n, 4),
        "l1_error_breakdown": buckets,
    }
