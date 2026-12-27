"""Aggregate results/*.json into a reproducible Markdown summary table (results/SUMMARY.md)."""
from __future__ import annotations

import json
from pathlib import Path
from typing import List

HERE = Path(__file__).resolve().parent
RESULTS = HERE / "results"
OUT = RESULTS / "SUMMARY.md"


def _row(label: str, s: dict) -> str:
    return (
        f"| {label} | {s.get('n', '-')} "
        f"| {s.get('l1_miss_rate', 0.0):.3f} "
        f"| {s.get('l2_miss_rate', 0.0):.3f} "
        f"| {s.get('defer_rate', 0.0):.3f} "
        f"| {s.get('false_defer_rate', 0.0):.3f} "
        f"| {s.get('fp_per_case', 0.0):.3f} "
        f"| {s.get('avg_cost', 0.0):.2f} "
        f"| {s.get('avg_loss', 0.0):.2f} |"
    )


def main() -> None:
    lines: List[str] = [
        "# 实验结果汇总（自动生成）",
        "",
        "> 由 `python research/2027-mlhc/make_tables.py` 直接从 `results/*.json` 生成，请勿手改。",
        "",
        "| 实验 / 策略 | `n` | `L1漏报` ↓ | `L2漏报` ↓ | `弃权率` ↓ | `误弃权` ↓ | `误报/例` ↓ | `平均成本` | `平均损失` ↓ |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]

    smoke_p = RESULTS / "smoke_summary.json"
    if smoke_p.exists():
        d = json.loads(smoke_p.read_text(encoding="utf-8"))
        for pol, s in d.get("policies", {}).items():
            lines.append(_row(f"`{pol}` (offline smoke)", s))

    e2_p = RESULTS / "e2_summary.json"
    if e2_p.exists():
        d = json.loads(e2_p.read_text(encoding="utf-8"))
        for pol, s in d.get("main_B2_lam1", {}).items():
            lines.append(_row(f"`{pol}` (E2 B=2, λ=1)", s))

    e4_p = RESULTS / "e4_ablations.json"
    if e4_p.exists():
        d = json.loads(e4_p.read_text(encoding="utf-8"))
        for var, s in d.get("ablations", {}).items():
            lines.append(_row(f"E4 `{var}`", s))

    e1_p = RESULTS / "e1_e3_summary.json"
    if e1_p.exists():
        d = json.loads(e1_p.read_text(encoding="utf-8"))
        for temp, s in d.get("e1_paradox_sweep", {}).items():
            lines.append(_row(f"`pi_voi` ({temp})", s))
        for temp, entry in d.get("e3_conformal_by_temp", {}).items():
            if temp == "T=4.0":
                lines.append(_row(f"`pi_voi` ungated ({temp})", entry["ungated"]))
                for ak, s in entry.get("conformal", {}).items():
                    lines.append(_row(f"`pi_voi_conformal` ({temp}, {ak}, τ̂={s.get('tau_hat')})", s))

    for p in sorted(RESULTS.glob("api_probe_*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        tag = "no-defer" if d.get("no_defer") else "allow-defer"
        if d.get("summary"):
            lines.append(_row(f"`{d['model']}` (1-turn, {tag})", d["summary"]))

    for p in sorted(RESULTS.glob("multiturn_*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        if d.get("summary"):
            lines.append(_row(f"`{d['model']}` ({d.get('mode', 'mt')})", d["summary"]))

    for p in sorted(RESULTS.glob("pk_same_llm_*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        tag = f"{d['model']}, n={d.get('n_extracted', '?')}"
        for sk, s in d.get("strategies_on_same_llm_beliefs", {}).items():
            lines.append(_row(f"PK `{sk}` ({tag})", s))
        for ak, s in d.get("conformal_loo_sweep", {}).items():
            lines.append(_row(f"PK conformal ({tag}, {ak}, τ̂={s.get('avg_tau_hat')})", s))

    lines.append("")
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {OUT} ({len(lines)} lines)")


if __name__ == "__main__":
    main()
