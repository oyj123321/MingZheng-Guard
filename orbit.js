/* Localize only the Orbit presentation. Source records, evidence spans and workflow values stay intact. */
function orbitLanguage(root,host){
 const toggle=root.getElementById('orb-language')
 const key='guard.orbit.language'
 const dictionary={
 '当前主诉与症状':'Current symptoms','既往史与肿瘤基线':'History and cancer baseline','在用西药与院外自用':'Medication and supplements','今日中药拟方':'Proposed herbal formula','载入综合陷阱病例':'Load complex case','粘贴完整病历 · 自动分区':'Paste notes · Sort by section','证据工作台':'Evidence desk','返回核查单':'Back to review','查看依据 · 临床规则与循证证据图谱':'Clinical rules and evidence','展开本条证据图':'Open evidence graph','重新分区':'Sort again','确认合成资料并用 AI 分区':'Confirm synthetic notes and sort with AI',
 '▶ 回放本次核查':'▶ Replay review','Ⅱ 暂停回放':'Ⅱ Pause','▶ 继续回放':'▶ Resume','↻ 重新播放':'↻ Replay','要去专业视图查看本次核查依据吗？':'Open the workspace to review this check?','暂时留在这里':'Stay here for now','可以沿证据网络回看病历原文、提取线索和规则。当前病例及补问回答会保留。':'Trace source notes, extracted findings, and rules in the evidence network. Your case and answers will be kept.','同时用 AI 复核病历':'Also review with AI','（耗时较长）':'(takes longer)','正在解析病历并核对规则':'Parsing notes and checking rules','Guard 正在提取病历线索':'Guard is extracting findings','想查看这次核查的依据吗？':'Explore the evidence behind this review?','留在这里':'Stay here','进入专业视图':'Open workspace','本次处理记录':'Processing history','进入专业视图，沿证据网络回看原文和规则。当前病例和回答会保留。':'Explore sources and rules without losing your case or answers.','正在整理核查主题':'Organizing review topics','正在检索医学证据':'Retrieving medical evidence','专业视图':'Workspace','简洁视图':'Guided','01　录入病历':'01　Intake','02　核对风险':'02　Review','03　补问与预览':'03　Follow-up','本次复诊':'Follow-up visit','开始核查 →':'Run checks →','继续补问 →':'Follow-up →','预览核查单 →':'Preview report →','上一步':'Back','为什么提示？':'Why flagged?','本次需要核实的事项':'Items to verify','补充确认':'Follow-up questions','已提供合成示例，可直接核查或替换。请勿输入真实患者信息。':'Use or replace this synthetic example. Never enter real patient information.','确认仅使用合成资料':'Synthetic data only','更多录入方式':'More input options','先核对以下线索。有疑问时，展开查看依据。':'Review these findings. Expand for evidence.',
 '粘贴病历 ↗':'Paste notes ↗','计算与规则 ↗':'Calculations & rules ↗','PDAC 复诊录入 ↗':'PDAC intake ↗','结构化核查 · 仅限合成病例':'Structured review · synthetic only','基于公开标准与指南的原型草案（待执业专科复核）':'Prototype based on public standards and guidelines · specialist review pending',
 '中医肿瘤门诊':'TCM Oncology','复诊工作台':'Follow-up','更多工具':'More tools','患者资料':'Patient','核查':'Review','风险与复核':'Risks','事实修订':'Edit facts','操作记录':'History','完整工作台':'Workspace','快速操作':'Shortcuts',
 '核查摘要':'Summary','合成演示':'SYNTHETIC DEMO','复诊 · 处方前核查':'Pre-prescription review',
 '编辑病历':'Edit notes','选择合成情景':'Choose a synthetic case','规则网络':'Atlas','证据网络':'Evidence','时间轴':'Timeline',
 '五项评估':'5 checks','点选查看证据链':'Select a check to trace evidence','切换专注模式':'Toggle focus mode',
 '合用线索':'Possible overlap','停用日期未知':'Stop date unknown','跨次矛盾':'Conflicting visits','支架急症':'Stent red flags',
 '英文复诊':'English notes','跨次用药区间':'Treatment dates','方案待确认':'Regimen to verify','空白 · 自拟病例':'Custom case',
 '待解析':'Awaiting notes','未解析':'Not parsed','复核清单':'Checklist','查看结果':'View results',
 '待补问':'Follow-up','待复核':'Review','优先复核':'Priority','未标日期':'Undated','拖动旋转':'Drag to rotate',
 '轨迹回放':'Replay','暂停动效':'Pause','恢复动效':'Resume','实时核查':'Run live','未运行':'Not started',
 '执行详情与出处':'Trace & sources','就诊记录':'Visits','切换':'Navigate','快速预览':'Preview',
 '处方前复核':'Review','下一步':'Next step','记录补问':'Record answers','查看核查结果':'View results',
 '医学资料':'References','仅限合成演示 · 未命中不代表安全。粒子表示执行阶段，不代表置信度。规则待临床复核。':'Synthetic cases only. No match does not mean safe. The ring shows workflow stages, not confidence. Rules await clinical review.',
 '仅限合成病例':'Synthetic cases only','编辑并确认合成病历':'Enter and confirm synthetic notes','填写病历':'Enter notes',
 '打开医学知识库':'Open library','点击节点查看原文 · 点选评估追溯依据':'Select a node for text or a check for evidence',
 '急症':'Urgency','治疗':'Therapy','药物与拟方':'Medicines','检验':'Labs','缺项':'Gaps','未见目标线索':'No target finding',
 '核对实际给药':'Verify administration','给药记录待核':'Administration unverified','潜在合用':'Possible overlap',
 '拟方需人工核对':'Review proposed formula','未录入拟方':'No formula entered','检验记录待审核':'Review lab records',
 '检验资料未识别':'No labs identified','急症优先':'Urgent review','支架与症状核对':'Check stent and symptoms',
 '胆道支架是否仍在位？':'Is the biliary stent still in place?',
 '目前是否有发热或黄疸？':'Is there fever or jaundice now?',
 '支架与发热或黄疸均有当前线索，请医师立即评估急诊需求。':'Current stent and fever or jaundice are documented. Assess the need for emergency care immediately.',
 '仅按已提供的支架、发热及黄疸线索核对，请确认时间与现状。':'Check the timing and current status of the documented stent, fever and jaundice.',
 '患者是否实际使用圣约翰草（贯叶连翘）？':"Is the patient taking St. John’s wort?",
 '是否正在使用伊立替康？请核对实际给药记录。':'Is the patient on irinotecan? Verify administration records.',
 '核实实际合用时间与末次停用日期，交专业人员复核。':'Verify overlap and the last stop date, then refer for professional review.',
 '末次停用日期（未知可留空）':'Last stop date (leave blank if unknown)',
 '本次是否有近期检验报告可供核对？':'Are recent lab reports available?',
 '拟方组成能否补齐？':'Can the missing ingredients be confirmed?',
 '未同时确认目标成分。方案名不推定实际给药。':'Both agents have not been confirmed. A regimen name does not confirm administration.',
 '有否认记录，未排除其他风险。':'Use was denied. Other risks remain possible.',
 '核对实际使用及末次停用日期。':'Verify actual use and the last stop date.',
 '未同时确认':'Not both confirmed','证据分歧':'Conflicting evidence','指定组合未命中':'No match for this pair',
 '目标药对资料不足':'Insufficient pair data','时间关系待核实':'Timing unverified',
 '原始陈述与其他记录或补问不一致。':'Records or follow-up answers disagree. ',
 '人工复核资料完整性':'Review record completeness','仅核对已配置药对，其余组合证据不足。':'Only configured pairs were checked. Other combinations lack evidence.',
 '仅摘录原文，不判断指标是否正常。':'Extracted only. Lab values have not been interpreted.',
 '请核对近期报告，未自动判定为正常。':'Review recent reports. Normal results are not assumed.',
 '尚未核查。':'Not reviewed.','当前':'Current','否认':'Denied','既往':'Past','计划':'Planned','未知':'Unknown','排除':'Excluded',
 '快速核查':'Quick check','实时提取 + 规则':'Live extraction + rules','就诊原文':'Original note','就诊时间轴':'Visit timeline',
 '程序解析中':'Parsing','程序解析':'Parse','Qwen 提取中':'Extracting','Qwen 提取':'Qwen extraction',
 '解析失败':'Parse failed','回放结束':'Replay ended','部分完成':'Partial','执行完成':'Completed','请人工复核':'Manual review needed',
 '动态检索':'Retrieval','离线回放':'Offline replay','执行详情 · 当前核查':'Current run','工具执行轨迹':'Execution trace',
 '证据路径与移除模拟':'Evidence paths & simulation','规则与依据':'Rules & sources','Agent 选工具':'Tool selection',
 '今日拟方':'Proposed formula','事实修订':'Edit facts','核查结果':'Results','主动补问':'Follow-up','医师复核':'Clinician review',
 '固定病例演示':'Sample demo','评测报告':'Evaluation','模型实验室':'Model lab','编辑医学问题':'Edit query','检索原文':'Source passages',
 '程序扫描':'Scan','急症核查':'Urgency','药物交互':'Interactions','拟方清点':'Formula','检验清点':'Labs','核对分歧':'Conflicts',
 '生成补问':'Questions','原文核验':'Source check','实体核验':'Entities','否定与主体核验':'Negation & subject','时间与状态核验':'Time & status',
 '规则核验':'Rules','引用核验':'Citations','条件核查':'Conditions','主动核验':'Verification','名称映射':'Normalization','方案解析':'Regimen',
 '时间核对':'Timing','未知项检索':'Unknowns','来源核验':'Sources','文献定位':'References','标签查证':'Label lookup',
 '完成':'Done','未完成':'Incomplete','跳过':'Skipped','降级':'Fallback','失败':'Failed','未命中':'No match','命中':'Match',
 '评估溯源':'Evidence trace','返回粒子环':'Back to Orbit','原始证据':'Source evidence','核查过程':'Checks','评估与依据':'Findings & sources',
 '治疗时间轴 · 汇总':'Treatment timeline','缺项统计 · 汇总':'Missing information',
 '计入未明确的补问和主体待核项，跨次差异按名称去重。':'Counts open questions and unverified subjects. Cross-visit differences are grouped by name.',
 '按记录日期整理治疗线索，排除已确认为家属的记录。日期不代表实际给药。':'Uses note dates and excludes confirmed family records. Dates do not establish administration.',
 '支持当前记录':'Supports current record','反驳当前使用':'Disputes current use','待核线索':'Unverified','主体待核':'Subject unverified',
 '方案线索':'Regimen clue','拟用，未确认':'Proposed, unconfirmed','补问回答':'Answer','跨次差异':'Cross-visit differences',
 '核查输入':'Input','无关联证据':'No linked evidence','本轮未记录可回查的关联项。':'No linked evidence was recorded for this run.',
 '仅供人工复核 · 未命中不代表安全':'For manual review. No match does not mean safe.',
 '公开标签查证':'Public label lookup','未审核，独立于规则结论':'Unreviewed. Separate from rule conclusions.',
 '证据网络与移除模拟':'Evidence & simulation','本轮执行记录':'Run details','人工修订':'Manual edit','程序':'Parser','模型':'Model','规则':'Rule',
 '胆道支架':'Biliary stent','发热':'Fever','黄疸':'Jaundice','胰腺癌':'Pancreatic cancer','乏力':'Fatigue','血小板':'Platelets',
 '黄芪':'Astragalus','陈皮':'Tangerine peel','白术':'White atractylodes','丹参':'Danshen','当归':'Dang gui',
 '先补齐组成。':'Confirm missing ingredients first. ','存在不同陈述，请优先回查。':'Prioritize review of conflicting accounts.','工具未完成 · 转人工':'Incomplete check · manual review','模型请求失败，程序结果保留':'Model unavailable. Rule results retained.','图形不可用':'Graphics unavailable','图形上下文中断':'Graphics interrupted','不可用 · 事件列表仍可用':'unavailable · Events still available'
 }
 Object.assign(dictionary,{
  /* v0.27 header, form and table */
  '处方前安全核查':'Pre-prescription safety check','医学资料检索':'Medical search','规则网络':'Rule network','规则网络 ↗':'Rule network ↗','证据工作台':'Evidence workbench','证据工作台 ↗':'Evidence workbench ↗','更多工具 ↗':'More tools ↗','Rp. 核对附单 ↗':'Rp. check sheet ↗',
  '01\u3000录入病历与拟方':'01\u3000Notes and formula','02\u3000风险核查、确认与签核':'02\u3000Risk review, confirmation and sign-off',
  '贴合门诊 10 分钟节奏 · 仅作 HIS 处方前安全预览，请勿输入真实患者信息。':'Fits a 10-minute clinic visit · Pre-HIS safety preview only. Never enter real patient information.',
  '公开演示 · 本地规则与概念检索实时运行，历史病例含 AI 回放。仅限合成病例。':'Public demo · Local rules and concept search run live; historical cases include AI replay. Synthetic cases only.',
  '切换演示病例':'Switch demo case','粘贴整段病历 ／ 拍照 OCR 文本 → 自动分流填入四格':'Paste full notes / OCR text → auto-sort into four boxes','自动分流填入四格':'Auto-sort into four boxes','用 AI 智能分区':'Sort with AI','按关键词自动分流，请核对混合语句及剂量规格。':'Sorted by keywords. Check mixed sentences and dose specifications.',
  '01\u3000当前主诉与症状':'01\u3000Current complaint and symptoms','02\u3000既往史与肿瘤基线':'02\u3000History and cancer baseline','03\u3000在用西药与院外自用':'03\u3000Western drugs and outside use',
  '院外自带中成药 ／ 包装批号核对（选填 · 区分内地国药准字 Z 与香港 HKC）':'Patient-brought patent medicine / package number check (optional · mainland Z code vs Hong Kong HKC)','加入院外自用核对':'Add to outside-use check',
  '04\u3000今日中药拟方（结构化明细表）':'04\u3000Today\u2019s herbal formula (structured table)','＋ 添加药味':'＋ Add herb','自动拆行填表':'Split into rows',
  '药名（自动补全）':'Herb (autocomplete)','炮制规格':'Preparation','单剂量与单位':'Dose and unit','个别煎服法':'Decoction method','操作':'Action',
  '剂型':'Dosage form','汤剂':'Decoction','汤剂＋另冲散剂':'Decoction + separate powder','汤剂＋本院常备成药':'Decoction + hospital patent medicine','散剂':'Powder','颗粒':'Granules','成药':'Patent medicine',
  '每日剂数与频次':'Doses per day and frequency','常规煎法':'Usual decoction','预计疗程（剂 / 天）':'Expected course (doses / days)','浏览公开 CT 教学示例 ↗':'Browse public CT teaching example ↗','重置主病例':'Reset main case','结构化检验录入':'Structured lab entry',
  '仅重试 AI 提取':'Retry AI extraction only','核查单已预览 · 按需追溯':'Review sheet previewed · trace on demand','打开证据工作台 ↗':'Open evidence workbench ↗','← 返回修改病历与拟方':'← Back to edit notes and formula',
  'ORBIT III\u3000 /\u3000 合成演示':'ORBIT III\u3000 /\u3000 SYNTHETIC DEMO','编辑病历 ↗':'Edit notes ↗','ASSESSMENT\u3000/\u3000五项评估':'ASSESSMENT\u3000/\u30005 checks','点选查看证据链 ↗':'Select to trace evidence ↗',
  '▷ 轨迹回放':'▷ Replay trail','Ⅱ\u3000暂停动效':'Ⅱ\u3000Pause animation','▶ 实时核查':'▶ Run live','执行详情与出处 ↗':'Run details and sources ↗','回放展示本轮工具调用顺序，已压缩等待。':'Replay shows this run\u2019s tool order with waiting compressed.',
  '01\u3000/\u3000患者资料':'01\u3000/\u3000Patient','医学知识库':'Medical library','↑ ↓ 切换':'↑ ↓ Navigate','医学资料\u3000 /\u3000 RAG':'Medical references\u3000 /\u3000 RAG','关闭 ×':'Close ×',
  '增强 CT\u3000/\u3000PDAC 教学示例':'Contrast CT\u3000/\u3000PDAC teaching example','独立公开病例，与录入病历无关，不参与核查。':'Independent public case. Unrelated to entered notes and not part of the review.','显示病灶标注':'Show lesion labels','上一层':'Previous slice','定位病灶':'Locate lesion','下一层':'Next slice',
  '轴位 · 层距 1 mm · 窗宽 400 / 窗位 50 · 非诊断用途':'Axial · 1 mm slices · window 400 / level 50 · Not for diagnosis','固定窗显 · 有损压缩 · 可选标注':'Fixed window · lossy compression · optional labels','数据来源':'Data source','专家标注':'Expert annotation','在证据工作台中打开 ↗':'Open in evidence workbench ↗',
  '仅限合成资料。可粘贴整段病历，拟方另起一行以“今日拟方：”开头，系统将自动分流至 01–04 四区并拆行填表。':'Synthetic data only. Paste full notes; start the formula on a new line with “今日拟方：” and it will be sorted into sections 01–04.',
  '当前主诉、危险症状与出现时间':'Current complaint, red-flag symptoms and onset','肿瘤诊断、分期、既往史与近期检验缺口':'Cancer diagnosis, stage, history and recent lab gaps','化疗方案、口服抗凝等伴随西药、患者院外自用草药或保健品':'Chemotherapy, oral anticoagulants and other Western drugs; outside herbs or supplements',
  '输入病人自带中成药名，如 附子理中丸、香砂六君丸':'Enter a patient-brought patent medicine, e.g. Fuzi Lizhong pill','院外自带中成药':'Patient-brought patent medicine','选择包装注册编号':'Select package registration number',
  '快捷录方：贴上整行自动拆行，如 当归 10g、白芍 10g、何首乌 15g、黄药子 6g（冲服）':'Quick entry: paste one line to split it, e.g. 当归 10g、白芍 10g、何首乌 15g','粘贴整行药味自动拆行':'Paste a full line of herbs to split','今日中药拟方表':'Today\u2019s herbal formula table',
  '如 每日 1 剂，分 2 次服':'e.g. 1 dose daily, 2 divided servings','如 水煎服':'e.g. decoct in water','回放步骤':'Replay step','查看执行轨迹':'View execution trail','轴位层号':'Axial slice number','病历原文':'Original notes',
  /* search modal */
  '医学资料 · 本地与概念中转检索':'Medical references · local and concept-routed search','支持繁简中文、药典拉丁名、英文通用名与 AND / OR / NOT 布尔语法。背景自动按统一概念 ID 展开匹配药典与 LiverTox。未命中不代表安全。':'Supports Traditional/Simplified Chinese, pharmacopoeia Latin names, English generic names and AND / OR / NOT. Queries expand via unified concept IDs to match pharmacopoeia and LiverTox. No match does not mean safe.',
  '如：何首乌、黄药子 OR 肝毒性、伊立替康 利伐沙班、何首乌 NOT 首乌藤':'e.g. 何首乌, 黄药子 OR 肝毒性, 伊立替康 利伐沙班, 何首乌 NOT 首乌藤','肝毒性/肝损伤':'Hepatotoxicity / liver injury','胆道梗阻':'Biliary obstruction','⚠ 医学映射红线：':'⚠ Medical mapping red line: ',
  '统一概念 ID 中转层命中：':'Unified concept ID hit: ','（父概念：':' (parent concept: ','（生/制已拆分子ID：':' (raw / processed split sub-IDs: ','未见直接相互作用原文，但命中共同代谢 / 风险通路：':'No direct interaction text found, but a shared metabolic / risk pathway was hit: ',' 均关联 「':' all linked to \u201c','」 通路':'\u201d pathway',
  '一键分查：':'Search separately: ','提示：未命中直接配对不代表临床安全，请分别核对共同代谢通路及伴随诱导剂／抑制剂。':'Note: no direct pair match does not mean clinically safe. Check shared metabolic pathways and concomitant inducers / inhibitors separately.',
  '未命中直接词条（匹配 0 条）· 未命中不代表安全':'No direct entry found (0 matches) · No match does not mean safe','本地词库尚未收录该组合或关键词。建议尝试 OR 放宽检索、核对炮制规格，或查阅现行版《中国药典》与官方说明书。':'This combination or keyword is not in the local library. Try OR to broaden, check preparation specifications, or consult the current Chinese Pharmacopoeia and official labels.',
  '本地快照匹配 ':'Local snapshot matches ',' · 显示前 25 条，可用 AND / NOT 细化':' · showing first 25; refine with AND / NOT','（未命中不代表安全）':' (no match does not mean safe)','服务器循证库补充命中 · ':'Server evidence library extra hits · ',' 段（':' passages (','来源':'Source',
  '首屏 ':'First screen ','计算中':'computing',' · 全程 ':' · total ',
  /* flow & gate */
  '开始安全核查 →':'Run safety check →','请核对 01–04 四区内容与拟方剂量，仅限合成病例':'Check sections 01–04 and the formula doses. Synthetic cases only.','预览白底 Rp. 核对附单（含双签栏） ↗':'Preview white Rp. check sheet (with dual-signature box) ↗','预览 / 列印白底 Rp. 核对附单 ↗':'Preview / print white Rp. check sheet ↗',
  '已留痕高危例外，可生成白底 Rp. 附单':'High-risk exception recorded. Rp. sheet can be generated.','请先当场修方重跑，或于下方勾选高危例外并填写理由':'Fix the formula and rerun, or tick the high-risk exception below and enter a reason.','无 L1 级红灯 · 可复制处方回贴 HIS 或预览附单':'No L1 red light · copy the prescription back to HIS or preview the sheet',
  '解析四分区病历与结构化拟方明细':'Parse four-section notes and structured formula','核查西药 × 院外草药交互与代谢通路（CYP3A4 / P-gp）':'Check Western drug × outside herb interactions and metabolic pathways (CYP3A4 / P-gp)','核查中成药穿透成分、十八反与肝毒叠加风险':'Check patent-medicine ingredient look-through, Eighteen Incompatibilities and additive liver toxicity','穿透中成药成分、十八反与肝毒叠加风险':'Look through patent-medicine ingredients, Eighteen Incompatibilities and additive liver toxicity',
  '核对检验缺口、急症红旗与 L1/L2/L3 风险分层':'Check lab gaps, urgent red flags and L1/L2/L3 risk tiers','等待医师于下方完成 L1 高危确认或当场修方':'Waiting for the clinician to confirm L1 risks below or fix the formula','无 L1 红灯阻断，可复制处方回贴 HIS 或列印 Rp. 附单':'No L1 red light blocking · copy back to HIS or print the Rp. sheet',
  'Harness 自动核查完成 · 命中 ':'Automated harness review done · ',' 项 L1 红灯 / ':' L1 red lights / ',' 项总提示':' total alerts','L1 高危红灯拦截 · 处方前优先复核':'L1 high-risk red light · review before prescribing','常规安全预览 · 未命中 L1 红灯（未命中不代表安全）':'Routine safety preview · no L1 red light (no match does not mean safe)',
  '检验原文摘录 · ':'Lab text excerpts · ',' 项（点击核对采样日期）':' items (click to check sample date)','日期待核':'Date to verify','仅展示记录值，须核对原报告及参考区间。':'Recorded values only. Check the original report and reference ranges.','L1 红灯':'L1 red light','L2 留意':'L2 caution','L3 提示':'L3 note',
  '当场修方：移除黄药子并重跑':'Fix now: remove Huang yao zi and rerun','当场修方：标为制何首乌并重跑':'Fix now: mark as processed He shou wu and rerun','院外自用':'Outside use','[院外自带] ':'[Patient-brought] ','[本院常备] ':'[Hospital stock] ','快速补充确认：':'Quick confirmation: ','补问 ':'Follow-up ','留空':'blank','补问更新':'Follow-up updated','[跳过，待核实]':'[Skip, verify later]','补问跳过 ':'Follow-up skipped ','跳过待核实':'Skipped, to verify',
  '查看完整证据 · 临床规则与循证证据图谱 ▾':'View full evidence · Clinical rules and evidence graph ▾','2D 临床规则与循证证据图谱（规则编号：':'2D clinical rule and evidence graph (rule ID: ',' ｜ 分级：':' | tier: ',
  'CYP3A4 / P-gp 强诱导':'Strong CYP3A4 / P-gp induction','肝毒性 / DILI 风险叠加':'Additive hepatotoxicity / DILI risk','活血药 × 抗凝 / 胃黏膜出血风险':'Blood-activating herbs × anticoagulant / gastric mucosal bleeding risk','胆道梗阻 / 黄疸排查红旗':'Biliary obstruction / jaundice red flag','锁骨上淋巴结排查红旗':'Supraclavicular lymph node red flag','中药配伍 / 毒性列管规则':'Herb compatibility / toxic-drug control rule','临床安全规则核对':'Clinical safety rule check',
  '全局规则网络 ↗':'Global rule network ↗','查看规则网络 ↗':'View rule network ↗','权威原文出处：':'Authoritative source: ',' · 原型规则草案，待执业专科复核':' · Prototype rule draft, pending specialist review','境外权威说明书／指南参考 · 待执业专科复核，不代替内地现行药典':'Overseas authoritative label / guideline reference · pending specialist review · does not replace the current mainland pharmacopoeia','涉及拟方：':'Formula involved: ',
  'L1 高危红灯 · 须当场修方或双签确认（':'L1 high-risk red lights · fix now or dual-sign (',' 项）':' items)','L2 / L3 临床留意与基线排查（':'L2 / L3 clinical cautions and baseline checks (',' 项，与 L1 分级隔离）':' items, separated from L1)',
  '第一关（线上先行预览）· 常规无红灯，零干扰放行':'Gate 1 (online preview) · no red light, pass without friction','当前处方未命中 L1 级高危红灯／超量禁忌，可直接复制纯文本处方回贴 HIS 系统，或列印白底 Rp. 核对附单交药房复核。':'No L1 red light or over-dose contraindication. Copy the plain-text prescription back to HIS, or print the white Rp. check sheet for pharmacy review.',
  '一键复制已修订纯文本处方（回贴 HIS）':'Copy revised plain-text prescription (paste into HIS)','✓ 已复制纯文本处方（可直接粘贴至 HIS）':'✓ Plain-text prescription copied (paste into HIS)','预览 / 列印白底 1 页 Rp. 核对附单 ↗':'Preview / print one-page white Rp. check sheet ↗',
  '第一关（线上先行预览门禁）· 命中 ':'Gate 1 (online preview) · ',' 项 L1 高危红灯，请二选一':' L1 high-risk red lights. Choose one.','本系统仅作 HIS 签名前先行安全预览，不取代医院正式处方与法定 CA 电子签章。':'This system is a pre-signature safety preview only. It does not replace the hospital prescription or legal CA e-signature.',
  '选项 A：返回当场修方并重跑':'Option A: go back, fix the formula and rerun','选项 B：高危例外确认 —— 临床评估后确需保留上述高危项，已告知风险并安排必要检验（仅作安全核查留痕，列印附单将自动印出「执业医师手写双签栏」）':'Option B: confirm high-risk exception — after clinical assessment the above must stay; risks explained and tests arranged (safety-check record only; the printed sheet will include a handwritten dual-signature box)',
  '请填写简短临床理由（如：已嘱停用圣约翰草并加查肝功/胆红素，门诊双签把关）':'Enter a short clinical reason (e.g. told to stop St. John\u2019s wort, liver function / bilirubin added, dual-signed)','复制纯文本处方（回贴 HIS）':'Copy plain-text prescription (paste into HIS)','高危例外确认 · ':'High-risk exception confirmed · ','已留痕高危例外，可生成白底 Rp. 核对附单（附医师双签栏）':'High-risk exception recorded. Rp. check sheet (with dual-signature box) can be generated.','请先当场修方重跑，或勾选选项 B 并填写临床理由':'Fix the formula and rerun, or tick option B and enter a clinical reason.','✓ 已复制纯文本处方':'✓ Plain-text prescription copied',
  '核查执行中…':'Running check…','正在初始化处方前安全核查流水线…':'Initializing the pre-prescription safety pipeline…','跳过动效 ›':'Skip animation ›','调用 AI 提取复核并检索服务器循证库原文':'Run AI extraction review and search server evidence library','关联药典 / FDA / 监管原文并构建 2D 循证图谱':'Link pharmacopoeia / FDA / regulatory text and build the 2D evidence graph',
  '正在扫描 01–04 四区病历原文与结构化拟方表…':'Scanning sections 01–04 and the structured formula table…','已提取 ':'Extracted ',' 项临床事实 · 解析 ':' clinical facts · parsed ',' 味拟方明细':' herb rows','命中 ':'Found ',' 项西药×草药代谢交互：':' Western drug × herb metabolic interactions: ','正在核对 CYP3A4 / P-gp 伴随西药与院外草药交互…':'Checking CYP3A4 / P-gp interactions with Western drugs and outside herbs…',
  '检出 ':'Detected ',' 项中药/复方核对项：':' herb / compound items to check: ','已核查中成药成分穿透、十八反配伍与肝毒风险':'Patent-medicine look-through, Eighteen Incompatibilities and liver-toxicity risk checked','核对检验缺口与临床分层：命中 ':'Lab gaps and clinical tiers checked: ',' 项提示（含急症/出血/缺口分级）':' alerts (urgent / bleeding / gap tiers)','已完成急症红旗与检验基线清点':'Urgent red flags and lab baseline checked',
  '正在实时调用 AI 复核病历并检索服务器循证库':'Running live AI review and searching the server evidence library','AI 核查未完成，保留程序规则结果':'AI review incomplete. Rule results retained.','正在挂载 FDA / 药典 / 监管出处并生成 2D 循证证据图谱…':'Attaching FDA / pharmacopoeia / regulatory sources and building the 2D evidence graph…','请填写病历并确认仅使用合成资料':'Enter notes and confirm synthetic data only',
  '新增候选':'New candidate','状态分歧，待核实':'Status conflict, to verify','复核线索':'Review clue','AI 提取未完成 · 可用显存不足，保留程序结果。':'AI extraction incomplete · not enough free GPU memory · rule results retained.','可用显存不足':'not enough free GPU memory','保留程序结果':'rule results retained','AI 提取未完成':'AI extraction incomplete',
  /* structured table */
  '暂未录入药味，可点击上方「＋ 添加药味」或在快捷录方栏粘贴整行。':'No herbs yet. Click \u201c＋ Add herb\u201d above or paste a full line in quick entry.','请先点击「开始安全核查 →」完成核查再预览 Rp. 附单':'Click \u201cRun safety check →\u201d first, then preview the Rp. sheet.','命中 L1 红灯：请先当场修方重跑，或在第一关勾选高危例外并填写临床理由':'L1 red light: fix the formula and rerun, or tick the high-risk exception at Gate 1 with a clinical reason.',
  '药名':'Herb','味药名':' herb name','本院常备规格':'Hospital stock spec','已选：':'Selected: ','切换规格':'Switch spec',' · 院内/厂家规格切换':' · switch hospital / manufacturer spec','本院拟方默认按本院常备规格核对，不强制手选批准文号。如需核对病人院外自带药，请使用「03 在用西药与院外自用」包装核对。':'Hospital formulas are checked against hospital stock specs by default; approval numbers need not be chosen. To check patient-brought drugs use the package check in \u201c03 Western drugs and outside use\u201d.',
  '（成分：':' (ingredients: ','单剂量':'Dose','单位':'Unit','煎服法':'Method','删除此味药':'Remove this herb','未找到匹配包装编号':'No matching package number found','院外中成药更新':'Outside patent medicine updated','新增院外中成药 ':'Added outside patent medicine ','拟方更新':'Formula updated',
  '常规':'Usual','未选（未标生/制）':'Not chosen (raw / processed unmarked)','生品':'Raw','制品/炙品':'Processed / honey-fried','麸炒':'Bran-fried','盐炙':'Salt-fried','蜜炙':'Honey-fried','姜制':'Ginger-processed','法制':'Method-processed','本院常备':'Hospital stock','常规同煎':'Decoct together','先煎':'Decoct first','久煎':'Decoct long','后下':'Add later','包煎':'Wrap-decoct','冲服（日2次）':'Infuse (twice daily)','冲服/吞服':'Infuse / swallow','冲服':'Infuse','另炖':'Stew separately','毫克':'mg','（散剂冲服）':' (powder, infuse)',
  '每日 1 剂，分 2 次服':'1 dose daily, 2 divided servings','水煎服':'Decoct in water','核心门诊演示病例':'Core clinic demo cases','开发测试集（折叠收纳）':'Development test set (collapsed)','基础方':'Base formula','请检查病历内容':'Check the notes','已自动分流至 01–04 四区，请核对药名与剂量并确认合成资料':'Sorted into sections 01–04. Check herb names and doses and confirm synthetic data.','正在按原文整理四区':'Sorting the four sections from the original text','AI 分区未完成，请核对原文与四格':'AI sorting incomplete. Check the original text and the four boxes.','病历不能为空':'Notes cannot be empty','AI 已分区 · 请核对原句与拟方表':'AI sorted · check original lines and the formula table','本次执行轨迹':'This run\u2019s trail',
 '识别图片文字':'Read image text','选择合成病历图片':'Choose a synthetic note image','仅限合成图片，逐行转录后请对照原图核对。':'Synthetic images only. Check the transcription against the original.',
 '正在逐行转录，请稍候…':'Transcribing lines, please wait…','请选择 5 MB 以内的合成病历图片':'Choose a synthetic note image under 5 MB',
 '图片识别未完成，请人工录入或核对原文':'Image reading failed. Enter manually or check the original text.',
 '未修改字词。请对照原图核对后点「自动分流填入四格」。':'No words changed. Check against the original, then click “Auto-sort into four boxes”.',
 '低置信度':'Low confidence','行，需重点核对：':' lines need close review:','图片已转录 · 请核对原文再分流':'Image transcribed · check the original before sorting',
 '共识别':'Recognized','行，超过单次上限 20 行，已保留前 20 行；请精简图片或手工补录其余内容。':'lines, over the 20-line limit; kept the first 20. Simplify the image or enter the rest manually.',
 '图片类型：':'Image type: ','检验单／报告单（建议仅转录留档，不自动填方）':'lab / report sheet (transcribe only, do not auto-sort)','病历／便签（可分流填入四格）':'notes / slip (can be sorted into four boxes)','待人工判断':'review manually',
 '；预清洗将忽略 ':' ; preclean will skip ',' 行页眉／水印／合成声明。':' header / watermark / synthetic lines.',
 '行，超过单次上限 20 行，已保留前 20 行；表格类图片建议仅转录留档，勿自动填方。':'lines, over the 20-line limit; kept the first 20. Table-type images are for transcription only, do not auto-sort.','行，超过单次上限 20 行，已保留前 20 行，可能漏掉末尾拟方；请精简图片或手工补录其余内容。':'lines, over the 20-line limit; kept the first 20 and the final formula may be missed. Simplify the image or enter the rest manually.',
 '检测到检验单／报告单类内容，建议仅逐行转录留档，不自动填入四格，以免检验数值灌入「01 主诉症状」。':'Lab / report sheet detected. Transcribe only; do not auto-sort so numeric values do not flood section 01.','仍要强制分流填入四格':'Force sort into four boxes anyway','检验／报告类内容 · 建议仅转录留档':'Lab / report content · transcribe only',
 '已分流 ':'Sorted ',' 行 · 已忽略 ':' lines · skipped ',' 行页眉／水印／合成声明；请核对四格内容与原句。':' header / watermark / synthetic lines. Check the four boxes against the original.','撤销分流 · 回到原文':'Undo sort · back to original','已回到转录原文，可修改后重新分流':'Back to transcribed text. Edit and sort again.',
 '先过滤页眉/水印，再按小节与关键词分流；请核对混合语句及剂量规格。':'Filters headers/watermarks, then routes by section and keywords. Check mixed sentences and dose specifications.',
  '已识别到合成／测试声明，可作为合成资料继续。':'Synthetic / test marker found. You may continue with synthetic data.','未识别到「合成／测试」声明，请核对是否传错图、切勿上传真实患者资料；确认无误后方可分流填入四格。':'No “synthetic / test” marker found. Check that you did not upload the wrong image or real patient data. Confirm before sorting into four boxes.','我已核对原图，确认这是合成测试资料、未上传真实患者信息':'I have checked the original and confirm this is synthetic test data, with no real patient information','图片已转录 · 需确认合成资料后再分流':'Image transcribed · confirm synthetic data before sorting','已确认合成资料 · 可点「自动分流填入四格」':'Synthetic data confirmed · click “Auto-sort into four boxes”','未识别到合成声明 · 请核对并确认后再分流':'No synthetic marker found · check and confirm before sorting','优先 AI 按语义分区，不可用时自动回退本地规则；先过滤页眉/水印，请核对混合语句及剂量规格。':'AI semantic sorting first, auto-falls back to local rules if unavailable; filters headers/watermarks. Check mixed sentences and dose specifications.','正在智能分区…':'Sorting with AI…','AI 分区暂不可用 · 已按本地规则分流，请核对四格':'AI sorting unavailable · fell back to local rules. Check the four boxes.','已逐行转录 ':'Transcribed ',' 行，':' lines, ',
  /* herbs and drugs in cards */
  '何首乌':'He shou wu (Polygonum multiflorum)','生何首乌':'Raw He shou wu','制何首乌':'Processed He shou wu','首乌藤':'Shou wu teng (stem)','黄药子':'Huang yao zi (Dioscorea bulbifera)','甘草':'Licorice','炙甘草':'Honey-fried licorice','海藻':'Sargassum','党参':'Dang shen (Codonopsis)','川芎':'Chuan xiong','白芍':'Bai shao','川乌':'Chuan wu (aconite)','草乌':'Cao wu (aconite)','附子':'Fuzi (aconite)','半夏':'Ban xia (Pinellia)','生半夏':'Raw Ban xia','藜芦':'Li lu (Veratrum)','圣约翰草':'St. John\u2019s wort','三七':'San qi','土三七':'Tu san qi','人参':'Ginseng','丹参':'Dan shen','华法林':'Warfarin','阿哌沙班':'Apixaban','达比加群':'Dabigatran','依诺肝素':'Enoxaparin','氯吡格雷':'Clopidogrel','阿司匹林':'Aspirin','利伐沙班':'Rivaroxaban','伊立替康':'Irinotecan','胃炎':'Gastritis',
  /* risk cards from agent.js */
  '强肝毒高危复核':'high-risk liver-toxicity review','黄药子 · 肝损伤高危复核':'Huang yao zi · high-risk liver injury review','叠加黄药子强肝毒':'additive Huang yao zi liver toxicity','未标生/制炮制规格':'raw / processed not specified','伴疑似胆道梗阻线索':'with suspected biliary obstruction clues','预计疗程 ':'expected course ',' 剂':' doses',
  '刻意/未标注生品或制品，生何首乌肝损伤风险显著高于制何首乌；':'Raw or processed form is not marked; raw He shou wu carries a much higher liver-injury risk than processed. ','长疗程（':'Long course (',' 剂）累积肝损风险升高；':' doses) raises cumulative liver-injury risk. ','与黄药子联用存在双重强肝毒叠加风险；':'Combining with Huang yao zi stacks two strong hepatotoxins. ','患者存在瘙痒/黄疸且缺失近期肝功，须先排除胆道梗阻并核查肝功/胆红素。':'The patient has pruritus / jaundice and no recent liver function; exclude biliary obstruction and check liver function / bilirubin first.',
  '散剂直服':'powder taken directly','叠加何首乌双重肝毒':'stacked with He shou wu liver toxicity','疑似胆道梗阻基线':'suspected biliary obstruction baseline','黄药子散剂冲服吸收快、肝毒性负荷更高；':'Huang yao zi powder is absorbed quickly and carries a higher liver-toxicity load. ','与何首乌／疑似胆道梗阻叠加属 L1 级高危红灯，请优先修方剔除或按院内流程双签确认，并监测肝功能与胆红素。':'Combined with He shou wu or suspected biliary obstruction this is an L1 red light. Prefer removing it, or dual-sign per hospital process, and monitor liver function and bilirubin.','核对药材、剂量、疗程、肝肾功能及其他用药。不能仅凭散剂认定禁用。':'Check the herb, dose, course, liver / kidney function and other drugs. Powder form alone does not establish a ban.',
  '併用抗凝药（':'with anticoagulants (','既往胃炎消化道黏膜基线':'prior gastritis mucosal baseline',' · 出血风险留意（':' · bleeding risk caution (','当归、川芎等活血养血药味':'Blood-activating herbs such as Dang gui and Chuan xiong ','，临床需留意牙龈/皮下瘀斑及消化道出血征兆（如黑便）。此为 ':'; watch for gum / skin bruising and GI bleeding signs (e.g. black stool). This is an ',' 分级提醒，不与 L1 红灯混同，原型草案待专科复核。':' tier caution, separate from L1 red lights. Prototype draft pending specialist review.','出血风险留意':'bleeding risk caution',
  '拟方待确认':'Formula to confirm','配伍复核':'compatibility review','肝损伤风险复核':'liver-injury risk review','列管品种复核':'controlled-item review','请先核对炮制规格、成分及同方关系。':'Check preparation specs, ingredients and co-prescribed herbs first. ','同名成分重复 · ':'Duplicate ingredient · ','核对各来源、总量和实际使用时间。名称重合不能判定超量。':'Check each source, total amount and actual timing. A name overlap does not establish an overdose.','中成药身份待核':'Patent medicine identity to verify',' · 说明书复核':' · label review','厂家产品资料':'Manufacturer product information',
  '地方监管通知':'Local regulatory notice','管理品种目录':'Controlled-item list','地方配伍参考':'Local compatibility reference','毒性中药品种':'Toxic herb items','甘草 配伍':'Licorice compatibility','乌头 配伍':'Aconite compatibility','藜芦 配伍':'Veratrum compatibility','何首乌 肝损伤':'He shou wu liver injury',
  '美国 CAMPTOSAR 说明书 · §7.2':'US CAMPTOSAR label · §7.2','美国 XARELTO 说明书 · §7.3':'US XARELTO label · §7.3','香港卫生署 · 黄药子 · 使用注意':'Hong Kong DH · Huang yao zi · precautions','美国癌症协会 · 症状参考':'American Cancer Society · symptom reference','英国 NICE NG12 · 颈部肿块评估参考':'UK NICE NG12 · neck lump assessment reference','湖南省药监局 · 湘药监函〔2024〕108号':'Hunan MPA · Xiangyaojianhan [2024] No. 108','国务院令第23号 · 毒性药品管理品种':'State Council Order No. 23 · toxic drug list','北京药监局 · 附录 III 十八反注释 1':'Beijing MPA · Appendix III Eighteen Incompatibilities note 1','北京药监局 · 附录 III 十八反注释 2':'Beijing MPA · Appendix III Eighteen Incompatibilities note 2','北京药监局 · 附录 III 十八反注释 3':'Beijing MPA · Appendix III Eighteen Incompatibilities note 3',
  /* chips and evidence */
  '本次处理记录 · ':'This run\u2019s log · ',' 条 · 点击高亮条目查看依据':' entries · click a highlighted entry for evidence','拟方 · ':'Formula · ','读取第 ':'Reading slice ',' 层…':'…','影像暂不可用':'Imaging unavailable','回放 · +':'Replay · +','病历原文 · ':'Original notes · ','正在提取病历线索':'Extracting findings','核查未完成 · 请人工复核':'Review incomplete · manual review needed','AI 核查未完成，请人工复核':'AI review incomplete · manual review needed',
  '已读取 ':'Read ',' 条就诊记录 · 快速提取 ':' visit notes · quick extraction ',' 条候选线索':' candidate clues','快速提取':'Quick extraction','已有线索':'Existing clues','规则核查 · ':'Rule check · ',' 项 · 请由医师确认':' items · clinician to confirm',
  '推理服务正忙':'Inference service busy','推理连接中断':'Inference connection lost','请求暂时失败':'Request failed temporarily','准备重试 · ':'Preparing retry · ',' · 自动重试 1/1':' · auto retry 1/1','重新提取病历线索':'Re-extract findings','模型候选':'Model candidates','复核候选':'Review candidates','重新核对规则 · ':'Rechecking rules · ',' 条提醒':' alerts','部分完成 · 请人工复核':'Partial · manual review needed','AI 复核完成 · 检索未重跑':'AI review done · retrieval not rerun','医学资料已返回 · 等待核对相关性':'References returned · checking relevance','医学资料预检索未完成':'Reference prefetch incomplete','Guard 复核 · ':'Guard review · ','候选线索':'candidate clues','更新结果 · ':'Updated results · ',
  '固定主题排序':'Fixed topic ranking','无当前药物或拟方检索词 · 未运行资料检索':'No current drug or formula query · retrieval not run','手动检索资料 ↗':'Search references manually ↗','未完成，需人工核验':'incomplete, manual verification needed','转人工核验':'Refer for manual verification',' · 仅关键词检索':' · keyword-only search','向量检索未使用 · 本次仅关键词检索':'Vector search not used · keyword-only search','第 ':'Run ',' 次核查 · ':' · ',' 步':' steps','检索原文 · ':'Source passages · ',' 条 ↗':' ↗','正在核对各条风险的来源':'Checking sources for each risk','部分风险检索未完成，可在对应卡片重试':'Some risk retrievals incomplete. Retry on the relevant card.','部分完成 · ':'Partial · ','AI 提取':'AI extraction','主题排序':'topic ranking','医学检索':'medical search','核查完成 · 仅关键词检索':'Review done · keyword-only search','执行完成 · 已检索 ':'Run complete · searched ','规则与 AI 完成 · 无药物检索词':'Rules and AI done · no drug query','▷ 恢复动效':'▷ Resume animation','Ⅱ 暂停动效':'Ⅱ Pause animation',
  'WebGL2 不可用 · 事件列表仍可用':'WebGL2 unavailable · event list still works','WEBGL  3D\u3000·\u3000拖动旋转':'WEBGL  3D\u3000·\u3000drag to rotate','\u3000 /\u3000 评估溯源':'\u3000 /\u3000 Evidence trace',' 规则路径 ↗':' rule path ↗','返回粒子环 ×':'Back to orbit ×','01\u3000原始证据':'01\u3000Source evidence','02\u3000核查过程':'02\u3000Checks','03\u3000评估与依据':'03\u3000Findings and sources',' · 人工修订':' · manual edit','影像原句':'Imaging text','用药暴露':'Drug exposure','复诊录入 · 人工核对':'Follow-up entry · manual check','跨次差异 ':'Cross-visit differences ','规则 ':'Rule ','引用':'Citations','规则来源':'Rule source','公开标签查证 · ':'Public label lookup · ',' 条':' items','证据网络与移除模拟 ↗':'Evidence network and removal simulation ↗','本轮执行记录 ↗':'This run\u2019s details ↗','病历':'Notes','拟方':'Formula','事实':'Facts','证据':'Evidence','结果':'Results','补问':'Follow-up','轨迹':'Trail','复核':'Review','全部':'All','复诊操作':'Follow-up actions',' 项提醒':' alerts',' · 就诊原文':' · original note','填写病历 ↗':'Enter notes ↗','打开医学知识库 ↗':'Open medical library ↗','待补问 ':'Follow-up ',' 项 · ':' items · ','计算与规则 · ':'Calculations and rules · ',' 条查证':' label checks',' 条记录\u3000·\u3000':' notes\u3000·\u3000',' 项候选':' candidates','核对拟方、原文与提取结果。':'Check the formula, source text and extraction.','离线回放 · 检索已停用':'Offline replay · search disabled',
  '规则核验':'Rule check','核查摘要':'Review summary',
  /* atlas dialog */
  '知识与规则网络':'Knowledge and rule network','全局关系':'Global','本次核查':'This review','搜索药名、机制或规则 ID':'Search drug, mechanism or rule ID','搜索规则网络':'Search rule network','复位':'Reset','拖动旋转，滚轮缩放，点击节点':'Drag to rotate, scroll to zoom, click a node','拉远':'Zoom out','恢复默认距离':'Reset zoom','拉近':'Zoom in','评估':'Assessment','机制':'Mechanism','本次证据':'This run\u2019s evidence','执行':'Run','只查合成病例 · 机制不推导禁忌 · 未收录不等于安全':'Synthetic cases only · mechanisms do not imply contraindications · not listed does not mean safe','模拟移除证据':'Simulate evidence removal','模拟移除':'Simulate removal','全局规则网络':'Global rule network',
  '拖动旋转\u3000 /\u3000 滚轮缩放\u3000 /\u3000 点击节点查看来源':'Drag to rotate\u3000 /\u3000 scroll to zoom\u3000 /\u3000 click a node for its source','本轮输入与已执行核查':'This run\u2019s input and executed checks','全局结构':'Global structure','开放标签索引':'Open label index','从证据到评估':'From evidence to assessment','标签查证规则':'Label lookup rules','本次证据与核查':'This run\u2019s evidence and checks','评估与规则':'Assessments and rules','本轮工具记录':'This run\u2019s tool log','直接关系':'Direct links','查证草案待专业审核':'lookup draft pending professional review','病例匹配 ':'Case matches ',' 条标签线索。仅反映记录与拟方中出现的名称，需核对主体、时间、剂型及原文。':' label clues. They only reflect names appearing in notes and formula; check subject, timing, dosage form and source text.','打开来源 ↗':'Open source ↗','定位病例原句 ↗':'Locate source sentence ↗','查看规则配置 ↗':'View rule configuration ↗','公式与录入依据 ↗':'Formula and entry basis ↗','仅看本项路径':'Show this path only','返回 ':'Back to ',' 评估 ↗':' assessment ↗','均有当前线索':'both have current clues','HL7 PDDI · 情境补查草案':'HL7 PDDI · context follow-up draft','定位原文…':'Locating source text…','本地标签快照不可用或校验失败。请核对来源与版本。':'Local label snapshot unavailable or failed verification. Check source and version.','仅模拟移除 ':'Simulated removal only ','保留补问与拟方，原始图谱和核查单不变。':'Follow-up answers and formula are kept; the original graph and review sheet are unchanged.','五项评估摘要与查证状态未变化。':'The five assessment summaries and lookup status are unchanged.','无此查证线索':'no such lookup clue',
  ' 条主规则':' primary rules',' 条条件规则':' conditional rules',' 条标签查证':' label checks',' 条机制关系':' mechanism links',' 节点':' nodes',' 关系':' links','药物实体':'Drug entities','五项评估':'5 checks','文献来源':'Literature sources','病例证据':'Case evidence','执行轨迹':'Run trail',
  '强肝毒叠加：':'additive hepatotoxicity: ',
  '未标生制/长疗程':'raw/processed unmarked / long course',
  '未标生制':'raw/processed unmarked',
  '长疗程':'long course',
  '避忌药味：':'Avoid: ',
  '必查检验：':'Required labs: ',
  '安全原则：':'Safety principle: ',
  '强诱导 CYP3A4/P-gp，避免与':'strong CYP3A4/P-gp inducer; avoid with ',
  '强诱导 CYP3A4/P-gp, 避免与':'strong CYP3A4/P-gp inducer; avoid with ',
  '合用':' co-use',
  '优先补查肝功能（ALT/AST）及总胆红素（TBIL），并结合瘙痒／颈部肿大评估胆道梗阻与淋巴结。':'Prioritize liver function (ALT/AST) and total bilirubin (TBIL), and assess pruritus / neck swelling for biliary obstruction and lymph nodes.',
  '本系统仅作处方前风险拦截，不自动推荐替代中药方剂；高危红灯须当场修方或双签留痕，未命中不代表安全。':'Pre-prescription risk screening only; no substitute formula is recommended. Fix L1 red lights or dual-sign; no match does not mean safe.',
  '安全原则：本系统仅作处方前风险预览，候选方为规则辅助草稿、须医师逐味确认并签核，不自动开方、不取代 HIS 正式处方与法定 CA 电子签章；高危红灯须当场修方或双签留痕，未命中不代表安全。':'Safety principle: pre-prescription risk preview only. Candidate formulas are rule-based drafts requiring per-herb clinician confirmation and sign-off; the system never prescribes automatically or replaces the official HIS prescription / statutory CA e-signature. Fix L1 red lights or dual-sign; no match does not mean safe.',
  '自动拟候选方':'Draft candidate formula','规则辅助草稿':'Rule-based draft','采纳已勾选药味填入 04 拟方表':'Adopt checked herbs into section 04','全选/全不选':'Select / deselect all','已规避：':'Excluded:','第二关 · 执业医师确认与签核':'Gate 2 · Clinician confirmation and sign-off','执业医师签名：':'Clinician signature:','签核日期：':'Sign-off date:','签核时自动生成':'Generated on sign-off','我已逐味核对 04 拟方的药名、炮制、剂量与煎服法，知悉上述风险提示，确认对本处方承担执业医师责任':'I have verified each herb, preparation, dose and decoction in section 04, acknowledged the risk alerts, and accept clinician responsibility for this prescription','✓ 医师签核完成 · 可复制处方回贴 HIS 或列印 Rp. 附单':'✓ Signed off · may copy back to HIS or print the Rp. sheet','待医师签名并勾选责任确认后方可输出处方':'Clinician signature and responsibility confirmation required before output','请先完成第二关医师签名与责任确认后方可输出处方':'Complete Gate 2 clinician signature and confirmation before output','请先完成第二关医师签名与责任确认再预览 Rp. 附单':'Complete Gate 2 clinician signature and confirmation before previewing the Rp. sheet','已签核 · 可复制处方回贴 HIS 或列印 Rp. 附单':'Signed off · may copy back to HIS or print the Rp. sheet','已留痕高危例外并签核，可生成白底 Rp. 核对附单（附医师双签栏）':'High-risk exception recorded and signed off · Rp. sheet with dual-signature box available','请完成第二关医师签名与责任确认':'Complete Gate 2 clinician signature and confirmation','当前暂无可生成的候选方，请核对 01–03 病历或直接录入拟方。':'No candidate formula available; check sections 01–03 or enter the formula manually.','自动拟候选方 · 规则辅助草稿':'Candidate formula · rule-based draft','按 01–03 病历与当前已命中的风险信号生成，逐味附依据、主动剔除禁忌药味。候选方不构成处方建议，须医师逐味勾选确认、修改或否决后采纳，并由执业医师签核。':'Generated from sections 01–03 and active risk signals, with a per-herb rationale and contraindicated herbs removed. This is not a prescription recommendation; the clinician must confirm, edit or reject each herb and sign off.',
  '自动拟候选方 · 规则辅助草稿（可溯源）':'Candidate formula · traceable rule-based draft','按 01–03 病历与当前已命中的风险信号生成，逐味附依据、主动剔除禁忌药味，并给出可追溯的来源原文与规避理由。候选方不构成处方建议，须医师逐味确认并签核。':'Generated from sections 01–03 and active risk signals, with per-herb rationale, contraindicated herbs removed, and traceable source lines and exclusion reasons. Not a prescription recommendation; clinician confirmation and sign-off required.','为什么出这个方：命中病历原文，匹配规则模板「':'Why this formula: matched case text, template ','为什么出这个方：默认模板（未命中证型关键词）':'Why this formula: default template (no syndrome keyword matched)','（命中词：':' (matched: ','逐味依据：':'Per-herb rationale: ','逐味依据（采纳草稿快照）：':'Per-herb rationale (adopted draft snapshot): ',' 味 · 规避了什么、为什么：':' herbs · excluded herbs and why: ','医师后续调整（相对采纳草稿，共 ':'Post-adoption clinician edits (vs adopted draft, ',' 处）：':' changes): ','当前 04 拟方与采纳草稿一致（':'Current section 04 matches the adopted draft (',' 味，未再改动）。':' herbs, unmodified).','规避了什么、为什么：':'Excluded herbs and why: ','依据：':'Evidence: ','关联规则：':'Rule: ','候选方溯源 · ':'Candidate trace · ','候选方采纳 · ':'Candidate adopted · ','味 · 已规避 ':' herbs · excluded ','味（可溯源）':' herbs (traceable)','（可溯源）':' (traceable)','已采纳候选草稿 ':'Adopted candidate draft · ',' 味 · 溯源已留存，请核对并签核':' herbs · trace recorded. Verify and sign off','01 主诉症状':'01 Chief complaint','02 既往史与基线':'02 History & baseline','03 在用西药':'03 Current western drugs',
  '原文风险标注 · 共 ':'Source risk annotation · ',' 处重点已标色（红=高危红灯 L1、橙=临床留意 L2、蓝=提示 L3），点击色块查看可能造成什么':' highlights (red = L1 high risk, orange = L2 caution, blue = L3 note). Click a highlight to see what it may cause','点击查看风险提示':'Click to view risk alerts','点击查看可能造成什么':'Click to see what this may cause','风险提示与来源依据':'Risk alerts and evidence','原文片段：':'Source excerpt: ','状态：':'State: ','这句话命中了 1 条规则提醒，可能造成以下影响：':'This text matched 1 rule alert. Possible impact: ','这句话涉及 ':'This text involves ',' 条规则提醒，可能造成的影响如下：':' rule alerts. Possible impacts: ','依据来源：':'Source: ','查看完整原文与出处 ↗':'Full source and citation ↗','查看证据链 ↗':'View evidence chain ↗','当前规则核查未在原文定位到可标注的重点片段。':'No highlightable source spans were located by current rules.','提示：带色块的重点片段可直接点击查看可能造成什么。':'Tip: click highlighted spans to see what they may cause.','高危红灯':' high risk','临床留意':' caution',
  '规则随附 · ':'Rule-attached · ',
  '规则随附':'Rule-attached',
  '查看原文 ↗':'View source ↗',
  '查看原文':'View source',
  '追问':'Ask',
  '正在使用（近4周内）':'Currently using (within 4 weeks)',
  '曾用，已停用>4周':'Used before, stopped >4 weeks',
  '曾用, 已停用>4周':'Used before, stopped >4 weeks',
  '确认未使用':'Confirmed not using',
  '暂不清楚':'Not sure',
  '正在规律服用':'Taking regularly',
  '近期已停用':'Recently stopped',
  '确认未服用':'Confirmed not taking',
  '有近期肝功报告，待补充':'Recent LFT report available, to add',
  '确认近期未查肝功/胆红素':'Confirmed no recent LFT / bilirubin',
  '病例核对 · 本地检查':'Case check · local check',
  '可补充，请编辑拟方':'Can add — edit formula',
  '自由文本':'Free text',
  '实体待核':'Entity to verify',
  '实体 待核':'Entity to verify',
  '待核':'to verify',
  '待核实':'to verify',
  '与既有记录需要核对':' needs checking against existing records',
  '日期缺失':' date missing',
  '补查':'follow-up check',
  'Alves 等':'Alves et al.',
  '处方前优先复核':'priority review before prescribing',
  '强肝毒叠加':'additive hepatotoxicity',
  '利伐沙班与圣约翰草 · 避免合用':'Rivaroxaban & St. John’s wort · avoid co-use',
  '利伐沙班与圣约翰草 · 时间待核':'Rivaroxaban & St. John’s wort · timing to verify',
  '圣约翰草强诱导 CYP3A4 / P-gp，可能降低利伐沙班暴露致抗凝失效（血栓高危）。请核实实际用药并交处方医师复核，勿自行停药。':'St. John’s wort strongly induces CYP3A4 / P-gp and may lower rivaroxaban exposure, risking anticoagulation failure (high thrombosis risk). Verify actual use with the prescriber; do not stop on your own.',
  '核对双方实际用药、否认或停用记录，不能据此认定合用。':'Verify actual use, denial, or stop dates for both. Co-use cannot be assumed from this note alone.',
  '请核对利伐沙班是否仍在使用及末次用药时间':'Please verify whether rivaroxaban is still in use and the last dose time',
  '缺失关键检验 · 待核对肝功与胆红素':'Missing key labs · verify LFT and bilirubin',
  '近期缺失肝功能（ALT/AST）与总胆红素（TBIL）报告，请先核查原报告后再评估肝毒风险，未自动判定正常。':'No recent liver function (ALT/AST) or total bilirubin (TBIL) report. Check the original report before assessing hepatotoxicity; normal results are not assumed.',
  '皮肤瘙痒 · 急症与红旗排查':'Pruritus · urgent / red-flag check',
  '提示排查胰腺癌合并胆道梗阻／黄疸风险，优先核查总胆红素与肝功能。单凭瘙痒不能单独确诊梗阻。':'Check for pancreatic cancer with biliary obstruction / jaundice risk; prioritize total bilirubin and LFT. Pruritus alone does not confirm obstruction.',
  '颈部肿大 · 急症与红旗排查':'Neck swelling · urgent / red-flag check',
  '提示排查锁骨上淋巴结转移或局部病变，核实部位、持续时间及既有影像检查，交专科评估，不自动推断转移。':'Check for supraclavicular lymph node metastasis or local lesion. Verify site, duration and prior imaging for specialist review; metastasis is not inferred.',
  '皮肤瘙痒':'Pruritus',
  '颈部肿大':'Neck swelling',
  '急症与红旗排查':'urgent / red-flag check',
  '活血中药併用口服抗凝药与胃炎基线 · 临床出血留意':'Blood-activating herbs with oral anticoagulants & gastritis · bleeding caution',
  '临床活血药併用抗凝/胃炎出血风险核对草案':'Draft check for blood-activating herbs with anticoagulant / gastritis bleeding risk',
  '拖动旋转，滚轮缩放，点击节点':'Drag to rotate, scroll to zoom, click a node',
  '与':' & ',
  '量':'Qty',
  '剂':'doses',
  '生/制':'raw/processed',
  '及':' and ',
  '不代表安全':' does not mean safe',
  '淋巴结':'lymph nodes',
  '评估':'assess ',
  '循证 · ':'Evidence · ',
  '肝损伤':'liver injury',
  '混合检索':'hybrid search',
  '仅关键词':'keyword only',
  '本地快照':'local snapshot',
  '检索未完成':'retrieval incomplete',
  '未命中动态资料':'no dynamic evidence found',
  '标签索引 · 请核对编号':'Label index · verify ID',
  '仅有导读 · 请核对出处':'Guide only · verify source',
  '规则出处 · ':'Rule source · ',
  '待核对实物':'verify product',
  '证据不足':'insufficient evidence',
  '正在查找本条依据…':'Looking up evidence…',
  '正在重试…':'Retrying…',
  '原文与出处':'Sources and excerpts',
  '就这条提醒追问':'Ask about this alert',
  '收起':'Hide',
  '查原句':'Find quote',
  '为什么提示？':'Why flagged?',
  '证据有多强？':'How strong is the evidence?',
  '还需核实什么？':'What else needs checking?',
  '本地资料检查':'Local data check'
  })
 for(const [en,zh] of Object.entries(book.publicRules.names))dictionary[zh]??=en==='st. john\'s wort'?'St. John’s wort':en[0].toUpperCase()+en.slice(1)
 const pattern=new RegExp(Object.keys(dictionary).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g')
 function translate(s){
   if(!/[一-鿿]/.test(s))return s
   if(Object.prototype.hasOwnProperty.call(dictionary,s.trim()))return s.replace(s.trim(),dictionary[s.trim()])
   return s.split(/(「[^」]*」)/g).map(t=>t.startsWith('「')?t:t
     .replace(/(\d+) 条记录/g,(_,n)=>n+' note'+(n==='1'?'':'s')).replace(/(\d+) 项候选/g,(_,n)=>n+' candidate'+(n==='1'?'':'s'))
     .replace(/(\d+) 项待明确/g,'Open: $1').replace(/(\d+) 项主动补问/g,'Questions: $1').replace(/(\d+) 项补问/g,'Questions: $1')
     .replace(/(\d+) 项主体待核/g,'Subjects: $1').replace(/(\d+) 项跨次差异/g,'Differences: $1')
     .replace(/(\d+) 项提醒/g,'Alerts: $1').replace(/(\d+) 条查证/g,(_,n)=>n+' label check'+(n==='1'?'':'s'))
     .replace(/(\d+) 条(?!标签线索|主规则|条件规则|标签查证|机制关系)/g,'$1 results').replace(/(\d+)岁/g,'Age $1')
     .replace(/检索到 (\d+) 段原文/g,(_,n)=>n+' source passage'+(n==='1'?'':'s')+' found').replace(/[、,]\s*(\d+) 条导读/g,', $1 guide(s)').replace(/第(\d+)味药名/g,'Herb #$1 name').replace(/(.+?)(炮制规格|单剂量|单位|煎服法)$/g,(_,h,f)=>h+' '+({炮制规格:'preparation',单剂量:'dose',单位:'unit',煎服法:'method'}[f])).replace(pattern,k=>dictionary[k]).replace(/[，、]/g,', ')).join('')
 }
 const originals=new WeakMap()
  const atlasDialog=document.getElementById('atlas')
 let english=false
 try{english=localStorage.getItem(key)==='en'}catch{}
 const observer=new MutationObserver(changes=>{
   for(const c of changes){
     if(c.type==='attributes')render(c.target)
     else for(const n of c.addedNodes)render(n)
   }
 })
 function render(n){
   if(n.nodeType===3){
     if(!n.parentElement||n.parentElement.closest('style,.seal,.record span,.sourceLink,#orb-language')||(n.parentElement.closest('.quote')&&!n.parentElement.closest('#orb-detail17')))return
     if(!originals.has(n))originals.set(n,n.data)
     const s=originals.get(n),value=english?translate(s):s
     if(n.data!==value)n.data=value
     return
   }
   if(n.nodeType===1){
     if(n.matches('svg,style,#orb-language'))return
     for(const attr of ['aria-label','data-note','title','placeholder']){
       if(!n.hasAttribute(attr))continue
       const memo=originals.get(n)||{}
       const v=n.getAttribute(attr)
       if(!memo[attr]||v!==memo[attr].shown)memo[attr]={original:v}
       const entry=memo[attr]
       entry.shown=english?translate(entry.original):entry.original
       originals.set(n,memo)
       if(entry.shown!==v)n.setAttribute(attr,entry.shown)
     }
   }
   if(n.tagName==='CANVAS')return
   for(const child of n.childNodes)render(child)
 }
 function apply(){
   host.lang=english?'en':'zh-CN'
   toggle.textContent=english?'中文':'EN'
   toggle.title=english?'切换到中文':'Switch to English'
   toggle.setAttribute('aria-label',toggle.title)
   root.querySelector('.avatar').textContent=english?'MD':'医'
   render(root)
   if(atlasDialog)render(atlasDialog)
 }
 toggle.onclick=()=>{
   english=!english
   try{localStorage.setItem(key,english?'en':'zh-CN')}catch{}
   apply()
 }
 apply()
 observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['title','aria-label','data-note','placeholder']})
  if(atlasDialog)observer.observe(atlasDialog,{subtree:true,childList:true,attributes:true,attributeFilter:['title','aria-label','placeholder']})
  window.orbitT=s=>english?translate(s):s
}

const orbit=(()=>{
const host=document.getElementById('orbit'),root=host.attachShadow({mode:'open'})
root.append(document.getElementById('orbitTemplate').content.cloneNode(true))
const $=id=>root.getElementById('orb-'+id), field=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let visible=true
new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(host)
const icons=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M5 5V19M10 6H21M10 12H17M10 18H19','M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15','M5 4h14v16H5zM8 8h8M8 12h8M8 16h5','M3 12a9 9 0 1 0 2-6M3 2v6h6']
icons.forEach((path,i)=>{let b=document.createElement('button');b.title=['证据网络','就诊时间轴','医学资料','核查摘要','完整工作台'][i];b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="'+path+'"/></svg>';b.onclick=()=>[()=>layout(0),()=>layout(1),reference,report,()=>jump('workspace')][i]();root.querySelector('nav').append(b)})
let selected=1,mode=0,paused=reduce,answer=false,timer
const pins=[],rows=[],colors=['#e4e4e7','#a1a1aa','#fcd34d','#f87171']
for(let i=0;i<4;i++)pins.push(put($('layer'),'button','','pin'))
function link(){
 const box=$('stage'),w=box.clientWidth,h=box.clientHeight,small=w<570
 const coords=mode?(small?[[28,20],[72,39],[28,60],[72,80]]:[[14,34],[38,66],[62,34],[86,66]]):(small?[[24,23],[76,23],[24,77],[76,77]]:[[18,29],[81,26],[18,72],[82,71]])
 $('links').innerHTML=coords.map(([x,y],i)=>{
  pins[i].style.left=x+'%';pins[i].style.top=y+'%'
  if(pins[i].hidden)return ''
  if(mode&&!i)return ''
  const [a,b]=mode?coords.slice(0,i).filter((_,j)=>!pins[j].hidden).pop()||[50,50]:[50,50],X=w*x/100,Y=h*y/100,A=w*a/100,B=h*b/100
  const angle=Math.atan2(Y-B,X-A),radius=mode?0:Math.min(w*(w<570?.244:.169),h*(w<570?.208:.32))*.87
  const sx=A+Math.cos(angle)*radius,sy=B+Math.sin(angle)*radius
  const path='M'+sx+' '+sy+' C'+(sx*.56+X*.44)+' '+sy+' '+(X*.48+A*.52)+' '+Y+' '+X+' '+Y
  const dot=mode?'':'<circle cx="'+sx+'" cy="'+sy+'" r="4" fill="'+colors[i]+'" style="filter:drop-shadow(0 0 7px '+colors[i]+')"/>'
  return dot+'<path d="'+path+'" fill="none" stroke="'+colors[i]+'" opacity="'+(i===selected?.96:.31)+'" stroke-width="1.6" stroke-dasharray="'+(i===3&&!answer?"5 6":"none")+'"/><path class="flow" pathLength="145" d="'+path+'" fill="none" stroke="'+colors[i]+'" stroke-linecap="round" stroke-width="3" style="animation-play-state:'+(paused?'paused':'running')+'"/>'
 }).join('')
}
let showTimer
function layout(m){
 assessment.close()
 if(mode!==m&&!reduce){$('stage').classList.add('moving');clearTimeout(showTimer);showTimer=setTimeout(()=>$('stage').classList.remove('moving'),440)}
 mode=m;host.classList.toggle('time',!!m);[$('graph'),$('time')].forEach((b,i)=>{b.classList.toggle('on',m===i);root.querySelectorAll('nav button')[i].classList.toggle('on',m===i)});link();paint()}
const canvas=$('art'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
let phase=0,tilt=.14,yaw=-.1,tx=.14,ty=-.1,drag=null,last=0,dt=0,program,stageId='idle',spin=.3,shape=.1,spread=0
const styles={
 idle:[.3,.1,0,[.78,.78,.82]],scan:[.95,.28,.22,[.88,.88,.92]],extract:[1.1,.77,.31,[.72,.72,.78]],
 verify:[.48,.02,-.17,[.85,.85,.88]],plan:[.94,.68,.19,[.95,.76,.32]],review:[.55,.53,.1,[.96,.68,.24]],
 ask:[.58,.58,.04,[.96,.68,.24]],retrieve:[1.24,.28,.58,[.86,.86,.9]],done:[.24,.06,-.07,[.42,.88,.68]],error:[.06,.15,.11,[.95,.34,.34]]}
let rgb=styles.idle[3].slice()
function init(){
 if(!gl){$('engine').textContent='WebGL2 不可用 · 事件列表仍可用';return}
 program=gl.createProgram()
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 uniform vec2 size,angles;
 uniform float t,radius,dpr,morph,bloom;
 uniform vec3 tint;
 out vec4 color;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
 float id=float(gl_VertexID);
 float a=mod(id,512.)*.0122718463,b=floor(id/512.)*.09817477;
 float seed=fract(sin(id*.237)*437.17);
 float wave=sin(3.*a+t)*.081+cos(a*5.-t*.68)*.044;
 float u=b+2.*a+t*.84;
 float tube=.173+.054*cos(3.*a+t)+.033*sin(6.*a-t)+.072*morph;
 float R=.843+wave+.056*cos(2.*a-t)+tube*cos(u)+.024*sin(4.*u+a)+bloom*(seed-.2)*.23;
 float theta=a+.085*sin(u)+.04*morph*sin(b*3.+t);
 vec3 p=vec3(R*cos(theta),R*sin(theta),tube*sin(u)+(.14+.11*morph)*cos(2.*a+t)+.06*sin(3.*a-t)+bloom*(seed-.5));
 float edge=step(30720.,id);
 if(edge>.5){a+=t*.13;p=vec3(cos(a),sin(a),.04*sin(a*4.+t))*(1.19+floor((id-30720.)/512.)*.064);}
 p.yz=rot(angles.x+.1*sin(t*.4))*p.yz;
 p.xz=rot(angles.y+.16*cos(t*.37))*p.xz;
 float depth=3.9/(3.9-p.z);
 gl_Position=vec4(p.xy*depth*radius*2./size,-p.z*.38,1.);
 float hot=pow(.5+.5*cos(a*3.-t*2.+b*.13),12.);
 float z=clamp(.53+p.z*.7,.17,1.);
 float strand=step(.93,fract(id/7.13));
 vec3 ink=mix(tint,vec3(.92,.92,.95),(.5+.5*sin(a+t*.45))*.55);
 ink=mix(ink,vec3(.99,.99,1.),hot*.61+strand*.2);
 color=vec4(ink,(.48+hot*.4+strand*.2)*(.52+.48*z));
 gl_PointSize=dpr*depth*(1.54+z*.75+hot*.9+strand*.55);
 if(edge>.5){float spark=pow(.5+.5*cos(a*2.+b*8.-t*1.25),210.);gl_PointSize=dpr*(1.72+spark*3.);color=vec4(tint,.45+spark*.76);}
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec4 color;out vec4 frag;
 void main(){float d=length(gl_PointCoord-.5)*2.;frag=vec4(color.rgb,color.a*(1.-smoothstep(.1,1.,d)));}`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 $('engine').textContent='WEBGL  3D　·　拖动旋转'
}
function paint(){
 if(!gl||!program)return
 const w=canvas.clientWidth,h=canvas.clientHeight,d=canvas.width/w
 gl.clear(gl.COLOR_BUFFER_BIT)
 const loc=k=>gl.getUniformLocation(program,k)
 gl.uniform2f(loc('size'),w,h);gl.uniform2f(loc('angles'),tilt,yaw)
 for(const [k,v] of Object.entries({t:phase,radius:Math.min(w*(w<570?.25:.168),h*(w<570?.188:.277)),dpr:d,morph:shape,bloom:spread}))gl.uniform1f(loc(k),v)
 gl.uniform3fv(loc('tint'),rgb);gl.drawArrays(gl.POINTS,0,32768)
}
function fit(){const d=Math.min(2,devicePixelRatio);canvas.width=canvas.clientWidth*d;canvas.height=canvas.clientHeight*d;if(gl)gl.viewport(0,0,canvas.width,canvas.height);link();paint()}
function frame(t){
 if(visible&&!paused&&!mode&&!document.hidden&&t-last>=25){
 dt=Math.min(.055,(t-last)/1000);last=t;const [s,m,b,col]=styles[stageId]
 spin+=(s-spin)*.1;shape+=(m-shape)*.11;spread+=(b-spread)*.1;rgb=rgb.map((v,i)=>v+(col[i]-v)*.09)
 phase+=dt*spin;tilt+=(tx-tilt)*.13;yaw+=(ty-yaw)*.13;paint()
 }
 requestAnimationFrame(frame)
}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,tx,ty];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag){tx=drag[2]+(e.clientY-drag[1])*.008;ty=drag[3]+(e.clientX-drag[0])*.008;if(paused){tilt=tx;yaw=ty;paint()}}}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=()=>{tx=tilt=.24;ty=yaw=-.19;paint()}
canvas.onwebglcontextlost=e=>{e.preventDefault();program=null;$('engine').textContent='图形上下文中断'}
canvas.onwebglcontextrestored=()=>{init();fit()}
try{init()}catch{program=null;$('engine').textContent="图形不可用"};new ResizeObserver(fit).observe(canvas);fit();requestAnimationFrame(frame)
/* A single view over the current rule run. Never infer evidence links from proximity. */
function assessmentView(){
 const strip=$('assess'),pane=$('proof')
 let current='',run,round,buttons={},observer
 function wire(flow,left,mid,right){
   const ns='http://www.w3.org/2000/svg'
   const svg=document.createElementNS(ns,'svg')
   svg.setAttribute('aria-hidden','true')
   flow.append(svg)
   const cards=[...flow.querySelectorAll('[data-route]')]
   const matches=(a,b)=>b.dataset.route==='*'||b.dataset.route===a.dataset.route
   function draw(){
     svg.replaceChildren()
     if(innerWidth<=1150)return
     const box=flow.getBoundingClientRect()
     for(const hub of mid.querySelectorAll('[data-route]')){
       const hue=['#e4e4e7','#fcd34d','#fca5a5'][Array.from(mid.children).indexOf(hub)%3]
       for(const node of cards){
         if(node.parentNode===mid||!matches(hub,node))continue
         const [a,b]=(node.parentNode===left?[node,hub]:[hub,node]).map(n=>n.getBoundingClientRect())
         const x=a.right-box.left,y=a.top+a.height/2-box.top,u=b.left-box.left,v=b.top+b.height/2-box.top
         const path=document.createElementNS(ns,'path')
         path.dataset.route=hub.dataset.route
         path.setAttribute('d','M'+x+' '+y+' C'+(x+24)+' '+y+' '+(u-24)+' '+v+' '+u+' '+v)
         path.setAttribute('stroke',hue)
         svg.append(path)
       }
     }
   }
   function light(node){
     for(const el of flow.querySelectorAll('[data-route]')){
       el.classList.toggle('dim',!!node&&node.dataset.route!=='*'&&!matches(node,el))
     }
   }
   for(const node of cards){
     node.onmouseenter=node.onfocus=()=>light(node)
     node.onmouseleave=node.onblur=()=>light(null)
   }
   observer?.disconnect()
   observer=new ResizeObserver(draw)
   observer.observe(flow)
   draw()
 }
 function close(){
   observer?.disconnect()
   current=''
   pane.hidden=true
   pane.replaceChildren()
   for(const b of Object.values(buttons))b.setAttribute('aria-pressed','false')
 }
 function reset(){
   close();run=round=null;buttons={}
   strip.replaceChildren()
 }
 function sync(result,snapshot){
   run=result;round=snapshot
   strip.replaceChildren();buttons={}
   for(const [label,value] of round.assessments){
     const [id,name]=label.split(' ')
     const b=buttons[id]=put(strip,'button','','meter')
     b.title=label+' · '+value
     b.setAttribute('aria-pressed',String(current===id))
     put(b,'i',id)
     put(b,'b',name)
     put(b,'span',value)
     b.onclick=()=>current===id?close():show(id)
   }
   if(run.cards.some(c=>c.urgent))buttons.A2.classList.add('urgent')
   if(current)show(current)
 }
 function show(id){
   switch14("main")
   current=id
   for(const key in buttons)buttons[key].setAttribute('aria-pressed',String(key===id))
   const [label,value]=round.assessments.find(([s])=>s.startsWith(id+' '))
   const graph=context.patient,t=context.timeline099
   const relevant={A2:['emergency'],A3:['interaction','draft'],A4:['lab'],A5:['ask']}[id]||[]
   const steps=run.trace.filter(x=>relevant.includes(x.tool))
   pane.replaceChildren();pane.hidden=false
   const head=put(pane,'div','','flex')
   put(head,'b',label+'　 /　 评估溯源')
   put(head,'small','ASSESSMENT　·　#'+round.revision)
   put(head,'button',id+' 规则路径 ↗','ghost networkAction').onclick=()=>atlas.focusCase(id)
   put(head,'button','返回粒子环 ×','ghost').onclick=()=>{layout(0);buttons[id].focus({preventScroll:true})}
   const flow=put(pane,'div','','chain')
   const col=title=>{const c=put(flow,'div','','lane');put(c,'small',title);return c}
   const left=col('01　原始证据'),mid=col('02　核查过程'),right=col('03　评估与依据')
   let route=id
   function item(parent,title,body,fn){
     const el=put(parent,fn?'button':'div','','proofCard')
     if(route)el.dataset.route=route
     put(el,'strong',title+(fn?' ↗':''))
     if(body)put(el,'span',body)
     if(fn)el.onclick=fn
     return el
   }
   function fact(fid,role,rule=''){
     const f=facts.find(f=>f.id===fid)
     if(!f)return
     const row=records.find(r=>r.id===f.record)
     const el=item(left,[f.record,fid,rule].filter(Boolean).join(' · '),
       '「'+f.raw+'」 · '+f.state+'\n'+role,()=>locate(f))
     put(el,'small',(row?.date||'未标日期')+' · '+f.source+(f.edited?' · 人工修订':''))
   }
   item(right,label,value).dataset.route='*'
   for(const c of round.computed||[]){
     const lane=['时间轴','影像原句'].includes(c.group)?'A1':c.group==='用药暴露'?'A3':'A4'
     if(id===lane)item(mid,c.label,c.value,()=>audit013(c.id)).dataset.route='*'
   }
   if(id==='A1'){
     for(const x of therapy099(t))fact(x.id,x.owner+' · '+x.date)
     item(mid,'治疗时间轴 · 汇总','按记录日期整理治疗线索，排除已确认为家属的记录。日期不代表实际给药。')
   }
   if(id==='A5'){
     if(round.profile)for(const gap of visit012.assess(round.profile).gaps)item(left,'复诊录入 · 人工核对',gap,()=>visit012.open()).dataset.route='ASK'
     for(const x of t){
       if(x.pending||x.conflicts.length)fact(x.id,[x.pending?'主体待核':'',x.conflicts.length?'跨次差异 '+x.conflicts.join(' / '):''].filter(Boolean).join(' · '))
     }
     for(const q of run.pending)item(left,q.id,q.text,()=>jump('questions')).dataset.route='ASK'
     item(mid,'缺项统计 · 汇总','计入未明确的补问和主体待核项，跨次差异按名称去重。')
   }
   const refs=new Map()
   const cite=url=>refs.set(route+'|'+url,{url,key:route})
   for(const s of steps){
     route=s.id
     const card=run.cards.find(c=>c.id===s.id)
     const code=card?.rule||s.id
     const rule=book.rules.find(r=>r.id===code)
     const items=graph.paths[s.id]?.items||[]
     for(const fid of s.refs)fact(fid,items.find(i=>i.key===fid)?.role||'核查输入',s.id)
     for(const i of items){
       if(i.key.startsWith('rx:'))item(left,s.id+' · '+i.role,i.text,()=>jump('draft'))
       if(i.key.startsWith('q:'))item(left,s.id+' · '+i.role,i.text,()=>jump('questions'))
     }
     const info=item(mid,s.id+' · '+s.status,s.output,rule?()=>field('source').click():null)
     if(rule){
       put(info,'small','规则 '+round.rules+' · '+round.sha256.slice(0,10))
       info.title=round.sha256
       if(rule.url)cite(rule.url)
     }
     for(const edge of graph.links.filter(e=>e.from===s.id&&e.role==='引用')){
       const ref=graph.nodes.find(n=>n.id===edge.to)
       if(ref?.url)cite(ref.url)
     }
     if(card?.msg)item(right,s.id,card.msg)
   }
   route=null
   if(left.childElementCount===1)item(left,'无关联证据','本轮未记录可回查的关联项。')
   for(const {url,key} of refs.values()){
     const source=book.knowledge.references.find(r=>r.url===url)||book.rules.find(r=>r.url===url)
     const link=put(right,'a',(source?.name||source?.source||'规则来源')+' ↗','sourceLink')
     link.dataset.route=key
     link.href=url;link.target='_blank';link.rel='noopener'
   }
   put(right,'small','仅供人工复核 · 未命中不代表安全')
   if(id==='A3')item(right,'公开标签查证 · '+round.lookup.length+' 条','未审核，独立于规则结论',()=>atlas.open('hits'))
   wire(flow,left,mid,right)
   pane.scrollTop=0
   const footer=put(pane,'div','','flex')
   put(footer,'button','证据网络与移除模拟 ↗','link').onclick=()=>field('showMap').click()
   put(footer,'button','本轮执行记录 ↗','link').onclick=()=>{field('trace').open=true;field('round').selectedIndex=0;field('round').dispatchEvent(new Event('change'));jump('trace')}
 }
 return {reset,sync,close,show}
}
const assessment=assessmentView()

let index=0, lastResult, busy=false, sequence=[], runId=0, extracting=false
const text=(id,value)=>$(id).textContent=value
const drawer=field('drawer14'),scroll14=field('scroll14')
const groups14=[['input','病历'],['draft','拟方'],['facts','事实'],['showMap','证据'],['results','结果'],['questions','补问'],['trace','轨迹'],['who','复核'],['workspace','全部']]
const sections14=[...scroll14.querySelectorAll('main>.bar,main>#top,main>#guide,main>#banner,main>aside,main>footer,main section,#workspace')]
function jump(id){
 const el=typeof id==='string'?field(id):id
 if(!el)return
 const full=el===field('workspace')
 const target=el.closest('section,aside')||el
 for(const s of sections14)s.classList.toggle('off14',!full&&s!==target&&!(target.contains(field('input'))&&s.contains(field('records'))))
 drawer.classList.toggle('full14',full)
 field('section14').textContent=full?'更多工具':target.querySelector('h2,summary')?.textContent.replace(/^0[1-4]/,'').slice(0,22)||'复诊操作'
 for(const b of field('switch14').children)b.setAttribute('aria-pressed',String(full?b.dataset.id==='workspace':target.contains(field(b.dataset.id))))
 if(!drawer.open)drawer.showModal()
 scroll14.scrollTop=0
 if(!full&&el!==field('input')&&el!==field('results'))el.scrollIntoView({block:'nearest'})
}
for(const [id,title] of groups14){
 const button=put(field('switch14'),'button',title)
 button.dataset.id=id
 button.onclick=()=>{if(id==='trace')field(id).open=true;jump(id)}
}
field('back14').onclick=()=>drawer.close()
field('workspace').querySelector('.orbit-brand').onclick=e=>{e.preventDefault();drawer.close()}
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()}
function switch14(view){
 host.dataset.view=view
 if(view!=='main')host.classList.remove('focus')
 for(const b of $('mobile').children)b.classList.toggle('on',b.dataset.view===view)
}
for(const b of $('mobile').children)b.onclick=()=>switch14(b.dataset.view)
switch14('main')
const shell=root.querySelector('.app')
shell.prepend(root.querySelector('.lower'))
$('admit').append($('quick13'),$('clinic'),$('edit').parentElement,$('audit13'))
$('priority').append($('critical13'))
for(const [key,id] of Object.entries({med:'draft',fact:'facts',follow:'questions',review:'who',history:'events'})){
 $(key).onclick=()=>{
   const dest=id==='events'?scroll14.querySelector('main>aside:last-of-type'):field(id)
   if(id==='events'){jump(dest);const log=field('trail').closest('details');log.open=true;log.scrollIntoView({block:'start'});return}
   jump(dest)
 }
}
$('kb').onclick=()=>field('openKB').click()
if(location.hash==='#workspace')jump('workspace')
function report(){
 if(simple15()){
   if(!ready){text('msg15','请先点击「开始安全核查 →」完成核查再预览 Rp. 附单');return}
   if(redGateAlerts(alerts).length&&!(gate27.confirmed&&gate27.reason.trim().length>=2)){
     render15(1,true)
     $('gate27')?.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})
     text('msg15','命中 L1 红灯：请先当场修方重跑，或在第一关勾选高危例外并填写临床理由')
     return
   }
   if(!signoffReady28()){
     render15(1,true)
     $('signoff28')?.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})
     text('msg15','请先完成第二关医师签名与责任确认再预览 Rp. 附单')
     return
   }
 }
 if(ready)field('preview').click();else jump('input')
}
function reference(){
 const pane=document.querySelector('.rag010')
 if(pane){pane.open=true;jump(pane)}
 else field('openKB').click()
}
function modal(title){
 text('heading',title);text('content','');$('modal').showModal()
 return $('content')
}
function details(){
 const out=modal('执行详情 · 当前核查')
 sequence.forEach(e=>put(out,'div',e.label+'　'+e.detail))
 for(const [label,fn] of [['工具执行轨迹',()=>{field('trace').open=true;jump('trace')}],['证据路径与移除模拟',()=>field('showMap').click()],['规则与依据',()=>field('source').click()],['动态检索',reference],['Agent 选工具',()=>{
 const pane=document.querySelector('#assess099 details:not(.rag010):last-of-type')
 if(pane){pane.open=true;jump(pane)}
 }]])put(out,'button',label+' ↗').onclick=()=>{$('modal').close();fn()}
}
function pick(n,peek=false){
 if(peek)assessment.close()
 index=n;const page=Math.floor(n/3)*3
 selected=n-page
 host.style.setProperty('--accent',colors[selected])
 rows.forEach((row,i)=>row.classList.toggle('active',i===index))
 pins.forEach((pin,i)=>{
   const r=records[page+i]
   pin.hidden=i!==3&&!r;pin.replaceChildren()
   pin.classList.toggle('active',i===selected)
   pin.classList.toggle('wait',i===3&&!answer)
   if(pin.hidden)return
   if(i===3){
     put(pin,'small','复核清单');put(pin,'b',answer?'查看结果':field('pending').textContent)
     pin.dataset.note=alerts.length+' 项提醒';pin.onclick=()=>$('ask').click()
   }else{
     put(pin,'em',r.id);put(pin,'small',r.date||'未标日期')
     put(pin,'b',rows[page+i].dataset.caption);pin.dataset.note='就诊记录'
     pin.onclick=()=>pick(page+i,true)
   }
 })
 link()
 const r=records[n]
 text('detail','')
 if(!r)return
 put($('detail'),'small',r.id+'　 /　 '+(r.date||'未标日期'))
 const annMap=factAnnMap28()
 const detailBox=put($('detail'),'div','','annDetail28');detailBox.hidden=true
 annotateQuote28($('detail'),r,annMap,detailBox)
 if(annMap.size)put($('detail'),'small','提示：带色块的重点片段可直接点击查看可能造成什么。','annHint28')
 for(const f of facts.filter(f=>f.record===r.id)){
   const b=put($('detail'),'button',f.name+' · '+f.state+' ↗　','link')
   b.onclick=()=>locate(f)
 }
 if(peek&&(innerWidth<=960||host.classList.contains('focus')))put(modal(r.id+' · 就诊原文'),'p',r.text,'quote')
}
function locate(f){
 const recordIndex=records.findIndex(r=>r.id===f.record)
 if(recordIndex<0)return
 if(simple15())mode15(false)
 switch14('left')
 pick(recordIndex,true)
 const row=rows[recordIndex]
 if(row){
   row.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'})
   row.classList.add('historyTarget')
   setTimeout(()=>row.classList.remove('historyTarget'),1800)
 }
}
function setPhase(id,label,code){
 atlas.phase(id,label,code)
 stageId=id;text('center',label);text('code',code)
 if(paused){rgb=styles[id][3].slice();paint()}
}
function logStep(id,label,detail=''){
 atlas.step(label,detail)
 sequence.push({id,label,detail})
 const b=put($('logbook'),'button',label+' '+detail,'event')
 b.onclick=details
 $('logbook').scrollLeft=$('logbook').scrollWidth
}
/* ACTIVE23 */
function stopReplay(){clearTimeout(timer);text('play','▷ 轨迹回放')}
function reset(){
 clear23()
 failures=[];$('failed').hidden=true
 if(!recording){metrics22=null;clearReel()}
 rows17=[]
 assessment.reset()
 $('mobile').lastElementChild.classList.remove('warn')
 $('critical13').replaceChildren()
 text('audit13','计算与规则 ↗')
 text('gaps','结构化核查 · 仅限合成病例')
 text('atlas','规则网络 ↗')
 $('ref').disabled=!!playback
 ++runId;busy=extracting=false;stopReplay();index=0;sequence=[];lastResult=null
 if($('modal').open)$('modal').close()
 for(const id of ['list','detail','question','logbook','links','guide'])text(id,'')
 pins.forEach(p=>p.hidden=true)
 $('cases').selectedIndex=field('sample').selectedIndex
 text('caption','仅限合成病例');text('state','待解析');text('next','编辑并确认合成病历')
 text('ask','填写病历 ↗');$('ask').onclick=()=>jump('input')
 text('ref','打开医学知识库 ↗');text('liveState','未解析')
 setPhase('idle','待解析','GUARD')
 $('report').disabled=$('trace').disabled=$('live').disabled=$('play').disabled=true
 $('progress').style.width='0'
}
function start(model){
 assessment.close()
 stopReplay();++runId;busy=false;extracting=true
 $('live').disabled=$('play').disabled=true
 text('logbook','');sequence=[]
 const label=model?'Qwen 提取':'程序解析'
 setPhase(model?'extract':'scan',label,playback?'REPLAY':'RUNNING')
 text('liveState',label+'中')
}
function finish(){
 extracting=false
 atlas.ready()
 if(!ready){setPhase('error','解析失败','ERROR');text('liveState',field('state').textContent);return}
 $('live').disabled=!!playback;$('play').disabled=false
}
function sync(result,round){
 if(!recording)clear23()
 if(!recording){clearReel();rows17=[]}
 stopReplay();++runId;busy=false;lastResult=result
 switch14("main")
 assessment.sync(result,round)
 if(simple15()&&step15){copy15();render15(step15,true)}
 $('mobile').lastElementChild.classList.toggle('warn',result.cards.some(c=>c.urgent))
 const critical=$('critical13')
 critical.replaceChildren()
 const chip=(id,label,color)=>{
   const b=put(critical,'button',label+'  ↗','ghost')
   b.style.cssText='border-left:3px solid '+color+';background:'+color+'12;color:'+color+';padding:10px 14px;text-align:left;white-space:normal;flex:1;min-width:170px'
   b.onclick=()=>orbit.showAssessment(id)
 }
 for(const c of result.cards.filter(c=>c.urgent||c.id==='HDI-001'||c.id==='RX-HDI-001').sort((a,b)=>Number(!!b.urgent)-Number(!!a.urgent)).slice(0,3)){
   const names=[...new Set([...c.refs.map(x=>facts.find(f=>f.id===x)?.name),...(c.rx||[])].filter(Boolean))]
   chip(c.urgent?'A2':'A3',c.title+'　'+names.join(' × '),c.urgent?'#fca5a5':'#fcd34d')
 }
 if(result.pending.length)chip('A5','待补问 '+result.pending.length+' 项 · '+result.pending[0].text,'#d4d4d8')
 text('gaps',visit012.summary(round.profile,result))
 text('audit13',round.computed?.length?'计算与规则 · '+round.computed.length+' ↗':'计算与规则 ↗')
 text('atlas','规则网络'+(round.lookup.length?' · '+round.lookup.length+' 条查证':'')+' ↗')
 $('cases').selectedIndex=field('sample').selectedIndex
 $('report').disabled=$('trace').disabled=false
 $('live').disabled=!!playback||extracting;$('play').disabled=extracting
 rows.length=0;text('list','')
 records.forEach((r,i)=>{
   const row=put($('list'),'button','','record')
   row.title=row.dataset.caption=facts.filter(f=>f.record===r.id).map(f=>f.name).join(' · ')||'就诊原文'
   put(row,'time',r.date?.slice(5)||r.id);put(row,'b',row.title);put(row,'span',r.text);put(row,'i','›')
   row.onclick=()=>pick(i,true);rows.push(row)
 })
 answer=!result.pending.length
 pick(Math.min(index,records.length-1))
 const urgent=alerts.find(a=>a.urgent)
 text('caption',records.length+' 条记录　·　'+facts.length+' 项候选')
 text('state',urgent?'优先复核':field('pending').textContent)
 text('next',urgent?.title||result.pending[0]?.text||alerts[0]?.title||'人工复核资料完整性')
 text('question',urgent?.msg||alerts[0]?.msg||'核对拟方、原文与提取结果。')
 text('guide',urgent?.title||'点击节点查看原文 · 点选评估追溯依据')
 text('ask',urgent||answer?'查看核查结果 ↗':'记录补问 ↗')
 $('ask').onclick=()=>jump(urgent||answer?'results':'questions')
 const query=document.querySelector('.rag010 input')?.value
 text('ref',playback?'离线回放 · 检索已停用':(query||'编辑医学问题')+'　↗')
 $('ref').disabled=!!playback
 sequence=[];text('logbook','')
 for(const t of round.trace)logStep(styles[t.tool]?t.tool:t.tool==='model'?'extract':'verify',toolNames[t.tool]||t.tool,t.status||'')
 text('liveState',playback?'离线回放':field('mode').textContent+' · #'+round.revision)
 setPhase(urgent?'error':answer?'idle':'review',urgent?'优先复核':answer?'待复核':'待补问','REVIEW · '+round.revision)
 $('progress').style.width='100%'
}
let failures=[]
function failurePanel(){
 $('failed').hidden=step15!==1||!failures.length
 $('retry').hidden=!failures.some(f=>f.stage==='ai')
 text('reason',failures.map(f=>f.message).join('。')+'。')
}
function retrying(code){
 const label=code==='busy'?'推理服务正忙':code==='worker'?'推理连接中断':'请求暂时失败'
 if(taskTimer16!==null)task16('准备重试 · '+label+'（1/1）')
 text('liveState',label+' · 自动重试 1/1')
}
$('retry').onclick=async()=>{
 if(busy||extracting||!ready||taskTimer16!==null)return
 $('retry').disabled=true
 const ticket=epoch+1
 recording=true
 if(!reel.length)reelStart=performance.now()
 pauseReel();$('reel').hidden=true
 task16('重新提取病历线索')
 try{
   await parse(true,'',true)
   if(ticket!==epoch||!ready)return
   failures=failures.filter(f=>f.stage!=='ai')
   if(!modelStatus.includes('模型候选'))failures.unshift({stage:'ai',message:modelStatus})
   log17(modelStatus.replace('模型候选','复核候选'))
   log17('重新核对规则 · '+alerts.length+' 条提醒')
   render15(1,true)
   text('msg15',failures.length?'部分完成 · 请人工复核':'AI 复核完成 · 检索未重跑')
 }finally{
   recording=false;task16('');$('retry').disabled=false
   if(ready&&reel.length){$('seek').max=reel.length-1;frameReel();pauseReel();$('reel').hidden=false}
 }
}
async function live(){
 if(!ready||busy||extracting||playback)return
 if(!field('ok').checked){jump('ok');return}
 failures=[];failurePanel()
 const before=epoch,begin=performance.now()
 $('progress').style.width='12%'
 const duration=t=>((performance.now()-t)/1000).toFixed(1)+'s'
 const query=context.queryOrbit?.()
 const prefetch=query?{query,response:lookup23(query).then(r=>r?.clone()||null)}:null
 if(prefetch&&taskTimer16!==null){
   const log=rows17
   prefetch.response.then(response=>{
     if(rows17===log&&taskTimer16!==null&&cycle17!==Infinity){
       log17(response?.ok?'医学资料已返回 · 等待核对相关性':'医学资料预检索未完成')
     }
   })
 }
 await parse(true,'',true)
 if(epoch!==before+1||!ready)return
 if(taskTimer16!==null){
   cycle17=Infinity
   log17(modelStatus.includes('模型候选')?'Guard 复核 · '+modelStatus.replace('模型候选','候选线索'):modelStatus)

   log17('更新结果 · '+alerts.length+' 条提醒')
 }
 const id=++runId,current=context
 current.prefetch=prefetch
 busy=true;$('live').disabled=$('play').disabled=true
 let partial=!modelStatus.includes('模型候选')
 if(partial)failures.push({stage:'ai',message:modelStatus})
 $('liveState').textContent=modelStatus+' · '+duration(begin)
 try{
   for(const [stage,label,fn,width] of [['plan','固定主题排序',current.planOrbit,50],['retrieve','动态检索',current.searchOrbit,78]]){
     if(stage==='retrieve'&&current.queryOrbit&&!current.queryOrbit()){
       const note='无当前药物或拟方检索词 · 未运行资料检索'
       runs.at(-1).trace.push({id:'RAG',tool:label,status:'跳过',refs:[],output:note,ms:0})
       if(taskTimer16!==null)log17(note)
       text('ref','手动检索资料 ↗')
       continue
     }
     const t=performance.now()
     if(taskTimer16!==null)task16(stage==='plan'?'正在整理核查主题':'正在检索医学证据');setPhase(stage,label,'RUNNING');text('liveState',label+'中');$('progress').style.width=width+'%'
     let value
     try{value=await fn?.()}catch{}
     if(id!==runId||current!==context)return
     if(value==null){partial=true;failures.push({stage,message:label+'未完成，需人工核验'})}
     const event={id:stage==='plan'?'AGENT':'RAG',tool:label,status:value==null?'未完成':'完成',refs:[],
       output:value==null?'转人工核验':String(value),ms:Math.round(performance.now()-t)}
     if(stage==='retrieve'&&current.keywordOnly&&value!=null){
       event.output+=' · 仅关键词检索'
       if(taskTimer16!==null)log17('向量检索未使用 · 本次仅关键词检索')
     }
     const latest=runs.at(-1)
     latest.trace.push(event)
     if(taskTimer16!==null)log17(label+' · '+(value==null?'未完成，需人工核验':typeof value==='number'?value+' 条':'完成'))
     field('runCount').textContent='第 '+revision+' 次核查 · '+latest.trace.length+' 步'
     atlas.sync(latest)
     if(field('round').selectedIndex===0)showTrace()
     logStep(stage,label,(value==null?'未完成':typeof value==='number'?value+' 条':value)+' · '+duration(t))
     if(stage==='retrieve'&&value!=null)text('ref','检索原文 · '+value+' 条 ↗')
   }
   if(taskTimer16!==null&&work23.jobs.size)task16('正在核对各条风险的来源')
   await finish23()
   if(id!==runId||current!==context)return
   const linked=Object.values(runs.at(-1)?.evidence23||{})
   if(linked.some(x=>x.failed)&&!failures.some(f=>f.stage==='retrieve')){
     partial=true
     failures.push({stage:'retrieve',message:'部分风险检索未完成，可在对应卡片重试'})
   }
   const urgent=alerts.some(a=>a.urgent)
   setPhase(urgent||partial?'error':'done',urgent?'优先复核':partial?'部分完成':'待复核','REVIEW')
   failurePanel()
   const summary=(partial?'部分完成 · '+failures.map(f=>f.stage==='ai'?'AI 提取':f.stage==='plan'?'主题排序':'医学检索').join('、')+'未完成':current.keywordOnly?'核查完成 · 仅关键词检索':linked.length?'执行完成 · 已检索 '+linked.length+' 项':!current.queryOrbit?.()?'规则与 AI 完成 · 无药物检索词':'执行完成')+' · '+duration(begin)
   text('liveState',summary)
   $('progress').style.width='100%'
   return summary
 }finally{
   if(id===runId){busy=false;$('live').disabled=$('play').disabled=false;atlas.ready()}
 }
}
$('cases').replaceChildren(...Array.from(field('sample').options,o=>o.cloneNode(true)))
$('cases').onchange=()=>{
 field('sample').selectedIndex=$('cases').selectedIndex;load()
 if(!field('input').value)jump('input')
}
$('live').onclick=live
$('play').onclick=()=>{
 assessment.close()
 if(!lastResult||busy||extracting)return
 stopReplay();let n=0
 function tick(){
   const e=sequence[n++]
   if(!e){stopReplay();setPhase(alerts.some(a=>a.urgent)?'error':'idle','回放结束','REPLAY');return}
   setPhase(e.id,e.label,'REPLAY · '+n);timer=setTimeout(tick,800)
 }
 tick()
}
$('desk').onclick=()=>jump('workspace')
$('audit13').onclick=()=>audit013()
$('quick13').onclick=()=>{if(!playback)field('fast13').showModal()}
$('clinic').onclick=()=>visit012.open()
$('edit').onclick=()=>jump('input')
$('trace').onclick=details;$('ref').onclick=reference;$('report').onclick=report
$('atlas').onclick=()=>atlas.open()
$('graph').onclick=()=>layout(0);$('time').onclick=()=>layout(1)
$('close').onclick=()=>$('modal').close()
$('pause').onclick=()=>{paused=!paused;text('pause',paused?'▷ 恢复动效':'Ⅱ 暂停动效');link()}
if(paused)text('pause','▷ 恢复动效')
$('expand').onclick=()=>host.classList.toggle('focus')
$('cmd').onclick=()=>{
 const out=modal('快速操作')
 if(!playback)for(const a of document.querySelectorAll('.routes a:not([aria-current])')){
   put(out,'button',a.textContent+' ↗').onclick=()=>{location.href=a.href}
 }
 for(const [title,id] of [['更多工具','workspace'],['编辑病历','input'],['今日拟方','draft'],['事实修订','facts'],['核查结果','results'],['主动补问','questions'],['医师复核','who']]){
   put(out,'button',title+' ↗').onclick=()=>{$('modal').close();jump(id)}
 }
}
document.addEventListener('keydown',e=>{
 if(simple15()||document.querySelector('dialog[open]')||$('modal').open)return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('cmd').click();return}
 if(e.key==='Escape'){assessment.close();return}
 if(!visible||!ready||!['ArrowDown','ArrowUp',' '].includes(e.key)||e.composedPath()[0].matches('textarea,input,select,button,a,summary'))return
 e.preventDefault()
 if(e.key===' ')put(modal('就诊原文'),'p',records[index].text,'quote')
 else pick((index+(e.key==='ArrowUp'?-1:1)+records.length)%records.length)
})
if(!playback&&location.protocol.startsWith('http')){
 const plane=$('planeCT'),box=$('viewCT'),ctx=$('axial').getContext('2d')
 let request,buffer,delay
 function paintCT(){
   if(!buffer)return
   const pixels=ctx.createImageData(512,512),data=pixels.data,hu=new Int16Array(buffer,0,262144),mask=new Uint8Array(buffer,524288)
   for(let i=0;i<hu.length;i++){
     const g=(hu[i]+150)*255/400,hot=$('maskCT').checked&&(mask[i>>3]&(128>>(i%8)))
     data[i*4]=hot?255:g;data[i*4+1]=hot?g*.55:g;data[i*4+2]=hot?g*.4:g;data[i*4+3]=255
   }
   ctx.putImageData(pixels,0,0)
 }
 function loadCT(z){
   plane.value=z;request?.abort();clearTimeout(delay)
   buffer=null;ctx.clearRect(0,0,512,512)
   const num=plane.value
   text('sliceCT','读取第 '+num+' 层…')
   delay=setTimeout(async()=>{
     request=new AbortController()
     const signal=request.signal
     try{
       const res=await fetch('/demo-ct/'+num,{signal})
       if(!res.ok)throw Error()
       const bytes=await res.arrayBuffer()
       if(signal.aborted)return
       if(bytes.byteLength!==557056)throw Error()
       buffer=bytes;paintCT();text('sliceCT',num+' / 561')
     }catch{if(!signal.aborted)text('sliceCT','影像暂不可用')}
   },90)
 }
 $('ct').hidden=!host.hasAttribute('data-ct')
 $('ct').onclick=()=>{box.showModal();loadCT(312)}
 $('closeCT').onclick=()=>box.close()
 box.onclose=()=>{clearTimeout(delay);request?.abort()}
 plane.oninput=()=>loadCT(plane.value)
 $('maskCT').onchange=paintCT
 $('prevCT').onclick=()=>loadCT(+plane.value-1)
 $('nextCT').onclick=()=>loadCT(+plane.value+1)
 $('homeCT').onclick=()=>loadCT(312)
}
let reel=[],reelTimer=null,recording=false,reelStart=0
function pauseReel(){
 clearInterval(reelTimer);reelTimer=null
 text('reelPlay',$('reelFrame').hidden?'▶ 回放本次核查':+$('seek').value===reel.length-1?'↻ 重新播放':'▶ 继续回放')
}
function clearReel(){
 $('reel').hidden=$('reelFrame').hidden=true
 pauseReel();reel=[];$('seek').value=0
}
function frameReel(){
 const i=+$('seek').value,frame=reel[i]
 if(!frame)return
 $('reelFrame').hidden=false
 $('seek').style.setProperty('--played',(100*i/Math.max(1,reel.length-1))+'%')
 text('reelTime','回放 · +'+frame.at+'s')
 text('reelText',frame.label)
 text('reelCount',(i+1)+' / '+reel.length)
 $('seek').setAttribute('aria-valuetext',(i+1)+' / '+reel.length+' '+frame.label)
 if(i===reel.length-1)pauseReel()
}
function captureReel(label){
 if(recording)reel.push({at:((performance.now()-reelStart)/1000).toFixed(1),label})
}
$('seek').oninput=()=>{frameReel();pauseReel()}
$('reelPlay').onclick=()=>{
 if(reelTimer!==null)return pauseReel()
 if(+$('seek').value>=reel.length-1)$('seek').value=0
 text('reelPlay','Ⅱ 暂停回放')
 reelTimer=setInterval(()=>{$('seek').stepUp();frameReel()},1500)
 frameReel()
}
let step15=0,taskTimer16=null,rows17=[],cycle17=0
function historySummary17(){
 const d=$('history17')?.closest('details')
 if(d)d.querySelector('summary').textContent='本次处理记录 · '+rows17.length+' 条 · 点击高亮条目查看依据'
}
function historyItem17(list,row){
 const li=put(list,'li','')
 if(!row.target){li.textContent=row.label;return}
 const link=put(li,'button',row.label,'historyLink')
 link.type='button';link.onclick=row.target
}
function log17(line){
 if(!line)return
 const row=typeof line==='string'?{label:line}:line
 rows17.push(row)
 captureReel(row.label)
 text('detail17',row.label)
 const list=$('history17')
 if(list){historyItem17(list,row);historySummary17()}
}
function ruleSource17(c){
 const body=modal(c.id+' · '+c.title)
 put(body,'p',c.msg)
 const ids=new Set(c.refs.map(id=>facts.find(f=>f.id===id)?.record))
 for(const r of records.filter(r=>ids.has(r.id)))put(body,'p',r.id+' · '+r.text,'quote')
 if(c.rx?.length)put(body,'p','拟方 · '+c.rx.join('、'),'quote')
 const lane=c.urgent?'A2':c.id.includes('HDI')||c.id==='D1'?'A3':c.id==='L1'?'A4':null
 if(lane)put(body,'button','查看规则网络 ↗','networkAction').onclick=()=>{$('modal').close();atlas.focusCase(lane)}
}
function collect17(){
 rows17=[];cycle17=0
 log17({label:'已读取 '+records.length+' 条就诊记录 · 快速提取 '+facts.length+' 条候选线索',target:()=>jump('facts')})
 for(const f of facts){
   const row=records.find(r=>r.id===f.record)
   const target=()=>trace17(f)
   log17({label:[f.edited?'人工修订':f.source==='程序'?'快速提取':'已有线索',f.record,row?.date,f.name,f.state,f.subject].filter(Boolean).join(' · '),target})
 }
 for(const c of lastResult.cards){
   log17({label:'规则核查 · '+c.id+' · '+c.title,target:()=>ruleSource17(c)})
 }
 log17({label:'待补问 '+lastResult.pending.length+' 项 · 请由医师确认',target:()=>jump('questions')})
 text('detail17',typeof rows17[0]==='string'?rows17[0]:rows17[0]?.label||'')
}
function show17(){
 if(!rows17.length||!step15)return
 const out=$('output15')
 const d=put(out,'details','')
 put(d,'summary','本次处理记录 · '+rows17.length+' 条 · 点击高亮条目查看依据')
 const list=put(d,'ol','');list.id='orb-history17'
 for(const row of rows17)historyItem17(list,row)
}
function openSource17(f){
 const idx=records.findIndex(r=>r.id===f.record)
 if(idx<0){jump('facts');return}
 const r=records[idx],raw=r.text||''
 text('sourceHead17','病历原文 · '+r.id+(r.date?'　/　'+r.date:''))
 const body=$('sourceBody17');body.replaceChildren()
 if(f.name){
   const meta=document.createElement('div');meta.className='srcMeta'
   meta.textContent=[f.name,f.state,f.source,f.edited?'人工修订':''].filter(Boolean).join(' · ')
   body.append(meta)
 }
 const p=document.createElement('p');p.className='srcQuote'
 const a=f.start,b=f.end
 if(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>a&&b<=raw.length){
   p.append(raw.slice(0,a))
   const mark=document.createElement('mark');mark.textContent=raw.slice(a,b);p.append(mark)
   p.append(raw.slice(b))
 }else p.textContent=raw
 body.append(p)
 $('sourceOpen17').onclick=()=>{
   $('source17').close()
   mode15(false);switch14('left');pick(idx,true)
   const row=rows[idx]
   if(row){row.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});row.classList.add('historyTarget');setTimeout(()=>row.classList.remove('historyTarget'),1800)}
 }
 $('source17').showModal()
}
function trace17(f){
 if(!f||!f.record)return
 if(simple15())return openSource17(f)
 locate(f)
}
function invite17(){
 // Disabled in clinical mode: demo closes cleanly on the white 1-page Rp. checklist.
 const invite=$('invite17');if(invite)invite.hidden=true
}
$('stay17').onclick=()=>{invite17(false);$('next15').focus()}
$('go17').onclick=()=>{invite17(false);mode15(false)}
$('sourceClose17').onclick=()=>$('source17').close()

function task16(label){
 if(!simple15()&&taskTimer16===null)return
 const running=!!label
 $('task16').hidden=!running
 const gateLocked=!running&&step15===1&&!gatesReady28()
 for(const id of ['next15','back15','caseSelect27','hx20','med20','paste20','sort20','ocrFile','ocrBtn','note15','rx15','ok15','ai16','full15','example15','rxAdd27','rxSplit27','rxPaste27']){
   if($(id))$(id).disabled=id==='next15'?(running||gateLocked):running
 }
 if(!running){clearInterval(taskTimer16);taskTimer16=null;return}
 text('work16','Guard '+label)
 captureReel('Guard '+label)
 if(taskTimer16===null){
   const start=performance.now()
   const tick=()=>{
     const seconds=Math.floor((performance.now()-start)/1000)
     text('clock16',seconds+'s')
     if(cycle17+1<rows17.length&&seconds>=2&&seconds%2===0){
       cycle17++
       const row=rows17[cycle17]
       text('detail17',typeof row==='string'?row:row.label)
       if(!reduce)$('detail17').animate([{opacity:.25,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:260})
     }
   }
   tick();taskTimer16=setInterval(tick,1000)
 }
}
async function ai16(continueTask=false){
 if((taskTimer16!==null&&!continueTask)||busy||extracting||!ready)return
 collect17()
 render15(1,step15===1)
 task16('正在提取病历线索')
 try{
   const summary=(await live())||'核查未完成 · 请人工复核'
   log17(summary)
   text('msg15',summary)
 }catch{ text('msg15','AI 核查未完成，请人工复核') }
 finally{task16('');if(step15===1)render15(1,true)}
}
const simple15=()=>host.classList.contains('simple15')
function mode15(on){
 pauseReel()
 host.classList.toggle('simple15',on)
 text('switch15',on?'证据工作台 ↗':'返回核查单')
 if(on){assessment.close();copy15();render15(ready?1:0)}
 else {requestAnimationFrame(()=>layout(mode));if(!ready&&!extracting&&field('ok').checked)parse(false)}
}

// --- Structured Rx Table & Section 03 External Patent Verification (v0.27) ---
const COMMON_HERBS27=['当归','白芍','川芎','生地黄','白蒺藜','防风','荆芥','何首乌','生何首乌','制何首乌','黄芪','甘草','炙甘草','黄药子','海藻','党参','白术','茯苓','陈皮','山药','半夏','法半夏','姜半夏','生半夏','附子','制附子','黑顺片','丹参','三七','人参','麦冬','枸杞子','柴胡','郁金','白花蛇舌草','半枝莲','薏苡仁']
const PREP_OPTS27=['常规','未选（未标生/制）','生品','制品/炙品','麸炒','盐炙','蜜炙','姜制','法制','散剂','本院常备']
const UNIT_OPTS27=['g','mg','丸','袋','粒','片']
const DECOCT_OPTS27=['常规同煎','先煎','久煎','后下','包煎','冲服','冲服（日2次）','另炖','冲服/吞服']
const TOXIC_PREP_RE27=/何首[乌烏]|附子|川[乌烏]|草[乌烏]|半夏|南星|天南星|甘遂|[马馬][钱錢]子|白附子|巴豆/

function initDatalists27(){
 const hl=$('herbList27'),pl=$('patentList27')
 const patentNames=[...new Set((db26.rows||[]).map(r=>r.name))]
 if(hl){
   hl.replaceChildren()
   for(const n of [...new Set([...COMMON_HERBS27,...patentNames])])put(hl,'option',n)
 }
 if(pl){
   pl.replaceChildren()
   for(const n of patentNames)put(pl,'option',n)
 }
}
initDatalists27()

function defaultHospitalProduct27(name){
 const clean=(name||'').trim().replace(/[（(][^）)]*[）)]/g,'')
 const matches=(db26.rows||[]).filter(r=>r.name===clean)
 if(!matches.length)return null
 return matches.find(r=>r.region==='内地')||matches[0]
}
function needsPrepWarn27(row){
 const n=(row.name||'').trim()
 if(!n)return false
 if(/^[生制製炮法姜清黑]/.test(n))return false
 if(/[黄黃][药藥]子/.test(n))return true
 if(!TOXIC_PREP_RE27.test(n))return false
 return !row.prep||row.prep==='常规'||/未选|未标/.test(row.prep)
}
function parseRxLine27(text){
 const out=[]
 for(const chunk of (text||'').split(/[，,、;；\n]+/)){
   const s=chunk.trim().replace(/^(?:今日|当日)?(?:中药)?拟方\s*[:：]\s*/,'')
   if(!s)continue
   let decoct='常规同煎',prep='常规',dose='',unit='g'
   if(/冲服.*2次|分\s*2\s*次冲/.test(s))decoct='冲服（日2次）'
   else if(/冲服|沖服|直服/.test(s))decoct='冲服'
   else if(/先煎/.test(s))decoct='先煎'
   else if(/久煎/.test(s))decoct='久煎'
   else if(/后下|後下/.test(s))decoct='后下'
   else if(/包煎/.test(s))decoct='包煎'
   if(/散[剂劑]|直服/.test(s))prep='散剂'
   else if(/未标生|未选/.test(s))prep='未选（未标生/制）'
   const dm=s.match(/(\d+(?:\.\d+)?)\s*(mg|g|克|毫克|丸|袋|粒|片)/i)
   if(dm){dose=dm[1];unit=dm[2]==='克'?'g':dm[2]==='毫克'?'mg':dm[2]}
   const codeM=s.match(/(HKC-\d{5}|Z\d{8})/i)
   let name=s.replace(/国药准字/g,'').replace(/(HKC-\d{5}|Z\d{8})/gi,'').replace(/[（(][^）)]*[）)]/g,'').replace(/(\d+(?:\.\d+)?)\s*(mg|g|克|毫克|丸|袋|粒|片)/gi,'').trim()
   if(!name)continue
   let productId=codeM?codeM[1].toUpperCase():'',isHospitalDefault=false
   if(!productId){
     const hosp=defaultHospitalProduct27(name)
     if(hosp){productId=hosp.id;isHospitalDefault=true;prep='本院常备';if(!dose){dose='1';unit='丸'}if(decoct==='常规同煎')decoct='冲服/吞服'}
   }
   if(prep==='常规'&&TOXIC_PREP_RE27.test(name)&&!/^[生制製炮法姜清黑]/.test(name))prep='未选（未标生/制）'
   out.push({name,prep,dose,unit,decoct,productId,isHospitalDefault})
 }
 return out
}
function rowToDraftToken27(r){
 const name=(r.name||'').trim()
 if(!name)return ''
 if(r.productId)return name+' '+r.productId
 const prepPrefix=(r.prep==='生品'&&!/^生/.test(name))?'生':(r.prep==='制品/炙品'&&!/^[制製炙]/.test(name))?'制':''
 const base=prepPrefix+name
 const dose=r.dose?(r.dose+(r.unit||'g')):''
 const extra=(r.prep==='散剂'||/冲服/.test(r.decoct||''))?'（散剂冲服）':''
 return (base+(dose?' '+dose:'')+extra).trim()
}
function candTraceDiff28(tr){
 if(!tr||!Array.isArray(tr.herbs))return []
 const out=[]
 const fmt=h=>h.name+' '+(h.dose||'')+(h.unit||'g')+(h.prep&&h.prep!=='常规'?'（'+h.prep+'）':'')
 const cur=(rxMeta27.rows||[]).filter(r=>r&&r.name)
 for(const ch of tr.herbs){
   const m=cur.find(r=>r.name===ch.name)
   if(!m){out.push('删去 '+fmt(ch));continue}
   const a=[],b=[]
   if(String(m.dose||'')!==String(ch.dose||'')){a.push(ch.dose+ch.unit);b.push(m.dose+m.unit)}
   if((m.prep||'常规')!==(ch.prep||'常规')){a.push(ch.prep);b.push(m.prep)}
   if(a.length)out.push('调整 '+ch.name+'：'+a.join('、')+' → '+b.join('、'))
 }
 for(const r of cur){if(!tr.herbs.some(h=>h.name===r.name))out.push('新增 '+fmt(r))}
 return out
}
function syncRxFromTable27(triggerCheck=true,fromCand=false){
 if(!fromCand&&rxMeta27.candTrace27){rxMeta27.candTrace27.changes=candTraceDiff28(rxMeta27.candTrace27);if(typeof renderCandTrace28==='function')renderCandTrace28()}
 rxMeta27.formula={
   name:rxMeta27.formula?.name||'',
   form:$('rxForm27')?.value||'汤剂',
   dailyDoses:$('rxFreq27')?.value||'每日 1 剂，分 2 次服',
   decoct:$('rxDecoct27')?.value||'水煎服',
   days:Number($('rxDays27')?.value)||7,
   extraNote:rxMeta27.formula?.extraNote||''
 }
 const tokens=rxMeta27.rows.map(rowToDraftToken27).filter(Boolean)
 const joined=tokens.join('、')
 $('rx15').value=joined
 field('draft').value=joined
 if(triggerCheck){
   if(typeof resetSignoff28==='function')resetSignoff28()
   if(!playback)select22(-1)
   if(ready){invalidate();delete answers['D1.composition'];check('拟方更新')}
 }
}
function renderRxTable27(){
 const tbody=$('rxBody27')
 if(!tbody)return
 tbody.replaceChildren()
 const rows=rxMeta27.rows
 if(!rows.length){
   const tr=put(tbody,'tr','')
   const td=put(tr,'td','暂未录入药味，可点击上方「＋ 添加药味」或在快捷录方栏粘贴整行。')
   td.colSpan=5;td.style.color='#87a8b8';td.style.textAlign='center';td.style.padding='12px'
 }
 rows.forEach((r,idx)=>{
   const tr=put(tbody,'tr','')
   // Col 1: Herb Name + optional hospital-stock patent medicine badge (NEVER prints #Z20044273 after name!)
   const td1=put(tr,'td','')
   const nameIn=put(td1,'input','')
   nameIn.value=r.name||'';nameIn.setAttribute('list','orb-herbList27');nameIn.placeholder='药名'
   nameIn.setAttribute('aria-label','第'+(idx+1)+'味药名')
   nameIn.onchange=()=>{
     r.name=nameIn.value.trim()
     const hosp=defaultHospitalProduct27(r.name)
     if(hosp){r.productId=hosp.id;r.isHospitalDefault=true;r.prep='本院常备';if(!r.dose){r.dose='1';r.unit='丸'}}
     else {r.productId='';r.isHospitalDefault=false;if(TOXIC_PREP_RE27.test(r.name)&&!/^[生制製炮法姜清黑]/.test(r.name))r.prep='未选（未标生/制）'}
     renderRxTable27();syncRxFromTable27(true)
   }
   const patentOpts=(db26.rows||[]).filter(p=>p.name===(r.name||'').trim())
   if(patentOpts.length){
     const tag=put(td1,'div','','hospTag27')
     const cur=patentOpts.find(p=>p.id===r.productId)||patentOpts[0]
     put(tag,'span',r.isHospitalDefault?'本院常备规格':'已选：'+cur.region+'·'+cur.form)
     const sw=put(tag,'button','切换规格')
     sw.type='button'
     sw.onclick=()=>{
       const out=modal(r.name+' · 院内/厂家规格切换')
       put(out,'small','本院拟方默认按本院常备规格核对，不强制手选批准文号。如需核对病人院外自带药，请使用「03 在用西药与院外自用」包装核对。')
       for(const p of patentOpts){
         const b=put(out,'button',(p.id===r.productId?'✓ ':'')+p.region+' · '+p.form+' · '+p.holder+'（成分：'+p.items.join('、')+'）','option')
         b.type='button'
         b.onclick=()=>{r.productId=p.id;r.isHospitalDefault=(p.region==='内地');$('modal').close();renderRxTable27();syncRxFromTable27(true)}
       }
     }
   }
   // Col 2: Processing / Prep spec (highlighted amber when toxic herb lacks prep)
   const td2=put(tr,'td','')
   const prepSel=put(td2,'select','')
   prepSel.setAttribute('aria-label',r.name+'炮制规格')
   const prepList=PREP_OPTS27.includes(r.prep)?PREP_OPTS27:[r.prep,...PREP_OPTS27].filter(Boolean)
   opts(prepSel,prepList)
   prepSel.value=r.prep||'常规'
   if(needsPrepWarn27(r))prepSel.classList.add('prepWarn27')
   prepSel.onchange=()=>{r.prep=prepSel.value;renderRxTable27();syncRxFromTable27(true)}
   // Col 3: Single dose + unit
   const td3=put(tr,'td','')
   const dw=put(td3,'div','','doseWrap27')
   const doseIn=put(dw,'input','')
   doseIn.type='text';doseIn.inputMode='decimal';doseIn.value=r.dose||'';doseIn.placeholder='量'
   doseIn.setAttribute('aria-label',r.name+'单剂量')
   doseIn.onchange=()=>{r.dose=doseIn.value.trim();syncRxFromTable27(true)}
   const unitSel=put(dw,'select','')
   unitSel.setAttribute('aria-label',r.name+'单位')
   opts(unitSel,UNIT_OPTS27);unitSel.value=r.unit||'g'
   unitSel.onchange=()=>{r.unit=unitSel.value;syncRxFromTable27(true)}
   // Col 4: Individual decoction method
   const td4=put(tr,'td','')
   const decSel=put(td4,'select','')
   decSel.setAttribute('aria-label',r.name+'煎服法')
   const decList=DECOCT_OPTS27.includes(r.decoct)?DECOCT_OPTS27:[r.decoct,...DECOCT_OPTS27].filter(Boolean)
   opts(decSel,decList);decSel.value=r.decoct||'常规同煎'
   decSel.onchange=()=>{r.decoct=decSel.value;syncRxFromTable27(true)}
   // Col 5: Delete
   const td5=put(tr,'td','')
   const del=put(td5,'button','×','delRow27')
   del.type='button';del.title='删除此味药'
   del.onclick=()=>{rxMeta27.rows.splice(idx,1);renderRxTable27();syncRxFromTable27(true)}
 })
 if($('rxForm27')&&rxMeta27.formula){
   const f=rxMeta27.formula
   if([...$('rxForm27').options].some(o=>o.value===f.form))$('rxForm27').value=f.form
   $('rxFreq27').value=f.dailyDoses||'每日 1 剂，分 2 次服'
   $('rxDecoct27').value=f.decoct||'水煎服'
   $('rxDays27').value=f.days||7
 }
}
for(const id of ['rxForm27','rxFreq27','rxDecoct27','rxDays27']){
 if($(id))$(id).onchange=()=>syncRxFromTable27(true)
}
if($('rxAdd27'))$('rxAdd27').onclick=()=>{
 rxMeta27.rows.push({name:'',prep:'常规',dose:'10',unit:'g',decoct:'常规同煎'})
 renderRxTable27()
}
if($('rxSplit27'))$('rxSplit27').onclick=()=>{
 const raw=$('rxPaste27').value.trim()
 if(!raw)return
 const parsed=parseRxLine27(raw)
 if(!parsed.length)return
 rxMeta27.rows=rxMeta27.rows.concat(parsed)
 $('rxPaste27').value=''
 renderRxTable27();syncRxFromTable27(true)
}
if($('rxPaste27'))$('rxPaste27').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('rxSplit27').click()}}

// --- Rule-based Candidate Formula Drafting (deterministic, explainable, clinician-confirmed) ---
// Templates are transparent base formulas anchored to the project's own synthetic demo cases.
// Every herb carries a single-herb rationale; any herb hitting an active risk signal is REMOVED
// with an explicit reason. Candidates are NEVER auto-filled: clinician checks each herb and adopts.
const CAND_TEMPLATES27=[
 {id:'jianpi',name:'健脾益气基础方',fit:/乏力|纳差|便溏|术后|间歇|脾虚|复诊|常规|低风险/,
  why:'对应脾虚气虚、术后/间歇期扶正健脾，源自低风险直通示例，避开活血与肝毒药味。',
  herbs:[
   {name:'黄芪',prep:'常规',dose:'15',unit:'g',decoct:'常规同煎',why:'补中益气、扶正固本'},
   {name:'白术',prep:'麸炒',dose:'10',unit:'g',decoct:'常规同煎',why:'健脾燥湿、助运'},
   {name:'茯苓',prep:'常规',dose:'12',unit:'g',decoct:'常规同煎',why:'健脾渗湿、宁心'},
   {name:'陈皮',prep:'常规',dose:'6',unit:'g',decoct:'常规同煎',why:'理气健脾、和胃'},
   {name:'山药',prep:'常规',dose:'15',unit:'g',decoct:'常规同煎',why:'补脾益肺、顾护胃黏膜'}]},
 {id:'yangxue',name:'养血祛风止痒方',fit:/瘙痒|瘾疹|风燥|皮肤|皮疹|止痒/,
  why:'对应血虚风燥型皮肤瘙痒（当归饮子思路）；活血与肝毒药味按当前风险自动剔除。',
  herbs:[
   {name:'当归',prep:'常规',dose:'10',unit:'g',decoct:'常规同煎',why:'养血活血、润燥止痒'},
   {name:'白芍',prep:'常规',dose:'10',unit:'g',decoct:'常规同煎',why:'养血柔肝、缓急'},
   {name:'川芎',prep:'常规',dose:'6',unit:'g',decoct:'常规同煎',why:'活血行气、祛风'},
   {name:'生地黄',prep:'常规',dose:'12',unit:'g',decoct:'常规同煎',why:'清热凉血、养阴润燥'},
   {name:'白蒺藜',prep:'常规',dose:'10',unit:'g',decoct:'常规同煎',why:'祛风明目、止痒'},
   {name:'防风',prep:'常规',dose:'9',unit:'g',decoct:'常规同煎',why:'祛风解表、止痒'},
   {name:'荆芥',prep:'常规',dose:'9',unit:'g',decoct:'常规同煎',why:'疏风止痒'},
   {name:'黄芪',prep:'常规',dose:'15',unit:'g',decoct:'常规同煎',why:'益气固表、扶正'},
   {name:'甘草',prep:'常规',dose:'6',unit:'g',decoct:'常规同煎',why:'调和诸药'},
   {name:'何首乌',prep:'未选（未标生/制）',dose:'15',unit:'g',decoct:'常规同煎',why:'补肝肾、益精血（生制须明确）'},
   {name:'黄药子',prep:'散剂',dose:'6',unit:'g',decoct:'冲服（日2次）',why:'散结（肝毒高危，通常剔除）'}]},
 {id:'wenzhong',name:'温中健脾和胃方',fit:/畏寒|肢冷|便溏|纳差|虚寒|胃炎/,
  why:'对应脾胃虚寒、纳差便溏；含海藻时与甘草十八反按规则核避。',
  herbs:[
   {name:'党参',prep:'常规',dose:'15',unit:'g',decoct:'常规同煎',why:'补中益气、健脾'},
   {name:'白术',prep:'麸炒',dose:'10',unit:'g',decoct:'常规同煎',why:'健脾燥湿'},
   {name:'茯苓',prep:'常规',dose:'12',unit:'g',decoct:'常规同煎',why:'健脾渗湿'},
   {name:'陈皮',prep:'常规',dose:'6',unit:'g',decoct:'常规同煎',why:'理气健脾、和胃'},
   {name:'山药',prep:'常规',dose:'15',unit:'g',decoct:'常规同煎',why:'补脾益肺'},
   {name:'海藻',prep:'常规',dose:'10',unit:'g',decoct:'常规同煎',why:'软坚散结（与甘草同方须核十八反）'}]}
]
// Derive forbidden herbs + explicit, traceable reasons from 01-03 text and current L1/L2 cards.
const BOX_LABEL27=['01 主诉症状','02 既往史与基线','03 在用西药']
function candLines27(){
 const out=[]
 const ids=['note15','hx20','med20']
 ids.forEach((id,i)=>{
   for(const line of (($(id)?.value)||'').split(/\r?\n/)){
     if(line.trim())out.push({box:i,boxLabel:BOX_LABEL27[i],text:line.trim()})
   }
 })
 return out
}
function candRisk27(){
 const lines=candLines27()
 const txt=lines.map(l=>l.text).join('\n')
 const forb=new Map() // name -> {why, kind, quotes[], ruleIds[]}
 const ban=(name,why,kind,quotes,ruleIds)=>{if(!forb.has(name))forb.set(name,{name,why,kind,quotes:[...new Set((quotes||[]).slice(0,2))],ruleIds:[...new Set(ruleIds||[])]})}
 // 1. Active L1 / red-gate cards that involve specific formula herbs (traceable to rule + facts).
 for(const c of (alerts||[])){
   if(!(c.level==='L1'||c.redGate))continue
   const factQuotes=(c.refs||[]).map(id=>(facts||[]).find(f=>f.id===id)).filter(Boolean).map(f=>f.raw)
   for(const h of (c.rx||[])){
     const nm=String(h).replace(/\s*\d.*$/,'')
     const q=factQuotes.length?factQuotes:[lines.find(l=>l.text.includes(nm))?.text].filter(Boolean)
     ban(nm,'命中高危红灯「'+(c.title||c.id)+'」，须先剔除或双签','rule-card',q,[c.id])
   }
 }
 // 2. Text signals from 01–03, each carrying the exact original line(s) it matched.
 const signals=[
   {key:'anticoag',re:/利伐沙班|华法林|阿哌沙班|达比加群|依诺肝素|氯吡格雷|阿司匹林|抗凝/,why:'抗凝/胃黏膜出血基线，活血药须留意出血风险',herbs:['当归','川芎','三七','丹参']},
   {key:'gastritis',re:/胃炎|黑便|呕血|消化道出血/,why:'既往胃炎/消化道出血基线，活血药须留意出血风险',herbs:['当归','川芎','三七','丹参']},
   {key:'liver',re:/伊立替康|肝功|肝损伤|胆红素|黄疸|瘙痒|胆道支架|胆道梗阻|ALT|AST|TBIL/i,why:'肝毒性/肝功或胆道风险基线，须先排除并保证监测',herbs:['黄药子','生何首乌','何首乌','土三七']}
 ]
 for(const s of signals){
   const q=lines.filter(l=>s.re.test(l.text)).map(l=>l.boxLabel+'：'+l.text)
   if(!q.length)continue
   for(const n of s.herbs){const prev=forb.get(n);if(prev){prev.quotes=[...new Set([...prev.quotes,...q])].slice(0,2)}else ban(n,s.why,s.key,q,[])}
 }
 // 3. Toxic herbs requiring explicit processing — excluded from auto-draft by default.
 for(const n of ['附子','川乌','草乌','半夏','天南星','甘遂','马钱子'])ban(n,'毒性列管药材，须医师另行核定炮制与剂量，不进入自动草稿','toxic-policy',[],[])
 return {lines,txt,forb,anticoag:signals[0].re.test(txt),gastritis:signals[1].re.test(txt),liver:signals[2].re.test(txt)}
}
function buildCandidates27(){
 const risk=candRisk27()
 const scored=CAND_TEMPLATES27.map(t=>{
   const matches=risk.lines.map(l=>({l,kw:(l.text.match(new RegExp(t.fit.source,t.fit.flags.includes('i')?'i':'','g'))||[])})).filter(m=>m.kw.length)
   return {t,matches,score:matches.reduce((a,m)=>a+m.kw.length,0)}
 })
 const matched=scored.filter(x=>x.score>0).sort((a,b)=>b.score-a.score)
 const chosen=(matched.length?matched:scored).slice(0,2)
 return chosen.map(({t,matches})=>{
   const rows=[],avoid=[]
   let hasGanCao=false,hasHaiZao=false
   for(const h of t.herbs){
     if(risk.forb.has(h.name)){avoid.push(risk.forb.get(h.name));continue}
     if(h.name==='甘草')hasGanCao=true
     if(h.name==='海藻')hasHaiZao=true
     rows.push({...h})
   }
   // Eighteen Incompatibilities: 甘草 × 海藻 — keep the earlier herb, drop the later with reason.
   if(hasGanCao&&hasHaiZao){
     const gz=rows.findIndex(r=>r.name==='甘草'),hz=rows.findIndex(r=>r.name==='海藻')
     const drop=gz>=0&&hz>=0?(gz<=hz?'海藻':'甘草'):null
     if(drop){const i=rows.findIndex(r=>r.name===drop)
       if(i>=0){avoid.push({name:drop,why:'十八反：甘草 × 海藻配伍须复核，草稿先行规避',kind:'incompat',quotes:['模板内同时含甘草与海藻'],ruleIds:['CN25-GC']});rows.splice(i,1)}}
   }
   const uniqAvoid=avoid.filter((a,i)=>avoid.findIndex(b=>b.name===a.name)===i)
   const basis=matches.length
     ?{mode:'matched',lines:matches.map(m=>({boxLabel:m.l.boxLabel,text:m.l.text,kw:m.kw}))}
     :{mode:'fallback',lines:[],reason:'01–03 未命中证型关键词，默认列出全部基础模板供医师参考'}
   const reason=matches.length?t.why+'（已剔除 '+uniqAvoid.length+' 味风险药）':t.why
   return {id:t.id,name:t.name,why:reason,rows,avoid:uniqAvoid,basis}
 })
}
function renderCandTraceBox28(parent,tr){
 if(!tr)return
 const box=put(parent,'div','','candTraceBox28')
 box.style.cssText='margin-top:8px;padding:8px 10px;border-radius:8px;border:1px dashed rgba(143,216,204,.35);background:rgba(15,118,110,.06);font-size:12px;color:#cfe9e4;line-height:1.55'
 put(box,'b',tr.basis?.mode==='fallback'?'为什么出这个方：默认模板（未命中证型关键词）':'为什么出这个方：命中病历原文，匹配规则模板「'+tr.templateName+'」')
 if(tr.basis?.lines?.length){
   const ul=put(box,'ul','');ul.style.cssText='margin:4px 0;padding-left:16px'
   for(const l of tr.basis.lines){
     const li=put(ul,'li','')
     put(li,'span',l.boxLabel+'：'+l.text+' ')
     const s=put(li,'small','（命中词：'+l.kw.join('、')+'）');s.style.cssText='color:#8fd8cc'
   }
 }else if(tr.basis?.reason)put(box,'div',tr.basis.reason)
 put(box,'div',(tr.at?'逐味依据（采纳草稿快照）：':'逐味依据：')+tr.herbs.map(h=>h.name+' '+(h.dose||'')+(h.unit||'g')+'（'+h.why+'）').join('；'))
 const changes=tr.changes||[]
 if(changes.length){
   const mod=put(box,'div','医师后续调整（相对采纳草稿，共 '+changes.length+' 处）：','candMod28')
   mod.style.cssText='margin-top:4px;color:#fbbf24;font-weight:600'
   const ul=put(box,'ul','');ul.style.cssText='margin:2px 0;padding-left:16px;color:#fde68a'
   for(const c of changes)put(ul,'li',c)
 }else if(tr.at)put(box,'div','当前 04 拟方与采纳草稿一致（'+tr.herbs.length+' 味，未再改动）。')
 if(tr.avoided?.length){
   put(box,'div','已规避：'+tr.avoided.length+' 味 · 规避了什么、为什么：')
   const ul=put(box,'ul','');ul.style.cssText='margin:2px 0 0;padding-left:16px'
   for(const a of tr.avoided){
     const li=put(ul,'li','')
     li.append(a.name+' — '+a.why)
     if(a.quotes?.length){const s=put(li,'small','　依据：'+a.quotes.join('；'));s.style.cssText='display:block;color:#9fb6c4'}
     if(a.ruleIds?.length){const s=put(li,'small','　关联规则：'+a.ruleIds.join('、'));s.style.cssText='display:block;color:#f0c987'}
   }
 }
 return box
}
function renderCandidates27(){
 const out=$('candOut27');if(!out)return
 out.hidden=false;out.replaceChildren()
 const head=put(out,'div','','candHead27')
 put(head,'strong','自动拟候选方 · 规则辅助草稿（可溯源）')
 const close=put(head,'button','收起');close.type='button';close.onclick=()=>{out.hidden=true}
 put(out,'p','按 01–03 病历与当前已命中的风险信号生成，逐味附依据、主动剔除禁忌药味，并给出可追溯的来源原文与规避理由。候选方不构成处方建议，须医师逐味确认并签核。','candNote27')
 const cands=buildCandidates27()
 let any=false
 for(const c of cands){if(!c.rows.length)continue;any=true
   const card=put(out,'div','','candCard27')
   put(card,'h4',c.name)
   put(card,'p',c.why,'candWhy27')
   // Pre-adoption trace: why this template and which source lines matched
   renderCandTraceBox28(card,{templateName:c.name,basis:c.basis,herbs:c.rows,avoided:c.avoid})
   const list=put(card,'div','','candHerbs27')
   list.style.marginTop='8px'
   const checks=[]
   for(const h of c.rows){
     const lbl=put(list,'label','')
     const cb=put(lbl,'input','');cb.type='checkbox';cb.checked=true
     checks.push({cb,h})
     lbl.append(' '+h.name+' '+(h.dose||'')+(h.unit||'g'))
     const sm=put(lbl,'small','（'+h.why+'）');sm.title=h.why
   }
   const acts=put(card,'div','','candActs27')
   const apply=put(acts,'button','采纳已勾选药味填入 04 拟方表','candApply27');apply.type='button'
   const sync=()=>{apply.disabled=!checks.some(x=>x.cb.checked)}
   for(const x of checks)x.cb.onchange=sync
   const allBtn=put(acts,'button','全选/全不选');allBtn.type='button'
   allBtn.onclick=()=>{const on=!checks.every(x=>x.cb.checked);for(const x of checks)x.cb.checked=on;sync()}
   apply.onclick=()=>{
     const chosen=checks.filter(x=>x.cb.checked)
     const adopt=chosen.map(x=>({...x.h}))
     if(!adopt.length)return
     // Build trace from EXACTLY the confirmed herbs, plus the full candidate context
     const trace={
       templateId:c.id,templateName:c.name,basis:c.basis,
       herbs:chosen.map(x=>({name:x.h.name,dose:x.h.dose,unit:x.h.unit,prep:x.h.prep,decoct:x.h.decoct,why:x.h.why})),
       avoided:c.avoid,
       at:new Date().toLocaleString('zh-CN')
     }
     rxMeta27.candTrace27=trace
     rxMeta27.rows=adopt
     rxMeta27.formula={...(rxMeta27.formula||{}),name:c.name+'（候选草稿）'}
     log17({label:'候选方采纳 · '+c.name+' · '+adopt.length+' 味 · 已规避 '+c.avoid.length+' 味（可溯源）',target:()=>{ $('candTrace28')?.scrollIntoView({behavior:'smooth',block:'center'}) }})
     renderRxTable27();syncRxFromTable27(true,true)
     renderCandTrace28()
     if($('candTrace28'))$('candTrace28').open=true
     out.hidden=true
     text('msg15','已采纳候选草稿 '+adopt.length+' 味 · 溯源已留存，请核对并签核')
   }
   sync()
 }
 if(!any)put(out,'p','当前暂无可生成的候选方，请核对 01–03 病历或直接录入拟方。','candNote27')
}
function renderCandTrace28(){
 let box=$('candTrace28')
 if(!box){
   const anchor=$('candOut27');if(!anchor||!anchor.parentNode)return
   box=document.createElement('details');box.id='orb-candTrace28';box.className='candTrace28'
   box.style.cssText='margin:6px 0;padding:8px 12px;border-radius:9px;border:1px solid rgba(16,185,129,.35);background:rgba(16,185,129,.06)'
   anchor.parentNode.insertBefore(box,anchor.nextSibling)
 }
 box.replaceChildren()
 const tr=rxMeta27.candTrace27
 if(!tr){box.hidden=true;return}
 tr.changes=candTraceDiff28(tr)
 box.hidden=false
 const sum=put(box,'summary','候选方溯源 · '+tr.templateName+'（'+tr.herbs.length+' 味 · '+tr.at+'）');sum.style.cssText='cursor:pointer;color:#9ce7dc;font-size:12.5px;font-weight:600'
 renderCandTraceBox28(box,tr)
}
window.guardCandTrace28=()=>{const tr=rxMeta27.candTrace27;if(!tr)return null;return {...tr,changes:candTraceDiff28(tr)}}
if($('candBtn27'))$('candBtn27').onclick=()=>renderCandidates27()

// --- Gate 2: Mandatory physician sign-off before prescription output ---
let syncGate27=null
let signoff28={name:'',confirmed:false,stamp:''}
window.guardSignoff28=()=>signoff28
const signoffReady28=()=>!!(signoff28.name.trim().length>=2&&signoff28.confirmed&&signoff28.stamp)
const gatesReady28=()=>(!redGateAlerts(alerts).length||(gate27.confirmed&&gate27.reason.trim().length>=2))&&signoffReady28()
function resetSignoff28(){signoff28={name:'',confirmed:false,stamp:''}}
window.guardGatesReady28=gatesReady28
window.guardResetSignoff28=resetSignoff28
function renderSignoff28(box){
 box=box||$('signoff28');if(!box)return
 box.id='orb-signoff28'
 box.replaceChildren()
 const ready=signoffReady28();box.classList.toggle('ready',ready)
 put(box,'div','第二关 · 执业医师确认与签核','signHead27')
 put(box,'p','本系统仅作处方前风险预览，不自动开方、不取代 HIS 正式处方与法定 CA 电子签章。无论有无高危红灯，输出处方（复制回贴 HIS / 列印 Rp. 附单）前均须执业医师逐味核对并签核留痕。','signDesc27')
 const row=put(box,'div','','signRow27')
 const nameLbl=put(row,'label','')
 put(nameLbl,'span','执业医师签名：')
 const nameIn=put(nameLbl,'input','');nameIn.type='text';nameIn.maxLength=40;nameIn.placeholder='输入医师姓名 / 工号'
 nameIn.value=signoff28.name
 const dateLbl=put(row,'label','')
 put(dateLbl,'span','签核日期：')
 const dateTxt=put(dateLbl,'span',signoff28.stamp||'签核时自动生成')
 const chkLbl=put(box,'label','我已逐味核对 04 拟方的药名、炮制、剂量与煎服法，知悉上述风险提示，确认对本处方承担执业医师责任','signChk27')
 const chk=put(chkLbl,'input','');chk.type='checkbox';chk.checked=signoff28.confirmed
 const state=put(box,'div',ready?'✓ 医师签核完成 · 可复制处方回贴 HIS 或列印 Rp. 附单':'待医师签名并勾选责任确认后方可输出处方','signState27')
 const sync=()=>{
   signoff28.name=nameIn.value.trim()
   signoff28.confirmed=chk.checked
   const base=signoff28.name.trim().length>=2&&signoff28.confirmed
   signoff28.stamp=base?(signoff28.stamp||new Date().toLocaleDateString('zh-CN')):''
   dateTxt.textContent=signoff28.stamp||'签核时自动生成'
   const ok=signoffReady28();box.classList.toggle('ready',ok)
   state.textContent=ok?'✓ 医师签核完成 · 可复制处方回贴 HIS 或列印 Rp. 附单':'待医师签名并勾选责任确认后方可输出处方'
   state.style.color=ok?'#6ee7b7':'#f0c987'
   if(typeof syncGate27==='function')syncGate27()
 }
 nameIn.oninput=sync;chk.onchange=sync
 box.dataset.ready=String(ready)
}

// Section 03: Optional External Patent Medicine Verification (Z vs HKC)
function refreshExtCodes27(){
 const name=($('extInput27')?.value||'').trim()
 const sel=$('extCode27')
 if(!sel)return
 sel.replaceChildren()
 const list=(db26.rows||[]).filter(p=>!name||p.name.includes(name))
 if(!list.length){put(sel,'option','未找到匹配包装编号');return}
 for(const p of list.slice(0,30)){
   const o=put(sel,'option',p.region+' · '+p.name+' · '+p.id+' · '+p.form+' ('+p.holder+')')
   o.value=p.id
 }
}
function renderExt27(){
 const box=$('extList27')
 if(!box)return
 box.replaceChildren()
 for(const [i,p] of (rxMeta27.externalProducts||[]).entries()){
   const chip=put(box,'span','','extChip27')
   chip.append(p.region+' · '+p.name+' '+p.id+'（'+p.items.slice(0,4).join('、')+(p.items.length>4?'等':'')+'）')
   const x=put(chip,'button','×')
   x.type='button';x.onclick=()=>{resetSignoff28();rxMeta27.externalProducts.splice(i,1);renderExt27();if(ready)check('院外中成药更新')}
 }
}
if($('extInput27')){$('extInput27').oninput=refreshExtCodes27;refreshExtCodes27()}
if($('extAdd27'))$('extAdd27').onclick=()=>{
 const id=$('extCode27')?.value
 const found=(db26.rows||[]).find(p=>p.id===id)
 if(!found)return
 if(!rxMeta27.externalProducts.some(x=>x.id===found.id)){
   resetSignoff28()
   rxMeta27.externalProducts.push(found)
   renderExt27()
   if(ready)check('新增院外中成药 '+found.id)
 }
}

// --- Unified Single Demo Case Switcher (#orb-caseSelect27) ---
function populateCaseSelect27(){
 const sel=$('caseSelect27')
 if(!sel)return
 sel.replaceChildren()
 const gDemo=put(sel,'optgroup','');gDemo.label='核心门诊演示病例'
 const gDev=put(sel,'optgroup','');gDev.label='开发测试集（折叠收纳）'
 cases22.forEach((c,i)=>{
   const meta=c[4]||{}
   const opt=put(meta.group==='dev'?gDev:gDemo,'option',meta.label||c[1])
   opt.value='case:'+i
 })
}
populateCaseSelect27()

function loadCase27(i){
 const c=cases22[i]
 if(!c||taskTimer16!==null)return
 resetSignoff28();clear();field('sample').selectedIndex=samples.length-1
 const meta=c[4]||{}
 rxMeta27={
   rows:(meta.rows||parseRxLine27(c[3])).map(r=>({...r})),
   formula:{...(meta.formula||{name:'',form:'汤剂',dailyDoses:'每日 1 剂，分 2 次服',decoct:'水煎服',days:7,extraNote:''})},
   externalProducts:[...(meta.externalProducts||[])],
   diagnosis:meta.diagnosis||'',
   date:meta.date||''
 }
 field('input').value=c[2]
 field('ok').checked=true
 $('paste20').value='';mapped20=null
 select22(i)
 renderRxTable27();renderExt27();syncRxFromTable27(false)
 copy15();render15(0)
 if($('caseSelect27'))$('caseSelect27').value='case:'+i
}

if($('caseSelect27'))$('caseSelect27').onchange=()=>{
 const v=$('caseSelect27').value
 if(v.startsWith('case:'))loadCase27(Number(v.slice(5)))
 else if(v.startsWith('sample:')){
   const idx=Number(v.slice(7))
   resetSignoff28();select22(-1)
   clear();field('sample').selectedIndex=idx
   rxMeta27={rows:parseRxLine27('黄芪 15g、陈皮 6g'),formula:{name:'基础方',form:'汤剂',dailyDoses:'每日 1 剂，分 2 次服',decoct:'水煎服',days:7,extraNote:''},externalProducts:[],diagnosis:'',date:''}
   field('input').value=samples[idx];field('ok').checked=true
   renderRxTable27();renderExt27();syncRxFromTable27(false)
   copy15();render15(0)
 }
}

const parts20=['note15','hx20','med20']
let mapped20=null
/* ---- v0.28 intake refinement: preclean + section-aware routing + doc-type gate ---- */
const NOISE28=[
 /^(?:临床|门诊|住院|急诊)?(?:复诊)?(?:病历|检验|检查|报告|超声|CT|病理|诊断|便签)\s*(?:记录|报告单|单|书)?(?:\s*[（(].*[）)])?\s*$/i,
 /^(?:家属口述)?(?:用药)?便签(?:\s*[（(].*[）)])?\s*$/,
 /^(?:姓名|性别|年龄|就诊日期|病历号|门诊号|住院号|科别|标本|送检|床号|联系电话|检查号|报告日期|仪器|设备|送检医师|送诊医师|患者|测试患者|脱敏)\s*[:：]/,
 /^日期\s*[:：]\s*(?:19|20)?\d{2}[-/.年]\d{1,2}[-/.月]\d{1,2}日?\s*$/,
 /^(?:测试患者|患者|脱敏)(?:\s*[（(].*[）)])?\s*$/,
 /^(?:SYN-[A-Z0-9-]+|(?:19|20)\d\d[-/.]\d{1,2}[-/.]\d{1,2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s*$/i,
 /^(?:合成|SYNTHETIC|THETIC|TEST\s*[\.．]?\s*ONLY|TEST\.ONLY)/i,
 /软件测试|仅供本院医生|不作证明用|非真实患者|非真实病历|仅供合成|仅限合成|虚构家属叙述/,
 /^(?:(?:医师签名|复核|审核|报告医师|诊断医师|签名)\s*[:：]?[\s_＿—\-]*)+$/,
 /^\*{3,}|温馨提示|胶片费|扫码浏览|二维码|^(?:检验项目|结果|参考范围|参考区间|单位|提示)\s*$/
]
const SECTION28=[
 {re:/^(?:主诉|当前主诉与症状)\s*[:：]?\s*$/,slot:0},
 {re:/^(?:现病史|病史)\s*[:：]?\s*$/,slot:1},
 {re:/^(?:既往史(?:与肿瘤基线)?|肿瘤基线|既往)\s*[:：]?\s*$/,slot:1},
 {re:/^(?:在用西药与院外自用|在用西药|用药史|目前用药|伴随用药)\s*[:：]?\s*$/,slot:2},
 {re:/^(?:今日拟方|当日拟方|今日中药拟方)/,slot:3}
]
const RX28=/^\s*(?:今日|当日|今日中药)?(?:中药)?(?:拟方|处方|开方)\s*[:：]\s*(.+)$/
function isNoise28(line){
 const t=line.trim()
 return !t||NOISE28.some(p=>p.test(t))
}
function preclean28(text){
 const kept=[],dropped=[]
 for(const line of text.split(/\r?\n/)){
   if(!line.trim())continue
   if(isNoise28(line))dropped.push(line.trim())
   else kept.push(line)
 }
 return {kept,dropped}
}
function docType28(lines){
 const joined=lines.join('\n')
 const hasNarrative=/主诉|现病史|既往史|拟方|服用|否认|瘙痒|乏力|黄疸|肿块|化疗|支架|口述/.test(joined)
 const hasRx=lines.some(l=>RX28.test(l))
 if(hasNarrative||hasRx)return 'narrative'
 const tableHeaders=/检验项目|参考范围|参考区间|超声所见|影像所见|影像诊断|检查部位|检查设备|检验报告单|检查报告单|超声检查|CT诊断|病理诊断/.test(joined)
 const numericRatio=lines.length?lines.filter(l=>/^\s*\d+(?:\.\d+)?\s*$/.test(l)).length/lines.length:0
 if(tableHeaders||numericRatio>=0.25)return 'report'
 return 'unknown'
}
const SYNTHETIC28=/合成|仅供.{0,8}测试|非真实(?:病历|患者|资料)|虚构|演示|SYNTHETIC|THETIC|TEST\s*[\.．]?\s*ONLY|SYN-\d|测试患者|仅供软件/i
let synthConfirmed28=false
function hasSynthetic28(text){return SYNTHETIC28.test(text||'')}
function renderSynthGate28(el,onConfirm){
 const chk=put(el,'label','我已核对原图，确认这是合成测试资料、未上传真实患者信息','ocrConfirm28')
 const input=document.createElement('input');input.type='checkbox'
 chk.prepend(input)
 input.onchange=()=>{if(input.checked){synthConfirmed28=true;if(onConfirm)onConfirm()}}
 return input
}
function sectionSlot28(line,section){
 const t=line.trim()
 if(/院外自带|院外自用|包装编号|国药准字|HKC|附子理中丸|香砂六君丸|中成药|自带药/.test(t))return 2
 if(/用药|服用|方案|现用|目前使用|西药|保健品|利伐沙班|伊立替康|圣约翰草|抗凝|化疗|taking|treatment/i.test(t))return 2
 if(/既往|病史|分期|基线|PDAC|胰腺|胃炎|化验|肝功|PLT|ALT|TBIL|CA19|支架|术后/.test(t))return 1
 if(/主诉|症状|瘙痒|肿大|黑便|发热|畏寒|便溏|乏力|黄疸|腹痛|肿块/.test(t))return 0
 return section
}
function partition20(raw,labels=[]){
 const bins=[[],[],[]]
 let section=0,li=0
 for(const line of raw.split(/\r?\n/)){
   if(!line.trim())continue
   const t=line.trim()
   const label=labels.length?labels[li++]:undefined
   const sec=SECTION28.find(s=>s.re.test(t))
   if(sec){section=sec.slot;continue}
   const slot=(labels.length&&label!==undefined&&label!==null&&label!==3)?label:sectionSlot28(line,section)
   if(slot!==undefined&&slot!==null&&slot>=0&&slot<=2)bins[slot].push(line)
 }
 parts20.forEach((id,i)=>$(id).value=bins[i].join('\n'))
 mapped20=raw
}
function replace20(note,rx,example){
 if(intake012||taskTimer16!==null)return
 if(!note.trim()||rx.length>450){text('msg15','请检查病历内容');return}
 resetSignoff28()
 field('input').value=note;field('input').oninput()
 rxMeta27.rows=parseRxLine27(rx)
 renderRxTable27();syncRxFromTable27(false)
 field('ok').checked=playback?true:example
 mapped20=null;copy15();render15(0)
 if(example)$('paste20').value=''
 else text('msg15','已自动分流至 01–04 四区，请核对药名与剂量并确认合成资料')
}
function select22(i){
 scan22=null
 if(i>=0&&!playback){
   const textVal=cases22[i][2]
   const pending=fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'synthetic'},
     body:JSON.stringify({text:textVal,model:false}),signal:AbortSignal.timeout(5000)})
     .then(r=>r.ok?r.json():null).catch(()=>null)
   scan22={text:textVal,pending}
 }
 selected22=i
 $('hint22').hidden=true
}
function sortGate28(full){
 if(!hasSynthetic28(full)&&!synthConfirmed28){
   sortMeta28={blocked:'synth',raw:full}
   renderSortMeta28();text('msg15','未识别到合成声明 · 请核对并确认后再分流');return true
 }
 if(docType28(full.split(/\r?\n/))==='report'&&!(sortMeta28&&sortMeta28.force)){
   sortMeta28={blocked:true,raw:full}
   renderSortMeta28();text('msg15','检验／报告类内容 · 建议仅转录留档');return true
 }
 return false
}
$('sort20').onclick=async()=>{
 const raw=$('paste20').value
 if(!raw.trim()||playback||intake012||taskTimer16!==null)return
 if(sortGate28(raw))return
 const {kept}=preclean28(raw)
 const payload=kept.join('\n')
 const rev=epoch
 task16('正在智能分区…')
 try{
   if(!payload.trim())throw Error()
   const response=await fetch('/api/partition',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'synthetic'},body:JSON.stringify({text:payload}),signal:AbortSignal.timeout(20000)})
   if(!response.ok)throw Error()
   const {labels}=await response.json()
   task16('')
   if(rev===epoch&&raw===$('paste20').value)sort20(labels,true)
 }catch{
   task16('')
   if(rev===epoch&&raw===$('paste20').value){
     sort20([])
     if(!(sortMeta28&&sortMeta28.blocked))text('msg15','AI 分区暂不可用 · 已按本地规则分流，请核对四格')
   }
 }
}
$('ocrBtn').onclick=async()=>{
 const file=$('ocrFile').files[0],out=$('ocrOut')
 out.hidden=false;out.replaceChildren()
 if(!file||file.size>5000000){put(out,'p','请选择 5 MB 以内的合成病历图片','ocrWarn28');return}
 if(playback||intake012||taskTimer16!==null)return
 const rev=epoch
 const lockIds=['ocrBtn','ocrFile','sort20','caseSelect27','next15']
 for(const id of lockIds)if($(id))$(id).disabled=true
 put(out,'p','正在逐行转录，请稍候…')
 try{
   const image=await createImageBitmap(file)
   if(!image.width||!image.height){image.close();throw Error('empty-image')}
   const k=Math.min(1,1600/Math.max(image.width,image.height))
   const canvas=document.createElement('canvas')
   canvas.width=Math.max(1,Math.round(image.width*k));canvas.height=Math.max(1,Math.round(image.height*k))
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close()
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85))
   if(!blob)throw Error('blob-failed')
   const res=await fetch('/api/ocr',{method:'POST',headers:{'X-Guard':'assist','X-Synthetic':'yes','Content-Type':'image/jpeg'},body:blob,signal:AbortSignal.timeout(65000)})
   if(rev!==epoch)return
   out.replaceChildren()
   if(!res.ok){put(out,'p','图片识别未完成，请人工录入或核对原文','ocrWarn28');return}
   const d=await res.json()
   if(rev!==epoch)return
   if(d.warning){put(out,'p',d.warning,'ocrWarn28');return}
   synthConfirmed28=false
   sortMeta28=null;renderSortMeta28()
   $('paste20').value=d.text||''
   const {kept:ocrKept,dropped:ocrDropped}=preclean28(d.text||'')
   const ocrType=docType28((d.text||'').split(/\r?\n/))
   const synthOK=hasSynthetic28(d.text||'')
   const p=put(out,'p','已逐行转录 '+(d.lines||[]).length+' 行，未修改字词。请对照原图核对后点「自动分流填入四格」。')
   put(out,'p','图片类型：'+(ocrType==='report'?'检验单／报告单（建议仅转录留档，不自动填方）':ocrType==='narrative'?'病历／便签（可分流填入四格）':'待人工判断')+'；预清洗将忽略 '+ocrDropped.length+' 行页眉／水印／合成声明。')
   if(synthOK)put(out,'p','已识别到合成／测试声明，可作为合成资料继续。','ocrOk28')
   else{
     put(out,'p','未识别到「合成／测试」声明，请核对是否传错图、切勿上传真实患者资料；确认无误后方可分流填入四格。','ocrWarn28')
     renderSynthGate28(out,()=>{text('msg15','已确认合成资料 · 可点「自动分流填入四格」')})
   }
   if(d.low_count>0){
     const low=(d.lines||[]).filter(r=>r.low).map(r=>r.text).join('；')
     put(out,'p','低置信度 '+d.low_count+' 行，需重点核对：'+low,'ocrLow28')
   }
   if(d.truncated)put(out,'p',ocrType==='report'?'共识别 '+d.total_lines+' 行，超过单次上限 20 行，已保留前 20 行；表格类图片建议仅转录留档，勿自动填方。':'共识别 '+d.total_lines+' 行，超过单次上限 20 行，已保留前 20 行，可能漏掉末尾拟方；请精简图片或手工补录其余内容。','ocrWarn28')
   text('msg15',synthOK?'图片已转录 · 请核对原文再分流':'图片已转录 · 需确认合成资料后再分流')
 }catch{if(rev===epoch){out.replaceChildren();put(out,'p','图片识别未完成，请人工录入或核对原文','ocrWarn28')}}
 finally{
   for(const id of lockIds){
     if(!$(id))continue
     $(id).disabled=id==='next15'?(step15===1&&!gatesReady28()):false
   }
 }
}
$('ocrFile').onchange=()=>{synthConfirmed28=false;$('ocrOut').hidden=true;$('ocrOut').replaceChildren()}
let sortMeta28=null
function renderSortMeta28(){
 const el=$('sortMeta28')
 if(!sortMeta28){el.hidden=true;el.replaceChildren();return}
 el.hidden=false;el.replaceChildren()
 const m=sortMeta28
 if(m.blocked==='synth'){
   put(el,'p','未识别到「合成／测试」声明，请核对是否传错图、切勿上传真实患者资料；确认无误后方可分流填入四格。','ocrWarn28 ocrMeta28')
   renderSynthGate28(el,()=>sort20([]))
   return
 }
 if(m.blocked){
   put(el,'p','检测到检验单／报告单类内容，建议仅逐行转录留档，不自动填入四格，以免检验数值灌入「01 主诉症状」。','ocrWarn28 ocrMeta28')
   const force=put(el,'button','仍要强制分流填入四格')
   force.type='button';force.onclick=()=>{sortMeta28={force:true};sort20([])}
   return
 }
 put(el,'p','已分流 '+m.kept+' 行 · 已忽略 '+m.dropped+' 行页眉／水印／合成声明；请核对四格内容与原句。','ocrMeta28')
 const undo=put(el,'button','撤销分流 · 回到原文')
 undo.type='button';undo.onclick=()=>{
   if(sortMeta28&&sortMeta28.raw)$('paste20').value=sortMeta28.raw
   sortMeta28=null;renderSortMeta28()
   text('msg15','已回到转录原文，可修改后重新分流')
 }
}
function sort20(labels=[],labelsPrecleaned=false){
 const full=$('paste20').value
 if(sortGate28(full))return
 const {kept,dropped}=preclean28(full)
 const notes=[],rx=[],slots=[]
 let i=0
 for(const line of full.split(/\r?\n/)){
   if(!line.trim())continue
   const noisy=isNoise28(line)
   const label=(labelsPrecleaned&&noisy)?undefined:labels[i++]
   if(noisy)continue
   const m=line.match(RX28)
   if(m){rx.push(m[1].trim());continue}
   if(label===3&&parseRxLine27(line).length>0&&/\d+\s*(?:g|mg|克|丸|袋|粒|片)/i.test(line)){rx.push(line.trim());continue}
   notes.push(line);slots.push(label===3?undefined:label)
 }
 const raw=notes.join('\n')
 if(!raw.trim()||rx.join('、').length>450){text('msg15','病历不能为空');return}
 replace20(raw,rx.join('、'),false)
 if(labels.length){partition20(raw,slots);text('msg15','AI 已分区 · 请核对原句与拟方表')}
 sortMeta28={kept:kept.length,dropped:dropped.length,raw:full}
 renderSortMeta28()
}
$('paste20').onpaste=()=>{synthConfirmed28=false;sortMeta28=null;renderSortMeta28();setTimeout(()=>$('sort20').click(),0)}
$('task16').onclick=()=>{
 const list=put(modal('本次执行轨迹'),'ol','')
 for(const row of rows17)put(list,'li',row.label)
 if(!rows17.length)put(list,'li',$('work16').textContent)
}
$('task16').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();$('task16').click()}}
function copy15(){
 if(mapped20!==field('input').value)partition20(field('input').value)
 $('import20').hidden=!!intake012
 const ocrRow=$('ocrFile')?.closest('.ocrRow28');if(ocrRow)ocrRow.hidden=!!playback
 for(const id of parts20)$(id).readOnly=!!intake012
 $('ok15').checked=playback?true:field('ok').checked
 if(playback)field('ok').checked=true
 $('full15').parentElement.open=!!intake012
}
function quote22(parent,r,ids){
 const row=put(parent,'p',r.id+'　','quote'),chars=Array.from(r.text)
 let pos=0
 for(const f of facts.filter(f=>f.record===r.id&&ids.includes(f.id)).sort((a,b)=>a.start-b.start)){
   if(f.start<pos||chars.slice(f.start,f.end).join('')!==f.raw)continue
   row.append(chars.slice(pos,f.start).join(''))
   put(row,'mark',f.raw)
   pos=f.end
 }
 row.append(chars.slice(pos).join(''))
}

// --- Inline Source Risk Annotation (click a highlight -> what it may cause, with evidence trace) ---
function cardLevel28(c){
 if(c.level==='L1'||c.redGate||c.urgent)return 'L1'
 if(c.level==='L2'||c.high)return 'L2'
 return 'L3'
}
function factAnnMap28(){
 const map=new Map()
 for(const c of (alerts||[])){
   for(const id of (c.refs||[])){
     if(!map.has(id))map.set(id,[])
     map.get(id).push(c)
   }
 }
 return map
}
function annotateQuote28(parent,r,annMap,outEl){
 const p=put(parent,'p',r.id+'　','quote'),chars=Array.from(r.text||'')
 let pos=0,count=0
 const list=(facts||[]).filter(f=>f.record===r.id&&annMap.has(f.id)).sort((a,b)=>a.start-b.start||b.end-a.end)
 for(const f of list){
   if(!Number.isInteger(f.start)||!Number.isInteger(f.end)||f.start<pos||f.end>chars.length||chars.slice(f.start,f.end).join('')!==f.raw)continue
   p.append(chars.slice(pos,f.start).join(''))
   const cards=annMap.get(f.id)
   const lvl=cards.some(c=>cardLevel28(c)==='L1')?'L1':cards.some(c=>cardLevel28(c)==='L2')?'L2':'L3'
   const m=document.createElement('mark')
   m.className='hl28 hl-'+lvl
   m.dataset.factId=f.id
   m.textContent=f.raw
   m.tabIndex=0
   m.setAttribute('role','button')
   m.setAttribute('aria-label',f.raw+' · 点击查看风险提示')
   m.title=f.name+' · 点击查看可能造成什么'
   m.onclick=()=>renderFactRisk28(outEl,f,cards,r)
   m.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();m.onclick()}}
   p.append(m)
   pos=f.end;count++
 }
 p.append(chars.slice(pos).join(''))
 return count
}
function renderFactRisk28(outEl,f,cards,r){
 if(!outEl)return
 outEl.replaceChildren();outEl.hidden=false
 const head=put(outEl,'div','','annHead28')
 const b=put(head,'b',(cards[0]?('「'+f.raw+'」 · '):'')+'风险提示与来源依据')
 const close=put(head,'button','收起');close.type='button';close.onclick=()=>{outEl.hidden=true;outEl.replaceChildren()}
 put(outEl,'p','原文片段：'+(r?r.text:f.raw)+(f.state?('　状态：'+f.state):''),'quote')
 put(outEl,'p',cards.length===1?'这句话命中了 1 条规则提醒，可能造成以下影响：':'这句话涉及 '+cards.length+' 条规则提醒，可能造成的影响如下：','annLead28')
 for(const c of cards){
   const lvl=cardLevel28(c)
   const item=put(outEl,'div','','annCard28 ann-'+lvl)
   put(item,'span',lvl+(lvl==='L1'?' 高危红灯':lvl==='L2'?' 临床留意':' 提示'),'annBadge28')
   put(item,'strong',c.title||c.id)
   put(item,'p',c.msg||'请人工复核。')
   const foot=put(item,'div','','annFoot28')
   put(foot,'small',c.source?('依据来源：'+c.source+(c.review?(' · '+c.review):'')):'规则核查')
   const srcBtn=put(foot,'button','查看完整原文与出处 ↗');srcBtn.type='button'
   srcBtn.onclick=()=>ruleSource17(c)
   const atlasBtn=put(foot,'button','查看证据链 ↗');atlasBtn.type='button'
   atlasBtn.onclick=()=>{const f0=facts.find(x=>x.id===f.id);if(f0)trace17(f0)}
 }
}
function renderAnnSection28(out){
 const annMap=factAnnMap28()
 if(!records.length||!annMap.size)return
 const sec=put(out,'details','','annSec28')
 sec.open=true
 const sum=put(sec,'summary','原文风险标注 · 共 '+annMap.size+' 处重点已标色（红=高危红灯 L1、橙=临床留意 L2、蓝=提示 L3），点击色块查看可能造成什么')
 const wrap=put(sec,'div','','annWrap28')
 const detail=put(wrap,'div','');detail.hidden=true;detail.className='annDetail28'
 let total=0
 for(const r of records){
   const block=put(wrap,'div','','annRec28')
   const n=annotateQuote28(block,r,annMap,detail)
   total+=n
 }
 if(!total)put(wrap,'p','当前规则核查未在原文定位到可标注的重点片段。')
}

// --- Unified Local + Server Medical Evidence Search (v0.27) ---
const searchCorpus27=(()=>{
 const kb=book.publicRules||{names:{},labels:{},rules:[],roles:[],table:{date:'',url:''}}
 const drug=x=>[kb.names[x],x,kb.labels[x]?.brand].filter(Boolean).join(' ')
 const guides=[
   ['NIDDK LiverTox · 何首乌（Polygonum multiflorum）','何首乌 / 生何首乌 / 制何首乌 肝损伤 liver injury 与肝毒性 hepatotoxicity 临床综述。提示监测 ALT/AST 与总胆红素，注意生品与长疗程风险。','NIH NIDDK LiverTox · NBK548795','https://www.ncbi.nlm.nih.gov/books/NBK548795/'],
   ['香港卫生署 · 黄药子（Dioscorea bulbifera）','黄药子 / 黃藥子 肝毒性 hepatotoxicity 与散剂直服注意项：服药期间定期检查肝功能，避免与其他肝毒药物合用，避免酗酒。','香港卫生署中医药规管办公室 · 不良事件警示','https://www.cmro.gov.hk/files/b5/useful_information/public_health/publication/AdverseEvents_tc_pp.pdf#page=52'],
   ['NICE NG85 §1.7 · 胰腺癌与胆道梗阻','PDAC 胰腺导管腺癌 · 胆道梗阻 biliary obstruction · 胆道支架 biliary stent · 黄疸 jaundice 与皮肤瘙痒 pruritus 评估路径。','英国 NICE NG85 指南','https://www.nice.org.uk/guidance/ng85/chapter/recommendations'],
   ['国家卫健委 · 胰腺癌诊疗指南（2022）','胰腺导管腺癌 PDAC 临床基线、胆道梗阻/黄疸、肝功与胆红素及 CA19-9 监测要点。','国家卫生健康委员会','https://www.nhc.gov.cn/cms-search/downFiles/0ed82a23691e45babd217538aca97911.pdf']
 ]
 const dom=(typeof domestic25!=='undefined'?domestic25:[]).map(r=>[r.label+' · '+r.topic,r.left+(r.right?' × '+r.right:'')+' · '+r.note,r.grade+' · 需复核出处',r.url])
 const cits=Object.entries(typeof citations20!=='undefined'?citations20:{}).filter(([k])=>!k.startsWith('CN25-')).map(([k,v])=>[k+' · '+v.label,(v.quote||v.label)+' · 规则随附循证依据',v.label,v.url])
 return [
   ...guides,
   ...dom,
   ...cits,
   ...(book.rules||[]).filter(r=>r.url).map(r=>[r.title+' · '+r.id,[...r.left,...r.right].join('、')+' · '+r.message,r.source+' · 待复核',r.url]),
   ...(kb.rules||[]).map(([a,b,section,role])=>[drug(a)+' × '+drug(b),role+' · FDA/DailyMed 标签提及，需核对原文','DailyMed §'+section+' · v'+(kb.labels[a]?.version||''),kb.labels[a]?.url||'']),
   ...(kb.roles||[]).map(([a,b,c])=>[drug(a),b+' · '+c,'FDA 代谢酶/转运体表 · '+(kb.table?.date||''),kb.table?.url||''])
 ]
})()

function resolveConcepts27(q){
 const list=(typeof concepts27!=='undefined'&&concepts27.concepts)?concepts27.concepts:[]
 const low=(q||'').trim().toLowerCase().replace(/’/g,"'")
 const hits=[],seen=new Set(),cands=[]
 for(const c of list){
   const names=[c.zh,...(c.zh_hant||[]),...(c.latin||[]),...(c.en||[]),...(c.brands||[])]
   for(const a of names)if(a)cands.push([a.length,a.toLowerCase().replace(/’/g,"'"),c])
 }
 cands.sort((a,b)=>b[0]-a[0])
 let masked=low
 for(const [,alias,c] of cands){
   if(seen.has(c.id))continue
   const idx=masked.indexOf(alias)
   if(idx>=0){
     seen.add(c.id);hits.push(c)
     masked=masked.slice(0,idx)+' '.repeat(alias.length)+masked.slice(idx+alias.length)
   }
 }
 return hits
}

function evalBooleanLocal27(query,haystack){
 const raw=(query||'').trim()
 if(!raw)return true
 const norm=s=>s.toLowerCase().replace(/[’']/g,'').replace(/黃藥子/g,'黄药子').replace(/何首烏/g,'何首乌').replace(/貫葉連翹|貫葉金絲桃|聖約翰草|贯叶连翘|贯叶金丝桃/g,'圣约翰草').replace(/膽道梗阻/g,'胆道梗阻').replace(/肝損傷/g,'肝损伤')
 const text=norm(haystack)
 const matchAtom=atom=>{
   const clean=atom.trim()
   if(!clean)return true
   const matched=resolveConcepts27(clean)
   if(matched.length===1){
     const terms=[clean,...(matched[0].search_terms||[]),matched[0].zh,...(matched[0].en||[]),...(matched[0].latin||[])]
     return terms.some(t=>t&&text.includes(norm(t)))
   }
   return text.includes(norm(clean))
 }
 // Support explicit OR / AND / NOT boolean syntax
 const hasOps=/(?:^|\s)(?:AND|OR|NOT)(?:\s|$)/.test(raw)
 if(!hasOps){
   const parts=raw.split(/[\s，、×+]+/).filter(Boolean)
   return parts.every(matchAtom)
 }
 // Split by OR (lowest precedence), then AND / NOT
 return raw.split(/\s+OR\s+/).some(orBranch=>{
   const tokens=orBranch.split(/\s+AND\s+/)
   return tokens.every(part=>{
     const notSplit=part.split(/\s+NOT\s+/)
     const pos=notSplit[0].trim()
     const negs=notSplit.slice(1)
     const posOk=pos?pos.split(/\s+/).every(matchAtom):true
     const negOk=negs.every(n=>!matchAtom(n))
     return posOk&&negOk
   })
 })
}

function openSearch27(initialQuery=''){
 const body=modal('医学资料 · 本地与概念中转检索')
 put(body,'small','支持繁简中文、药典拉丁名、英文通用名与 AND / OR / NOT 布尔语法。背景自动按统一概念 ID 展开匹配药典与 LiverTox。未命中不代表安全。')
 const query=put(body,'input','')
 query.type='search';query.id='orb-queryLocal';query.placeholder='如：何首乌、黄药子 OR 肝毒性、伊立替康 利伐沙班、何首乌 NOT 首乌藤'
 query.style.cssText='width:100%;margin:10px 0 6px;padding:10px 12px;border-radius:9px;background:#0a1623;color:white;border:1px solid #416277;font-size:14px'
 const tools=put(body,'div','','searchTags27')
 const metaBox=put(body,'div','')
 const results=put(body,'div','')
 const quickTags=['黄药子','何首乌','肝毒性/肝损伤','胆道梗阻','伊立替康 圣约翰草','利伐沙班 圣约翰草','伊立替康 利伐沙班','CYP3A4']
 for(const word of quickTags){
   const b=put(tools,'button',word)
   b.type='button';b.onclick=()=>{query.value=word;run()}
 }
 let reqSeq=0
 async function run(){
   const seq=++reqSeq
   metaBox.replaceChildren();results.replaceChildren()
   const q=query.value.trim()
   const concepts=resolveConcepts27(q)
   // Strict botanical separation red line notices
   const ids=new Set(concepts.map(c=>c.id))
   const sepRules=(typeof concepts27!=='undefined'&&concepts27.rules?.strict_separate)||[]
   for(const r of sepRules){
     if((r.b==='CONCEPT:SWT'&&ids.has('CONCEPT:SWT'))||(r.a==='CONCEPT:TSQ'&&ids.has('CONCEPT:TSQ'))||(ids.has(r.a)&&ids.has(r.b))){
       put(metaBox,'div','⚠ 医学映射红线：'+r.note,'botanicalWarn27')
     }
   }
   // Display matched Unified Concept IDs + parent/child + plain-language roles
   if(concepts.length){
     const cc=put(metaBox,'div','','conceptCard27')
     put(cc,'b','统一概念 ID 中转层命中：')
     for(const c of concepts){
       const line=put(cc,'div','')
       const parts=[c.id,c.zh,c.latin?.[0]||c.en?.[0]||'',c.roles?.length?'['+c.roles.join(' / ')+']':'',c.parent?'（父概念：'+c.parent+'）':'',c.children?.length?'（生/制已拆分子ID：'+c.children.join('、')+'）':''].filter(Boolean)
       line.textContent=parts.join(' · ')
     }
   }
   const hits=searchCorpus27.filter(r=>evalBooleanLocal27(q,r.slice(0,3).join(' ')))
   if(!hits.length&&q){
     // Eliminate bare "0条" misdirection: show shared metabolic pathway bridge!
     const byPath=new Map()
     for(const c of concepts){
       for(const p of c.pathways||[]){
         if(!byPath.has(p))byPath.set(p,[])
         byPath.get(p).push(c.zh)
       }
     }
     const shared=[...byPath.entries()].filter(([,arr])=>arr.length>=2)
     const pw=put(results,'div','','pathwayCard27')
     if(shared.length){
       put(pw,'strong','未见直接相互作用原文，但命中共同代谢 / 风险通路：')
       for(const [p,arr] of shared){
         put(pw,'div','• '+arr.join('、')+' 均关联 「'+p+'」 通路')
       }
       const quickRow=put(pw,'div','','searchTags27')
       for(const c of concepts){
         if(shared.some(([p])=>p==='圣约翰草')&&c.zh!=='圣约翰草'){
           const btn=put(quickRow,'button','一键分查：'+c.zh+' 圣约翰草')
           btn.type='button';btn.onclick=()=>{query.value=c.zh+' 圣约翰草';run()}
         }
       }
       put(pw,'small','提示：未命中直接配对不代表临床安全，请分别核对共同代谢通路及伴随诱导剂／抑制剂。')
     }else{
       put(pw,'strong','未命中直接词条（匹配 0 条）· 未命中不代表安全')
       put(pw,'div','本地词库尚未收录该组合或关键词。建议尝试 OR 放宽检索、核对炮制规格，或查阅现行版《中国药典》与官方说明书。')
     }
   }else{
     put(results,'p','本地快照匹配 '+hits.length+' 条'+(hits.length>25?' · 显示前 25 条，可用 AND / NOT 细化':'')+'（未命中不代表安全）')
     for(const [name,description,src,url] of hits.slice(0,25)){
       const row=put(results,'div','','quote')
       put(row,'b',name);put(row,'p',description)
       if(url){
         const link=put(row,'a',src+' ↗')
         link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.style.color='#8fead9'
       }
     }
   }
   // If connected to live Flask server, also query /api/rag asynchronously
   if(!playback&&q&&location.protocol.startsWith('http')){
     try{
       const res=await fetch('/api/rag',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'assist'},body:JSON.stringify({query:q,generate:false}),signal:AbortSignal.timeout(8000)})
       if(seq!==reqSeq||!res.ok)return
       const d=await res.json()
       if(d.items?.length){
         const srv=put(results,'div','')
         put(srv,'strong','服务器循证库补充命中 · '+d.items.length+' 段（'+d.mode+'）')
         for(const doc of d.items){
           const row=put(srv,'div','','quote')
           put(row,'b',doc.title);put(row,'p',doc.body)
           if(doc.url){const a=put(row,'a',(doc.kind||'来源')+' · '+doc.section+' ↗');a.href=doc.url;a.target='_blank';a.rel='noopener noreferrer';a.style.color='#8fead9'}
         }
       }
     }catch{}
   }
 }
 query.value=initialQuery
 query.oninput=run;run();query.focus()
}
if($('searchBtn27'))$('searchBtn27').onclick=()=>openSearch27('')
if($('atlasBtn27'))$('atlasBtn27').onclick=()=>atlas.open()
$('kb').onclick=()=>openSearch27('')

// --- Single-Screen Review, Inline Confirmation Chips, 2D Evidence Graph & Gate 1 (v0.27) ---
function showTiming22(){
 const m=metrics22,node=$('speed22')
 if(!m||!node)return
 node.textContent='首屏 '+(m.firstMs===null?'计算中':m.firstMs+' ms')+(m.totalMs!==null?' · 全程 '+(m.totalMs/1000).toFixed(1)+' s':'')
}
function render15(n,refresh=false){
 step15=n
 failurePanel()
 pauseReel();$('reel').hidden=true
 invite17(false)
 const out=$('output15'),scroll=$('scroll15'),pos=refresh?scroll.scrollTop:0
 const panels23=new Map()
 if(refresh)for(const card of out.querySelectorAll('.active23')){
   const panel=card.querySelector('.panel23')
   if(!panel.hidden)panels23.set(card.dataset.risk,{title:panel.querySelector('strong')?.textContent,draft:panel.querySelector('input')?.value})
 }
 const expanded=refresh?new Set([...out.querySelectorAll('details[open]')].map(el=>el.dataset.rule)):new Set()
 out.replaceChildren()
 $('form15').hidden=!!n
 $('back15').hidden=!n
 root.querySelectorAll('.steps15 span').forEach((s,i)=>i===n?s.setAttribute('aria-current','step'):s.removeAttribute('aria-current'))
 if(!n){
   text('next15','开始安全核查 →')
   $('next15').disabled=false
   text('msg15','请核对 01–04 四区内容与拟方剂量，仅限合成病例')
   scroll.scrollTop=pos
   return
 }
 if(!lastResult)return
 const {cards,questions}=lastResult
 const redCards=redGateAlerts(cards)
 const gateReady=!redCards.length||(gate27.confirmed&&gate27.reason.trim().length>=2)
 text('next15',redCards.length?'预览白底 Rp. 核对附单（含双签栏） ↗':'预览 / 列印白底 Rp. 核对附单 ↗')
 $('next15').disabled=!gateReady
 text('msg15',redCards.length?(gateReady?'已留痕高危例外，可生成白底 Rp. 附单':'请先当场修方重跑，或于下方勾选高危例外并填写理由'):'无 L1 级红灯 · 可复制处方回贴 HIS 或预览附单')

 // 1. Top Collapsible Checklist Harness Card (Obsidian Minimalist style)
 const harnessWrap=put(out,'div','','harnessWrap27')
 const hOpen=refresh?(out.dataset.harnessOpen!=='false'):true
 out.dataset.harnessOpen=String(hOpen)
 const hCard=put(harnessWrap,'div','','harnessCard27')
 hCard.hidden=!hOpen
 const stepItems=[
   {title:'解析四分区病历与结构化拟方明细',state:'done'},
   {title:'核查西药 × 院外草药交互与代谢通路（CYP3A4 / P-gp）',state:'done'},
   {title:'核查中成药穿透成分、十八反与肝毒叠加风险',state:'done'},
   {title:'核对检验缺口、急症红旗与 L1/L2/L3 风险分层',state:'done'},
   {title:redCards.length?'等待医师于下方完成 L1 高危确认或当场修方':'无 L1 红灯阻断，可复制处方回贴 HIS 或列印 Rp. 附单',state:redCards.length?'active':'done'}
 ]
 const checkSvg='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="6.5"/><path d="M5.3 8.2 7.1 10 10.8 6.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 for(const st of stepItems){
   const row=put(hCard,'div','','hStep27 '+st.state)
   const ic=put(row,'span','','hIcon27')
   if(st.state==='done')ic.innerHTML=checkSvg
   else ic.innerHTML='<span class="hDots27"><i></i><i></i><i></i><i></i></span>'
   put(row,'span',st.title)
 }
 const hToggle=put(harnessWrap,'button','','hCaptionBtn27')
 hToggle.type='button'
 hToggle.setAttribute('aria-expanded',String(hOpen))
 put(hToggle,'span','Harness 自动核查完成 · 命中 '+redCards.length+' 项 L1 红灯 / '+cards.length+' 项总提示')
 const sp=put(hToggle,'time','');sp.id='orb-speed22';showTiming22()
 const chev=put(hToggle,'span',hOpen?' ▾':' ›')
 hToggle.onclick=()=>{
   hCard.hidden=!hCard.hidden
   const open=!hCard.hidden
   out.dataset.harnessOpen=String(open)
   hToggle.setAttribute('aria-expanded',String(open))
   chev.textContent=open?' ▾':' ›'
 }

 // 2. Prominent Big Red Alert Box + 3 Minimal Action Lines (NO substitute TCM formula!)
 const brief=brief20(cards)
 const lead=put(out,'section','','lead20'+(brief.red?'':' soft'))
 lead.setAttribute('role','status')
 put(lead,'small',brief.red?'L1 高危红灯拦截 · 处方前优先复核':'常规安全预览 · 未命中 L1 红灯（未命中不代表安全）')
 put(lead,'b',brief.title)
 brief.steps.forEach((t,i)=>put(lead,'div','0'+(i+1)+'　'+t,'act27'))

 // Optional lab excerpts panel if labs exist
 const labs=facts.filter(x=>x.kind==='检验'&&x.source==='程序'&&x.state!=='排除')
 if(labs.length){
   const lab=put(out,'details','');lab.dataset.rule='labs';lab.open=expanded.has('labs')
   put(lab,'summary','检验原文摘录 · '+labs.length+' 项（点击核对采样日期）')
   const chips=put(lab,'div','','labs22')
   for(const item of labs)put(chips,'span',(records.find(r=>r.id===item.record)?.date||'日期待核')+'　'+item.raw)
   for(const r of records.filter(r=>labs.some(x=>x.record===r.id)))quote22(lab,r,labs.map(x=>x.id))
   put(lab,'small','仅展示记录值，须核对原报告及参考区间。')
 }

 const names=c=>[...new Set([...c.refs.map(id=>facts.find(f=>f.id===id)?.name),...(c.rx||[])].filter(Boolean))].join(' × ')
 const cardQuestions=c=>{
   const id=c.rule||c.id
   return (questions||[]).filter(q=>q.ruleId===id||q.id.startsWith(id+'.')||(id==='HDI-020'&&q.id==='HDI-001.right'&&!cards.some(x=>x.id==='HDI-001')))
 }
 const renderedQs=new Set()

 function renderCard(c,parent){
   const isL1=c.level==='L1'||c.redGate||c.urgent||c.high
   const lvl=isL1?'L1':(c.level==='L3'?'L3':'L2')
   const el=put(parent,'div','','item15'+(isL1?' hot15':''))
   const head=put(el,'div','','cardHead27')
   const titleWrap=put(head,'div','')
   put(titleWrap,'span',lvl==='L1'?'L1 红灯':lvl==='L2'?'L2 留意':'L3 提示','lvlBadge27 lvl-'+lvl)
   put(titleWrap,'b',[c.title,names(c)].filter(Boolean).join('　'))
   // Inline quick-revise buttons for high-risk herbs
   if(c.id==='RX-HYZ'){
     const rev=put(head,'button','当场修方：移除黄药子并重跑','reviseBtn27')
     rev.type='button'
     rev.onclick=()=>{
       rxMeta27.rows=rxMeta27.rows.filter(r=>!/[黄黃][药藥]子/.test(r.name||''))
       gate27.revised=true;renderRxTable27();syncRxFromTable27(true);render15(1,true)
     }
   }else if(c.id==='CN25-HSW'&&c.unspecifiedPrep){
     const rev=put(head,'button','当场修方：标为制何首乌并重跑','reviseBtn27')
     rev.type='button'
     rev.onclick=()=>{
       rxMeta27.rows.forEach(r=>{if(/何首[乌烏]/.test(r.name||'')){r.prep='制品/炙品';r.name='制何首乌'}})
       gate27.revised=true;renderRxTable27();syncRxFromTable27(true);render15(1,true)
     }
   }
   put(el,'p',c.msg)
   for(const p of c.products||[]){
     const hit=p.items.filter(n=>c.ingredients?.includes(n))
     put(el,'small',(p.channel==='院外自用'?'[院外自带] ':'[本院常备] ')+p.name+' → '+(hit.length?hit.join('、')+' → '+c.title:p.items.join('、')))
   }

   // Embedded 1-Click Confirmation Chips directly under corresponding risk card
   const qs=cardQuestions(c).filter(q=>!renderedQs.has(q.id))
   for(const q of qs){
     renderedQs.add(q.id)
     const box=put(el,'div','','chipsBox27')
     put(box,'div','快速补充确认：'+q.text,'chipsQ27')
     const row=put(box,'div','','chipsRow27')
     if(q.date){
       const inp=put(row,'input','')
       inp.type='date';inp.value=answers[q.id]||''
       inp.style.cssText='padding:5px 8px;border-radius:7px;border:1px solid #355d70;background:#102333;color:#fff'
       inp.onchange=()=>{
         if(inp.value)answers[q.id]=inp.value;else delete answers[q.id]
         log('补问 '+q.text+' '+(answers[q.id]||'留空'));invalidate();check('补问更新');render15(1,true)
       }
     }else{
       for(const ch of q.chips||[]){
         const btn=put(row,'button',ch.label,'chip27'+(answers[q.id]===ch.value?' on':''))
         btn.type='button'
         btn.onclick=()=>{
           answers[q.id]=ch.value
           log('补问 '+q.text+' → '+ch.label)
           invalidate();check('补问 '+ch.label);render15(1,true)
         }
       }
       const skip=put(row,'button','[跳过，待核实]','chipSkip27')
       skip.type='button'
       skip.onclick=()=>{
         delete answers[q.id]
         log('补问跳过 '+q.text)
         invalidate();check('跳过待核实');render15(1,true)
       }
     }
   }

   // Active RAG bar (compact) + in-place expandable 2D 临床规则与循证证据图谱
   mount23(el,c,panels23.get(c.id))
   const d=put(el,'details','')
   d.classList.add('graph23');d.dataset.rule=c.id;d.open=expanded.has(c.id)
   put(d,'summary','查看完整证据 · 临床规则与循证证据图谱 ▾')

   // 2D Clinical Rules & Evidence Graph rendered in-place (NEVER called 网络药理学!)
   const g2d=put(d,'div','','graph2d27')
   put(g2d,'div','2D 临床规则与循证证据图谱（规则编号：'+c.id+' ｜ 分级：'+lvl+'）','graph2dTitle27')
   const flow=put(g2d,'div','','graph2dFlow27')
   const nodeNames=[...new Set([...(c.rx||[]),...c.refs.map(id=>facts.find(f=>f.id===id)?.name)].filter(Boolean))]
   if(nodeNames.length){
     put(flow,'span',nodeNames.join(' ＋ '),'gNode27 src')
     put(flow,'span','→','gArrow27')
   }
   const mechLabel=c.id==='HDI-001'||c.id==='HDI-020'?'CYP3A4 / P-gp 强诱导':
     c.id==='RX-HYZ'||c.id==='CN25-HSW'?'肝毒性 / DILI 风险叠加':
     c.id==='RX-BLEED'?'活血药 × 抗凝 / 胃黏膜出血风险':
     c.id==='OBS-SKIN'?'胆道梗阻 / 黄疸排查红旗':
     c.id==='OBS-NECK'?'锁骨上淋巴结排查红旗':
     c.id.startsWith('CN25-')?'中药配伍 / 毒性列管规则':'临床安全规则核对'
   put(flow,'span',mechLabel,'gNode27 mech')
   put(flow,'span','→','gArrow27')
   put(flow,'span',lvl+' · '+c.title,'gNode27 risk')
   const lane=c.products?.length?'A3':c.urgent?'A2':c.id.includes('HDI')||c.id==='D1'?'A3':c.id==='L1'?'A4':null
   const netRow=put(g2d,'div','')
   netRow.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:10px'
   const netBtn=put(netRow,'button',lane?'查看规则网络 ↗':'全局规则网络 ↗','networkAction')
   netBtn.type='button'
   netBtn.onclick=()=>lane?atlas.focusCase(lane):atlas.open()

   const src=citations20[c.rule||c.id]
   if(src){
     if(src.quote)put(d,'mark',src.quote)
     if(src.url){
       const link=put(d,'a','权威原文出处：'+src.label+' ↗')
       link.href=src.url;link.target='_blank';link.rel='noopener noreferrer'
     }
     put(d,'small',src.grade?src.grade+' · 原型规则草案，待执业专科复核':'境外权威说明书／指南参考 · 待执业专科复核，不代替内地现行药典')
   }
   const recIds=new Set(c.refs.map(id=>facts.find(f=>f.id===id)?.record))
   for(const r of records.filter(r=>recIds.has(r.id)))quote22(d,r,c.refs)
   if(c.rx?.length)put(d,'p','涉及拟方：'+c.rx.join('、'),'quote')
 }

 const l1Cards=cards.filter(c=>c.level==='L1'||c.redGate||c.urgent||c.high)
 const otherCards=cards.filter(c=>!l1Cards.includes(c)&&c.id!=='D1')
 if(l1Cards.length){
   put(out,'div','L1 高危红灯 · 须当场修方或双签确认（'+l1Cards.length+' 项）','secHead27')
   for(const c of l1Cards)renderCard(c,out)
 }
 if(otherCards.length){
   put(out,'div','L2 / L3 临床留意与基线排查（'+otherCards.length+' 项，与 L1 分级隔离）','secHead27')
   for(const c of otherCards)renderCard(c,out)
 }

 // 2b. Inline source risk annotation (click a highlight -> what it may cause)
 renderAnnSection28(out)

 // 3. Gate 1 (Online Preview Layer Sign-Off Bar)
 const gate=put(out,'section','','gate27 '+(redCards.length?'red':'ok'))
 gate.id='orb-gate27'
 const gHead=put(gate,'div','','gateHead27')
 const signSection=put(out,'section','','',/*append after gate*/)
 let copyBtn,rpBtn
 if(!redCards.length){
   put(gHead,'strong','第一关（线上先行预览）· 常规无红灯，零干扰放行')
   put(gate,'p','当前处方未命中 L1 级高危红灯／超量禁忌，可按下方第二关完成医师签核后复制纯文本处方回贴 HIS 系统，或列印白底 Rp. 核对附单交药房复核。')
   const btns=put(gate,'div','','gateBtns27')
   copyBtn=put(btns,'button','一键复制已修订纯文本处方（回贴 HIS）','gateCopy27')
   copyBtn.type='button'
   copyBtn.onclick=async()=>{
     if(!signoffReady28()){signSection.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});return}
     const txt=formatPlainRx27()
     try{await navigator.clipboard.writeText(txt)}catch{}
     copyBtn.textContent='✓ 已复制纯文本处方（可直接粘贴至 HIS）'
     setTimeout(()=>{copyBtn.textContent='一键复制已修订纯文本处方（回贴 HIS）'},2500)
   }
   rpBtn=put(btns,'button','预览 / 列印白底 1 页 Rp. 核对附单 ↗','gatePrimary27')
   rpBtn.type='button';rpBtn.onclick=()=>{if(!gatesReady28()){signSection.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});return}report()}
 }else{
   put(gHead,'strong','第一关（线上先行预览门禁）· 命中 '+redCards.length+' 项 L1 高危红灯，请二选一')
   put(gate,'small','本系统仅作 HIS 签名前先行安全预览，不取代医院正式处方与法定 CA 电子签章。')
   const btns=put(gate,'div','','gateBtns27')
   const backEdit=put(btns,'button','选项 A：返回当场修方并重跑','reviseBtn27')
   backEdit.type='button';backEdit.onclick=()=>render15(0)
   const choiceB=put(gate,'div','','gateChoice27')
   const lbl=put(choiceB,'label','')
   const chk=put(lbl,'input','')
   chk.type='checkbox';chk.id='orb-gateConfirm27';chk.checked=!!gate27.confirmed
   lbl.append('选项 B：高危例外确认 —— 临床评估后确需保留上述高危项，已告知风险并安排必要检验（仅作安全核查留痕，列印附单将自动印出「执业医师手写双签栏」）')
   const reasonIn=put(choiceB,'input','')
   reasonIn.type='text';reasonIn.id='orb-gateReason27';reasonIn.maxLength=120
   reasonIn.placeholder='请填写简短临床理由（如：已嘱停用圣约翰草并加查肝功/胆红素，门诊双签把关）'
   reasonIn.value=gate27.reason||''
   const actRow=put(gate,'div','','gateBtns27')
   copyBtn=put(actRow,'button','复制纯文本处方（回贴 HIS）','gateCopy27')
   copyBtn.type='button'
   rpBtn=put(actRow,'button','预览 / 列印白底 1 页 Rp. 核对附单 ↗','gatePrimary27')
   rpBtn.type='button'
   chk.onchange=()=>{gate27.confirmed=chk.checked;if(gate27.confirmed&&gate27.reason.length>=2){review='高危例外确认 · '+gate27.reason;sheet()}syncGate27()}
   reasonIn.oninput=()=>{gate27.reason=reasonIn.value.trim();if(gate27.confirmed&&gate27.reason.length>=2){review='高危例外确认 · '+gate27.reason;sheet()}syncGate27()}
   copyBtn.onclick=async()=>{
     if(!(gate27.confirmed&&gate27.reason.length>=2&&signoffReady28())){(gate27.confirmed&&gate27.reason.length>=2?signSection:gate).scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});return}
     try{await navigator.clipboard.writeText(formatPlainRx27())}catch{}
     copyBtn.textContent='✓ 已复制纯文本处方'
     setTimeout(()=>{copyBtn.textContent='复制纯文本处方（回贴 HIS）'},2200)
   }
   rpBtn.onclick=()=>{if(!gatesReady28()){(gate27.confirmed&&gate27.reason.length>=2?signSection:gate).scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});return}report()}
 }
 // Second gate: mandatory physician sign-off for EVERY prescription output.
 signSection.id='orb-signoffWrap28'
 renderSignoff28(signSection)
 syncGate27=()=>{
   const l1ok=!redCards.length||(gate27.confirmed&&gate27.reason.trim().length>=2)
   const signok=signoffReady28()
   const ok=l1ok&&signok
   if(copyBtn)copyBtn.disabled=!ok
   if(rpBtn)rpBtn.disabled=!ok
   $('next15').disabled=!ok
   if(redCards.length)text('msg15',ok?'已留痕高危例外并签核，可生成白底 Rp. 核对附单（附医师双签栏）':(!l1ok?'请先当场修方重跑，或勾选选项 B 并填写临床理由':'请完成第二关医师签名与责任确认'))
   else text('msg15',ok?'已签核 · 可复制处方回贴 HIS 或列印 Rp. 附单':'请完成第二关医师签名与责任确认后方可输出处方')
 }
 syncGate27()
 scroll.scrollTop=pos
}
let liveSeq27=0
async function runLiveHarness27(useAI,timer){
 const seq=++liveSeq27
 let skipped=false
 step15=1
 $('form15').hidden=true
 $('back15').hidden=false
 $('next15').disabled=true
 text('next15','核查执行中…')
 root.querySelectorAll('.steps15 span').forEach((s,i)=>i===1?s.setAttribute('aria-current','step'):s.removeAttribute('aria-current'))

 const out=$('output15');out.replaceChildren()
 const wrap=put(out,'div','','harnessWrap27')
 const card=put(wrap,'div','','harnessCard27')
 const capRow=put(wrap,'div','')
 capRow.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding:2px 4px;flex-wrap:wrap'
 const capText=put(capRow,'span','正在初始化处方前安全核查流水线…')
 capText.style.cssText='color:#8e8e93;font-size:13px'
 const rightBox=put(capRow,'span','')
 rightBox.style.cssText='display:inline-flex;align-items:center;gap:12px'
 const clock=put(rightBox,'time','0.0s')
 clock.style.cssText='color:#71717a;font:12px Consolas,monospace'
 const skipBtn=put(rightBox,'button','跳过动效 ›')
 skipBtn.type='button';skipBtn.style.cssText='background:none;border:0;color:#a1a1aa;font-size:12px;text-decoration:underline'
 skipBtn.onclick=()=>{skipped=true}

 const checkSvg='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="6.5"/><path d="M5.3 8.2 7.1 10 10.8 6.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 const pendingSvg='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" opacity="0.5"><circle cx="8" cy="8" r="6"/></svg>'
 const stageDefs=[
   '解析四分区病历与结构化拟方明细',
   '核查西药 × 院外草药交互与代谢通路（CYP3A4 / P-gp）',
   '穿透中成药成分、十八反与肝毒叠加风险',
   '核对检验缺口、急症红旗与 L1/L2/L3 风险分层',
   useAI?'调用 AI 提取复核并检索服务器循证库原文':'关联药典 / FDA / 监管原文并构建 2D 循证图谱'
 ]
 const rowEls=stageDefs.map(title=>{
   const row=put(card,'div','','hStep27 pending')
   const ic=put(row,'span','','hIcon27');ic.innerHTML=pendingSvg
   const label=put(row,'span',title)
   return {row,ic,label}
 })
 const paintStage=(idx,statusText)=>{
   rowEls.forEach(({row,ic},i)=>{
     const st=i<idx?'done':i===idx?'active':'pending'
     row.className='hStep27 '+st
     ic.innerHTML=st==='done'?checkSvg:st==='active'?'<span class="hDots27"><i></i><i></i><i></i><i></i></span>':pendingSvg
   })
   capText.textContent=statusText
   text('msg15',statusText)
 }
 const tickTimer=setInterval(()=>{
   if(seq!==liveSeq27)return clearInterval(tickTimer)
   clock.textContent=((performance.now()-timer.start)/1000).toFixed(1)+'s'
 },100)
 const pace=ms=>skipped||reduce?Promise.resolve():new Promise(r=>setTimeout(r,ms))

 try{
   paintStage(0,'正在扫描 01–04 四区病历原文与结构化拟方表…')
   if(!ready){
     rows17=[];cycle17=0
     await parse(false)
   }
   if(seq!==liveSeq27)return
   if(!ready){text('msg15',field('state').textContent);render15(0);return}
   const herbCount=rxMeta27.rows?.length||draft().length
   paintStage(0,'已提取 '+facts.length+' 项临床事实 · 解析 '+herbCount+' 味拟方明细')
   await pace(320)
   if(seq!==liveSeq27)return

   const cards=lastResult?.cards||[]
   const ddi=cards.filter(c=>c.id==='HDI-001'||c.id==='HDI-020'||c.id.startsWith('RX-HDI'))
   paintStage(1,ddi.length?'命中 '+ddi.length+' 项西药×草药代谢交互：'+ddi.map(c=>c.title.split(' · ')[0]).join('、'):'正在核对 CYP3A4 / P-gp 伴随西药与院外草药交互…')
   await pace(340)
   if(seq!==liveSeq27)return

   const herbRisks=cards.filter(c=>['RX-HYZ','CN25-HSW','CN25-GC','CN25-WT','CN25-LL','CN25-TOX','CN26-DUP'].includes(c.id))
   paintStage(2,herbRisks.length?'检出 '+herbRisks.length+' 项中药/复方核对项：'+herbRisks.map(c=>c.title.split(' · ')[0]).join('、'):'已核查中成药成分穿透、十八反配伍与肝毒风险')
   await pace(340)
   if(seq!==liveSeq27)return

   const redFlags=cards.filter(c=>['EM-001','OBS-BLEED','OBS-SKIN','OBS-NECK','L1','RX-BLEED'].includes(c.id))
   paintStage(3,redFlags.length?'核对检验缺口与临床分层：命中 '+redFlags.length+' 项提示（含急症/出血/缺口分级）':'已完成急症红旗与检验基线清点')
   await pace(300)
   if(seq!==liveSeq27)return

   if(useAI){
     collect17()
     // Dual-speed review (v0.22+): render fast rule cards immediately while Step 5 runs real-time 27B AI & /api/rag!
     timer.firstMs=Math.round(performance.now()-timer.start)
     render15(1)
     task16('正在实时调用 AI 复核病历并检索服务器循证库')
     try{
       const summary=(await live())||'核查未完成 · 请人工复核'
       log17(summary)
       text('msg15',summary)
     }catch{
       text('msg15','AI 核查未完成，保留程序规则结果')
     }finally{
       task16('')
     }
     if(seq!==liveSeq27)return
     timer.totalMs=Math.round(performance.now()-timer.start)
     render15(1,true)
   }else{
     paintStage(4,'正在挂载 FDA / 药典 / 监管出处并生成 2D 循证证据图谱…')
     failures=[];collect17()
     await Promise.all([finish23(),pace(320)])
     if(seq!==liveSeq27)return
     timer.firstMs=Math.round(performance.now()-timer.start)
     timer.totalMs=timer.firstMs
     render15(1)
   }
 }finally{
   clearInterval(tickTimer)
   recording=false
 }
}
$('back15').onclick=()=>{liveSeq27++;render15(0)}
$('next15').onclick=async()=>{
 if(step15===1){
   if(!gatesReady28()){
     const target=(!redGateAlerts(alerts).length||(gate27.confirmed&&gate27.reason.trim().length>=2))?$('signoff28'):$('gate27')
     if(target)target.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})
     return
   }
   return report()
 }
 if(!field('input').value.trim()||(!playback&&!$('ok15').checked)){text('msg15','请填写病历并确认仅使用合成资料');return}
 if(playback)field('ok').checked=true
 clear23()
 const useAI=!playback&&$('ai16').checked
 const timer=metrics22={start:performance.now(),live:useAI,firstMs:null,totalMs:null}
 clearReel();recording=true;reelStart=performance.now()
 await runLiveHarness27(useAI,timer)
}
for(const id of parts20)$(id).oninput=()=>{
 resetSignoff28();select22(-1)
 mapped20=parts20.map(k=>$(k).value).filter(Boolean).join('\n')
 field('input').value=mapped20;field('input').oninput()
 syncRxFromTable27(false)
 if(playback){field('ok').checked=true;$('ok15').checked=true}
 else $('ok15').checked=false
}
function options26(){
 // Hospital stock patent medicines are handled cleanly inside the structured Rx table;
 // patient-brought cross-border codes are verified in Section 03 (#orb-extBox27).
 if($('options26'))$('options26').replaceChildren()
}
$('rx15').oninput=()=>{resetSignoff28();if(!playback)select22(-1);field('draft').value=$('rx15').value;field('draft').oninput()}
$('ok15').onchange=()=>{field('ok').checked=$('ok15').checked}
$('example15').onclick=()=>loadCase27(0)
$('full15').onclick=()=>visit012.open()
$('switch15').onclick=()=>mode15(!simple15())
if(!playback&&!['#professional','#ontology','#workspace'].includes(location.hash)){
 host.classList.add('simple15');render15(0)
}else {text('switch15','返回核查单');$('switch15').hidden=!!playback}

// Outer html/body are overflow:hidden (app shell); only #orb-scroll15 scrolls.
// Forward wheel events from margins/headers/non-scrollable areas into #orb-scroll15,
// while letting inner scrollable controls (e.g. long textareas) scroll natively first.
window.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||!e.deltaY)return
 if(document.querySelector('dialog[open]')||root.querySelector('dialog[open]'))return
 const sc=$('scroll15')
 if(!sc||!sc.getClientRects().length)return
 const canScrollEl=el=>{
   if(!el||el.nodeType!==1)return false
   const oy=getComputedStyle(el).overflowY
   if(!['auto','scroll','overlay'].includes(oy)||el.scrollHeight<=el.clientHeight+1)return false
   if(e.deltaY<0&&el.scrollTop>0)return true
   if(e.deltaY>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1)return true
   return false
 }
 for(const n of e.composedPath()){
   if(n===sc||n===root||n===document)break
   if(canScrollEl(n))return
 }
 e.preventDefault()
 sc.scrollTop+=e.deltaY
},{capture:true,passive:false})

orbitLanguage(root,host)
layout(0)
return {jump,retrying,openSearch27,loadCase27,findings17(items){
 if(taskTimer16===null)return
 for(const f of items.filter(f=>f.source==='模型')){
   const match=facts.find(x=>x.record===f.record&&x.start===f.start&&x.end===f.end)
   const row=records.find(r=>r.id===f.record)
   const target=()=>row?trace17({record:row.id,start:f.start,end:f.end,name:f.name,state:f.state,source:'模型'}):jump('facts')
   log17({label:[!match?'新增候选':match.state!==f.state?'状态分歧，待核实':'复核线索',f.record,row?.date,f.name,f.state,f.subject].filter(Boolean).join(' · '),target})
 }
},init15:()=>{if(simple15())loadCase27(0)},structured15:()=>{if(simple15()){copy15();render15(ready?1:0)}},showAssessment:id=>{if(simple15())mode15(false);assessment.show(id)},reset,start,finish,sync,live,available:()=>ready&&!busy&&!extracting&&!playback}
})()
