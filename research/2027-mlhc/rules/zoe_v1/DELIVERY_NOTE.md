# 明証 Guard 陽簡交付說明

日期：2026-12-30（香港時間）

本包只做 Zoe 指定的覆蓋。沒有採用另一份意見裡的其他病例拆分。沒有改 85 條主庫原文，也沒有改 v0.5.3 擴展原文。原始合併檔與 v1.1 病例仍留在原路徑。

## 改了什麼

1. 交付用規則檔只統一 `TCM-BXP`。刪去「缺肝功單獨升 L1」的含糊寫法。結構化升級保留：缺近期肝功僅在同時超量並超療程時升 L1。紅旗保留：新發黃疸、陶土樣便、茶色尿，或疑急性膽道梗阻／膽管炎。`daily_dose_limit` 仍是 `TODO_VERIFY`。其他規則未改。`patent_medicine_map` 仍是 `TODO_VERIFY`，沒有補成藥名。

2. 交付用病例從 v1.1 複製。CASE-02 仍是白鲜皮 10g，沒有加量。`TCM-BXP` 的 L1 理由改為深茶色尿／疑膽道梗阻，不再寫缺近期肝功。CASE-09 仍是院外骨科自服「壮骨关节丸」，並寫明該成藥含補骨脂，以便對上 `TCM-DUAL-LIVER` 藥池成員「補骨脂」。沒有改成患者另服一味補骨脂，也沒有改成仙靈骨葆。

3. 先前討論過、但本包沒有改的病例邏輯包括：CASE-07 對照句仍只是文字；CASE-14 仍是一案兩情景；CASE-15 與 CASE-17 的繁簡別名衝突未改；CASE-18 的 `HDI-QT-ACONITE` 成藥別名缺口未改；CASE-19 的 `HDI-GC-K` L1 預期未改；CASE-21 的 L2 等級與備註升 L1 未改。

## SHA-256

原始檔：

- `/cursor/stores/self/docs/mingzheng_guard_rules_merged_118_v1.0.json`  
  `0fac507f48bdaee397dc1b88b4bb3a9a9c5d0138a7fd0859561c242ca340c116`
- `/cursor/stores/self/docs/mingzheng_guard_21_eval_cases_v1.1.json`  
  `bcad26ec72c004ae44731c30cf5723e993ae34daff6bb668967dd4394bbf714b`

交付檔：

- `mingzheng-guard-delivery-yangjian/mingzheng_guard_rules_merged_118_v1.0.json`  
  `bf1c435bd29b8175b1a30b3d9d33ee555f2ece09fff8a33ce143289d477b0fb6`
- `mingzheng-guard-delivery-yangjian/mingzheng_guard_21_eval_cases_v1.1.json`  
  `f10fb30adfb0bb01c2615d9731bbb23d57eadffc80b520f6b0c1a8ff01341521`

同資料夾內的病例說明 `mingzheng_guard_21_eval_cases_v1.1.md` SHA-256 為 `8890154f0925c29fec2fa629ba3c04e1b7cabeb7d195661ea7e8b51555105092`。
