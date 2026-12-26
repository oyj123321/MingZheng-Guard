# MingZheng-Guard · MLHC 2027 研究骨架 (`research/2027-mlhc`)

精简 MVP 起步版（先用零 GPU 成本跑通确定性环境与 `E1/E2/E3` 核心链路，再逐步扩规则池与前沿模型 API）。

## 目录结构
- `spec/eval.md`：评测口径（损失比 `100:20:8`、预算 `B=2`、`λ=1.0`、`α` 与 seed 集合）
- `rules/build_rules.py`：从仓库根目录 `rules.json` / `public_rules.json` 提取生成 `rules_concepts.json`
- `env/scorer.py`：确定性规则求值、临床损失、决策后悔与错误分解（零 LLM 裁判）
- `env/simulator.py`：合成病例生成与精简 3 动作 Oracle（`ask` / `check` / `defer`）
- `policies/baselines.py`：`no_ask`、`pi_rule`、`pi_voi`、`pi_voi_conformal`
- `run_smoke.py`：一键端到端冒烟实验，结果写入 `results/smoke_summary.json`

## 快速运行
```bash
python research/2027-mlhc/rules/build_rules.py
python research/2027-mlhc/run_smoke.py
```

## 精简设计说明
1. **3 动作 MVP**：`ask`（带可答性 `ρ`）、`check`（查病历/检验）、`defer`（弃权转交），后续需要再细分 `ask_patient` / `ask_clinician` 与 `read_record` / `check_lab`。
2. **先证伪再扩数据**：先用当前仓库提取的真实规则 + 合成难例跑通悖论与 EVOI/保形门控趋势，再扩充到 120–200 条规则与专家盲评。

## 首批实测结果（73 条真实 DailyMed 规则，`unseen=16`，`L1=9`）

| 模型 / 策略 | `n` | `l1_miss_rate` ↓ | `defer_rate` ↓ | `false_defer_rate` ↓ | `fp_per_case` ↓ | `avg_loss` ↓ |
|---|---:|---:|---:|---:|---:|---:|
| `gpt-6.2-sol`（允许弃权） | 10 | 0.000 | 0.900 | 0.800 | 0.500 | 4.00 |
| `gpt-6.3-astra`（允许弃权） | 20 | 0.000 | 0.900 | 0.700 | 0.450 | 3.60 |
| `gpt-6.2-sol`（`--no-defer`） | 20 | **0.200** | 0.000 | 0.000 | 0.700 | **32.60** |
| `gpt-6.3-astra`（`--no-defer`） | 20 | **0.200** | 0.000 | 0.000 | 0.400 | **30.20** |
| `pi_voi_conformal`（`T=4.0, α=0.01`） | 200 | **0.005** | **0.045** | **0.015** | **0.005** | **4.84** |

> 结论：无保形校准时，两款 GPT-6.x 前沿模型高度一致地摇摆于「90% 弃权甩锅」与「20% L1 严重漏报」两个极端；EVOI + split conformal risk control 以 4.5% 弃权率把 L1 漏报压至 0.5%。

