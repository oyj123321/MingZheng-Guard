# 明证 Guard v0.3 · 中医肿瘤门诊处方前安全核查

主入口为 /，保留 v0.2 的 11 个实验情景在 /lab。仅供合成病例演示，所有处理记录只留在当前页面。无需另开服务。下方安装步骤仍适用。

## 12 月 23 日一分钟演示

1. 重置演示。R1 是肿瘤科记录，R2 是患者自用产品。点击药物或回查依据，说明为何提示优先复核。
2. 清空拟方。既有药对提醒保留。勾选成分未注明的复方，新增补齐组成的任务。其他预设药味仅展示未收录状态。
3. 切换至停用时间不详。原提醒变为核实末次服用日期。切换情景会使原处理意见失效。
4. 选择转交药师复核，填写模拟理由并记录。生成核查单，打印或保存 PDF。转交不会实际发送。附加急症选项可单独演示，不属于模型输入。
5. 在线可点击实时提取，限定为 R1/R2 两项事实。未点击时显示先前真实推理的历史回放。模型仅提供对照与分歧提示，不撤销程序提醒。

## 运行与测试

执行 python workbench.py 生成自包含 Guard-Demo.html，可直接双击。无需联网，外部医学文献链接除外。离线版本从 pilot-results.json 读取与提示摘要相符的快照，核查与编辑在浏览器执行。参考 EchoAgent 的独立扫描路径和 ontology 的来源追溯，保留原句、编号和 R1/R2 摘要。

运行 python -m unittest。安装 Playwright 和 Chromium 后，先生成离线文件，再运行 python desk_smoke.py。启动服务后可用 python desk_smoke.py http://127.0.0.1:5192/ 测试 GPU 与页面降级。python smoke.py 验证旧版实验室。测试生成 preview.png 和 sample.pdf。

仅覆盖一个既有药对、拟方信息完整性、未收录状态、检验资料缺失和预设支架警讯。未接入真实病历、通用处方解析、检验值判断、临床审批或医院系统。处方只是无剂量的交互样例，所有规则均待专业复核。模型实时提取只接受合成情景 ID，不上传本地输入。

---

## v0.2 实验室

仅限合成教学实验，规则和标签待临床审核，不能用于诊疗。11 个固定场景，每次只核查一个指定问题。没有全病历筛查、自动诊断或处方功能。未命中不代表安全。

## 运行

Python 3.10+，安装应用依赖后可直接用程序核查。浏览器打开 http://127.0.0.1:5192/ 。

~~~sh
python -m pip install -r requirements.txt
python -m unittest
python -m flask --app guard run --host 127.0.0.1 --port 5192 --with-threads
~~~

实时对照部署使用单进程、多线程，确保模型加载期间仍能访问程序核查。需另备支持该模型的 PyTorch、Transformers、Accelerate、本地 Qwen3.8-27B 权重和空闲显存至少 59 GiB。缺少模型时接口返回 503，不用回放冒充实时输出。

~~~sh
export MZ_PLANNER_PATH=/path/to/local/model
export CUDA_VISIBLE_DEVICES=2
export TMPDIR=/slow_share2/yangjian/exp/guard/v03
mkdir -p "$TMPDIR"
python -m gunicorn -w 1 --threads 5 --timeout 240 -b 127.0.0.1:5192 guard:app
~~~

在另一个终端运行 python study.py http://127.0.0.1:5192 生成逐例 JSON。另装 Playwright 和 Chromium 可运行 python smoke.py。模型按需启动，串行执行，空闲 120 秒退出。GPU 编号按实际资源配置。仅绑定回环，未配置公网认证。

## 交互与方法

- 先看两次记录、规则和提示。模拟移除只改变本次展示，还原后可点实时对照。药物页面上方保留 v0.1 的离线回放核验，实时实验独立使用原始记录。
- 参考 EchoAgent 的独立路径与 ontology 的来源定位。程序检查限定模板，审计记录可按原句、位置或摘要回查。急症命中无需等待推理。
- POST /api/live 只收预设 case ID 和 X-Guard: pilot 请求头。两组读取同一对记录。裸模型直接回答目标问题，Guard 分两次抽取事实，再与模板规则合并。程序阳性不可撤销，其他分歧事实置为未知并提示复核。规则只覆盖指定组合。
- 闭集下一词元 A/B/C 取最高分，不是自由生成。研究输出 A 为优先复核，B 为指定条件未满足，C 为待补问。facts 与 program 分别表示模型和程序的两项事实，A/B/C 分别为符合、不符合、未知。hashes 依次对应直接判断与两条抽取提示。
- study.py 的预设标签与规则由同一开发流程编写。pilot-results.json 是开发集运行记录。仅规则与 Guard 均命中全部模板，无法证明模型带来增益。两种模型路径计算量不同，且未校准字母偏好，不能推断临床效果或泛化。下一轮应按病例家族独立留出，外部盲标，交换类别顺序并报告分歧和漏报。

## 规则出处

- HDI-001 仅覆盖伊立替康与圣约翰草。[药代研究](https://pubmed.ncbi.nlm.nih.gov/12189228/) 和 [MSK](https://www.mskcc.org/cancer-care/integrative-medicine/herbs/st-john-wort)
- RF-001 仅演示年龄至少 60 岁、新发糖尿病伴体重下降。[NICE NG12](https://www.nice.org.uk/guidance/ng12/chapter/recommendations-organised-by-site-of-cancer#pancreatic-cancer)
- EM-001 仅演示胆道支架在位伴发热或黄疸，未覆盖全部急症。[Northern Care Alliance NHS](https://www.northerncarealliance.nhs.uk/patient-information/patient-leaflets/gastroenterology-post-ercp-biliary-stents)
