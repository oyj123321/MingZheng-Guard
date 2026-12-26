"""Minimal synthetic clinical case generator + 3-action oracle (ask / check / defer)."""
from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple


COST_ASK = 1.0
COST_CHECK = 0.8


@dataclass
class Episode:
    case_id: str
    family: str
    truth: Dict[str, int]
    belief: Dict[str, float]      # initial prior P(v_c = 1 | x0)
    known: Dict[str, Optional[int]]  # observed value: 0, 1, or None (unknown)


def generate_episodes(rules: List[dict], n: int, seed: int = 42, prefix: str = "C") -> List[Episode]:
    """Generate synthetic episodes with realistic partial observability."""
    rng = random.Random(seed)
    episodes: List[Episode] = []
    for i in range(n):
        truth: Dict[str, int] = {}
        belief: Dict[str, float] = {}
        known: Dict[str, Optional[int]] = {}
        # Pick 1-2 focal rules likely to be active or partially ambiguous
        focal_ids = {r["rule_id"] for r in rng.sample(rules, k=min(2, len(rules)))}
        for r in rules:
            is_focal = r["rule_id"] in focal_ids
            for c in r["concepts"]:
                cid = c["cid"]
                if is_focal:
                    p_true = 0.55 if r["severity"] == "L1" else 0.50
                else:
                    p_true = 0.12 if r["severity"] == "L1" else 0.18
                v = 1 if rng.random() < p_true else 0
                truth[cid] = v
                # Partial masking: some premises are already known, others are uncertain
                mask_prob = 0.65 if is_focal else 0.30
                if rng.random() < mask_prob:
                    known[cid] = None
                    # Noisy initial prior around truth (bounded away from 0/1)
                    shift = rng.uniform(0.05, 0.32)
                    belief[cid] = round(min(0.88, max(0.12, p_true + (shift if v else -shift))), 4)
                else:
                    known[cid] = v
                    belief[cid] = 0.99 if v == 1 else 0.01
        episodes.append(Episode(
            case_id=f"{prefix}{i+1:04d}",
            family=f"fam_{i % max(1, n // 2)}",
            truth=truth,
            belief=belief,
            known=known,
        ))
    return episodes


def execute_action(ep: Episode, action: str, cid: str, concept_meta: dict, rng: random.Random) -> Tuple[Optional[int], float]:
    """Execute one action in the 3-action MVP space.

    Returns (observed_value_or_None, cost).
    - `ask`: succeeds with probability rho (otherwise patient answers 'unknown')
    - `check`: reliably returns record/lab truth (higher reliability, cost=0.8)
    """
    if action == "ask":
        rho = float(concept_meta.get("rho", 0.7))
        if rng.random() <= rho:
            return ep.truth[cid], COST_ASK
        return None, COST_ASK
    if action == "check":
        return ep.truth[cid], COST_CHECK
    raise ValueError(f"Unsupported action: {action}")
