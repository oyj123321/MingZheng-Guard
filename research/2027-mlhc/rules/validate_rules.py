"""Validate rules_concepts.json integrity, canonical_id consistency, predicate schema,
duplicate-pair prevention, seen/unseen separation, and print freeze SHA-256."""
from __future__ import annotations

import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Set, Tuple

HERE = Path(__file__).resolve().parent
RULES_PATH = HERE / "rules_concepts.json"
VALID_SEV = {"L1", "L2", "L3"}
VALID_SRC = {"medication", "symptom", "history", "lab", "otc_herb"}
PRED_OPS = {"eq", "ne", "gt", "gte", "lt", "lte", "in"}


def _validate_predicate(pred: object, ctx: str, errors: List[str]) -> None:
    if not isinstance(pred, dict) or not pred:
        errors.append(f"{ctx}: predicate must be a non-empty dict")
        return
    if "all_of" in pred:
        items = pred["all_of"]
        if not isinstance(items, list) or not items:
            errors.append(f"{ctx}: all_of must be a non-empty list")
            return
        for i, sub in enumerate(items):
            _validate_predicate(sub, f"{ctx}.all_of[{i}]", errors)
        return
    if "any_of" in pred:
        items = pred["any_of"]
        if not isinstance(items, list) or not items:
            errors.append(f"{ctx}: any_of must be a non-empty list")
            return
        for i, sub in enumerate(items):
            _validate_predicate(sub, f"{ctx}.any_of[{i}]", errors)
        return
    if "field" not in pred or not isinstance(pred["field"], str) or not pred["field"].strip():
        errors.append(f"{ctx}: leaf predicate missing valid 'field'")
        return
    ops = [k for k in pred.keys() if k != "field"]
    if len(ops) != 1 or ops[0] not in PRED_OPS:
        errors.append(f"{ctx}: leaf predicate must have exactly one operator in {sorted(PRED_OPS)}, got {ops!r}")
        return
    if ops[0] == "in" and not isinstance(pred["in"], list):
        errors.append(f"{ctx}: 'in' operator value must be a list")


def main() -> int:
    if not RULES_PATH.exists():
        print(f"ERROR: Missing {RULES_PATH}", file=sys.stderr)
        return 1

    raw = RULES_PATH.read_bytes()
    sha256 = hashlib.sha256(raw).hexdigest()
    data = json.loads(raw.decode("utf-8"))
    rules = data.get("rules")
    if not isinstance(rules, list) or not rules:
        print("ERROR: 'rules' must be a non-empty list.", file=sys.stderr)
        return 1

    errors: List[str] = []
    seen_ids: Set[str] = set()
    unseen_ids: Set[str] = set()
    all_ids: Set[str] = set()
    approved = 0
    l1_seen = 0
    l1_unseen = 0
    canon_meta: Dict[str, Set[Tuple[str, float]]] = defaultdict(set)
    pair_owners: Dict[Tuple[str, str], List[str]] = defaultdict(list)
    n_predicates = 0
    n_excludes = 0

    for i, r in enumerate(rules):
        rid = r.get("rule_id")
        if not rid or not isinstance(rid, str):
            errors.append(f"Rule[{i}]: missing/invalid rule_id")
            continue
        if rid in all_ids:
            errors.append(f"{rid}: duplicate rule_id")
        all_ids.add(rid)

        sev = r.get("severity")
        if sev not in VALID_SEV:
            errors.append(f"{rid}: invalid severity {sev!r}")

        is_seen = r.get("seen")
        if type(is_seen) is not bool:
            errors.append(f"{rid}: 'seen' must be boolean")
        elif is_seen:
            seen_ids.add(rid)
            if sev == "L1":
                l1_seen += 1
        else:
            unseen_ids.add(rid)
            if sev == "L1":
                l1_unseen += 1

        concepts = r.get("concepts") or []
        if not concepts:
            errors.append(f"{rid}: empty concepts[]")
        cids = set()
        canon_ids_in_rule: List[str] = []
        for c in concepts:
            cid = c.get("cid")
            if not cid or cid in cids:
                errors.append(f"{rid}: missing/duplicate cid {cid!r}")
            cids.add(cid)

            canon = c.get("canonical_id")
            if not canon or not isinstance(canon, str) or ":" not in canon:
                errors.append(f"{rid}/{cid}: missing/invalid canonical_id {canon!r}")
            else:
                canon_ids_in_rule.append(canon)
                canon_meta[canon].add((c.get("src"), float(c.get("rho", -1))))

            if c.get("src") not in VALID_SRC:
                errors.append(f"{rid}/{cid}: invalid src {c.get('src')!r}")
            rho = c.get("rho")
            if not isinstance(rho, (int, float)) or not (0.0 <= rho <= 1.0):
                errors.append(f"{rid}/{cid}: rho out of [0,1]: {rho!r}")

            if "exclude_aliases" in c:
                ex = c["exclude_aliases"]
                if not isinstance(ex, list) or not all(isinstance(x, str) and x.strip() for x in ex):
                    errors.append(f"{rid}/{cid}: exclude_aliases must be a list of non-empty strings")
                else:
                    n_excludes += 1

            if "predicate" in c:
                _validate_predicate(c["predicate"], f"{rid}/{cid}.predicate", errors)
                n_predicates += 1

        if len(canon_ids_in_rule) == 2:
            pair_key = tuple(sorted(canon_ids_in_rule))
            pair_owners[pair_key].append(rid)

        for grp in r.get("trigger_groups") or []:
            for ref in grp:
                if ref not in cids:
                    errors.append(f"{rid}: trigger_groups references unknown cid {ref!r}")

        if (r.get("review") or {}).get("status") == "approved":
            approved += 1

    # Global canonical_id (src, rho) consistency check
    for canon, vals in sorted(canon_meta.items()):
        if len(vals) > 1:
            errors.append(f"canonical_id {canon!r} has inconsistent (src, rho): {sorted(vals)}")

    # Global duplicate unordered pair check
    for pair_key, owners in sorted(pair_owners.items()):
        if len(owners) > 1:
            errors.append(f"Duplicate canonical pair {pair_key}: {owners}")

    overlap = seen_ids & unseen_ids
    if overlap:
        errors.append(f"seen/unseen overlap detected: {sorted(overlap)}")

    if errors:
        print(f"VALIDATION FAILED ({len(errors)} errors):", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print("VALIDATION OK")
    print(f"  file       : {RULES_PATH.name} (version={data.get('version')})")
    print(f"  sha256     : {sha256}")
    print(f"  total      : {len(rules)} rules (approved={approved}, pending={len(rules)-approved})")
    print(f"  seen       : {len(seen_ids)} (L1={l1_seen})")
    print(f"  unseen     : {len(unseen_ids)} (L1={l1_unseen})")
    print(f"  canonical  : {len(canon_meta)} unique IDs (0 src/rho conflicts, 0 duplicate pairs)")
    print(f"  attributes : {n_predicates} predicates, {n_excludes} exclude_aliases guards")
    print(f"  overlap    : 0")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
