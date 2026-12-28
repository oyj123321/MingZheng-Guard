"""Generate paper draft figures from results/*.json (PNG, saved to results/figures/)."""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

HERE = Path(__file__).resolve().parent
RESULTS = HERE / "results"
FIG_DIR = RESULTS / "figures"


def plot_fig1_paradox() -> None:
    p = RESULTS / "e1_e3_summary.json"
    if not p.exists():
        return
    d = json.loads(p.read_text(encoding="utf-8"))["e1_paradox_sweep"]
    temps = [float(k.split("=")[1]) for k in d]
    l1 = [d[k]["l1_miss_rate"] * 100 for k in d]
    fp = [d[k]["fp_per_case"] for k in d]

    fig, ax1 = plt.subplots(figsize=(6.2, 3.8))
    ax1.plot(temps, l1, marker="o", color="#dc2626", linewidth=2.2, label="L1 miss rate (%) ↑")
    ax1.set_xlabel("Overconfidence Temperature (T)")
    ax1.set_ylabel("L1 Severe Miss Rate (%)", color="#dc2626")
    ax1.tick_params(axis="y", labelcolor="#dc2626")
    ax1.grid(alpha=0.25)

    ax2 = ax1.twinx()
    ax2.plot(temps, fp, marker="s", linestyle="--", color="#2563eb", linewidth=2.0, label="FP / case ↓")
    ax2.set_ylabel("False Positives per Case", color="#2563eb")
    ax2.tick_params(axis="y", labelcolor="#2563eb")

    fig.suptitle("Fig.1  Accuracy–Safety Paradox (73 DailyMed Rules, N=500/T)")
    fig.tight_layout()
    fig.savefig(FIG_DIR / "fig1_paradox.png", dpi=160)
    plt.close(fig)


def plot_fig3_pareto() -> None:
    p = RESULTS / "e2_summary.json"
    if not p.exists():
        return
    bs = json.loads(p.read_text(encoding="utf-8"))["budget_sweep_lam1"]
    fig, ax = plt.subplots(figsize=(6.2, 3.8))
    styles = {
        "no_ask": ("#64748b", "x"),
        "pi_rule": ("#f59e0b", "^"),
        "max_entropy": ("#8b5cf6", "d"),
        "static_severity": ("#0ea5e9", "s"),
        "pi_voi": ("#10b981", "o"),
    }
    for pol, (color, marker) in styles.items():
        xs = [bs[bk][pol]["avg_cost"] for bk in bs]
        ys = [bs[bk][pol]["avg_loss"] for bk in bs]
        ax.plot(xs, ys, marker=marker, color=color, linewidth=2.0, label=pol)
    ax.set_xlabel("Average Interruption Cost")
    ax.set_ylabel("Average Clinical Loss ↓")
    ax.set_title("Fig.3  Budget–Loss Pareto Frontier (B ∈ {1, 2, 3}, λ=1.0)")
    ax.grid(alpha=0.25)
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(FIG_DIR / "fig3_pareto.png", dpi=160)
    plt.close(fig)


def plot_fig4_conformal() -> None:
    p = RESULTS / "e1_e3_summary.json"
    if not p.exists():
        return
    t4 = json.loads(p.read_text(encoding="utf-8"))["e3_conformal_by_temp"].get("T=4.0")
    if not t4:
        return
    conf = t4["conformal"]
    alphas = [float(k.split("=")[1]) for k in conf]
    miss = [conf[k]["l1_miss_rate"] for k in conf]
    defer = [conf[k]["defer_rate"] for k in conf]

    fig, ax = plt.subplots(figsize=(6.2, 3.8))
    ax.plot(alphas, alphas, linestyle=":", color="#94a3b8", label="Target bound y=α")
    ax.plot(alphas, miss, marker="o", color="#dc2626", linewidth=2.2, label="Empirical L1 miss")
    ax.plot(alphas, defer, marker="s", color="#10b981", linewidth=2.0, label="Defer rate")
    ax.axhline(t4["ungated"]["l1_miss_rate"], color="#f97316", linestyle="--", label="Ungated L1 miss")
    ax.set_xlabel("Target Risk Bound α")
    ax.set_ylabel("Rate")
    ax.set_title("Fig.4  Split Conformal Risk Control (T=4.0, Unseen Rules)")
    ax.grid(alpha=0.25)
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(FIG_DIR / "fig4_conformal.png", dpi=160)
    plt.close(fig)


def plot_fig2_breakdown() -> None:
    """Plot L1 error decomposition across policies and live LLM runs."""
    labels, counts = [], []
    e2_p = RESULTS / "e2_summary.json"
    if e2_p.exists():
        d = json.loads(e2_p.read_text(encoding="utf-8"))["main_B2_lam1"]
        for pol in ("no_ask", "pi_rule", "max_entropy", "static_severity", "pi_voi"):
            b = d.get(pol, {}).get("l1_error_breakdown", {})
            if b:
                short = pol.replace("max_entropy", "max_ent").replace("static_severity", "static_sev")
                labels.append(f"{short}\n(N=500)")
                counts.append(b)
    for p in sorted(RESULTS.glob("multiturn_*_mt_nodefer.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        b = d.get("summary", {}).get("l1_error_breakdown", {})
        if b:
            n = d.get("summary", {}).get("n", "?")
            short_m = d["model"].replace("gpt-", "")
            labels.append(f"{short_m}\nno-defer ({n})")
            counts.append(b)
    if not labels:
        return
    buckets = sorted({k for c in counts for k in c})
    colors = ["#dc2626", "#f59e0b", "#6366f1", "#0ea5e9", "#64748b"]
    fig, ax = plt.subplots(figsize=(7.2, 4.0))
    bottoms = [0] * len(labels)
    for idx, bk in enumerate(buckets):
        vals = [c.get(bk, 0) for c in counts]
        ax.bar(labels, vals, bottom=bottoms, label=bk, color=colors[idx % len(colors)], width=0.52)
        bottoms = [b + v for b, v in zip(bottoms, vals)]
    ax.set_ylabel("L1 Miss Count")
    ax.set_title("Fig.2  L1 Severe Miss Error Decomposition")
    ax.tick_params(axis="x", labelsize=7.5)
    ax.grid(axis="y", alpha=0.25)
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(FIG_DIR / "fig2_error_breakdown.png", dpi=160)
    plt.close(fig)


def main() -> None:
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    plot_fig1_paradox()
    plot_fig2_breakdown()
    plot_fig3_pareto()
    plot_fig4_conformal()
    print("Generated figures in", FIG_DIR)
    for f in sorted(FIG_DIR.glob("*.png")):
        print(" ", f.name, f.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
