# Guard 0.11 · 规则网络

从工作台选择“规则网络”，或直接访问 /#ontology。左侧网络支持旋转、缩放及点击。右栏提供名称、规则号和机制名搜索。打开“本次核查”可看记录、提取状态、关联证据与本轮工具记录。边上的“记录顺序”仅表示日志中的先后顺序。实时核查同步展示请求阶段和收到的结果，回放按记录顺序压缩时间。

## 来源与许可

- [FDA 药物代谢酶与转运系统示例表](https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems) 的 Table 1，页面标示日期 2026-05-29。依据 [FDA 网站使用政策](https://www.fda.gov/about-fda/about-website/website-policies) 引用事实数据，未使用徽标。保留原始英文名称与脚注编号，多通路单元格拆开，阿瑞匹坦两行合并为同一名称。245 行、244 个名称、418 个作用关系。脚注及适用条件以页面为准。共同机制不推导相互作用。
- [openFDA 药品标签](https://open.fda.gov/apis/drug/label/) 的 drug_interactions[0]。遵循 [openFDA 许可和例外](https://open.fda.gov/license/)。沿用本地 18 份快照，其中 8 份进入人工选择的 71 条有方向的查证条件。只提交名称、章节、偏移、版本与校验摘要。查证时从指定快照读取上下文，外部 DailyMed 链接可能是同一 Set ID 的新版。偏移为 Unicode 码点，左闭右开。模型与网页均不能写入规则集。
- [HL7 PDDI-CDS 1.0.0 用例](https://hl7.org/fhir/uv/pddi/en/use-cases.html) 中的华法林和 NSAID 情境示例。自行实现部分信息补问，只用于华法林与布洛芬或萘普生的两条记录。未移植用药建议或整套 CQL，不声称符合 HL7 实施规范。
- Guard 原有 rules.json、checks.json、catalog.json 保留独立版本。未引入第三方授权范围不明确的整库。FDA、HL7 均未审核或认可本项目。

## 实现和边界

ontology.js 构建基础图与病例覆盖层。4 条基础规则、2 条条件检查、5 个评估视图沿用原有流程。SPL 查证只检查识别的名称与拟方，排除人工排除项和确认属于家属的记录。区分否认、历史、未知、计划、模型候选及跨次分歧。两个名称同时出现不能证明合用。查证只列出资料，未命中一律未知。不得用作处方、临床风险等级或放行依据。

每次重算写入 runs[].lookup、lookupVersion、trace 和核查单。模拟移除在副本中重算五项摘要和标签匹配，保留其余记录、补问及拟方。证据节点可回原句。在线查证按索引访问 /api/atlas/label/<index>，文件缺失或校验不符返回 404。离线只含图、定位与已保存的合成演示数据。

## 更新与验收

- 安装构建依赖 beautifulsoup4。将 FDA 的 HTML 保存为工作目录下的 fda.html，将已有 openFDA 文件置于其 sources 子目录。原始快照保存在 slow2，禁止提交。
- 在仓库根目录运行 python compile_public.py 工作目录。核对 public_rules.json 中来源摘要、剂型、版本、索引与上下文，变更需要重新评审。仅凭字符串校验无法证明医学正确性。
- 运行 python -m unittest、node test_ontology.js、node test_agent.js、node test099.js。设置 GUARD_KB 为含 sources 的目录可校验全部标签原文。
- 安装 Playwright 和 Chromium 后运行 python atlas_smoke.py。传入服务 URL 可做在线测试，设置 GUARD_LIVE=1 可追加实时模型测试。另运行 ui_smoke.py、orbit_smoke.py、visit_smoke.py、rag_smoke.py 和 meeting.py。
