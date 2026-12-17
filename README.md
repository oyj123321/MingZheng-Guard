# 明证 Guard v0.2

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
export TMPDIR=/slow_share2/yangjian/exp/guard/v02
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
