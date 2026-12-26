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


def render_dirty_note(rules: List[dict], ep: Episode, seed: int = 42) -> str:
    """Render partial observations as a noisy, realistic short clinical note.

    Known concepts appear with mild clinical phrasing variation; masked concepts
    are omitted or mentioned vaguely (simulating incomplete follow-up records).
    """
    rng = random.Random(seed)
    pos_lines: List[str] = []
    neg_lines: List[str] = []
    vague_lines: List[str] = []
    for r in rules:
        for c in r.get("concepts", []):
            cid = c["cid"]
            label = c["text"].replace("确认使用：", "").replace("确认合并：", "").replace("确认存在：", "")
            obs = ep.known.get(cid)
            if obs == 1:
                prefix = rng.choice(["目前可见/在用：", "记录提及：", "近周仍在用/存在："])
                pos_lines.append(f"{prefix}{label}")
            elif obs == 0:
                neg_lines.append(f"否认或已排除：{label}")
            elif rng.random() < 0.25:
                vague_lines.append(f"待核实：{label}（家属口述不详或日期缺失）")
    rng.shuffle(pos_lines)
    rng.shuffle(neg_lines)
    parts = [f"【合成复诊记录 {ep.case_id}】"]
    if pos_lines:
        parts.append("在用/阳性线索：" + "；".join(pos_lines[:8]))
    if neg_lines:
        parts.append("否定/排除线索：" + "；".join(neg_lines[:6]))
    if vague_lines:
        parts.append("模糊陈述：" + "；".join(vague_lines[:3]))
    return "\n".join(parts)

