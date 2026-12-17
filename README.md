# 明证 Guard v0.1

合成病例教学演示。仅模拟核对伊立替康与圣约翰草，规则待临床药师审核。不能用于真实诊疗。无真实病历上传入口，不接受自由文本。所有模拟切换均无持久化写入。

使用 Python 3.10+，在项目目录运行

~~~sh
python -m pip install -r requirements.txt
python -m unittest
python -m flask --app guard run --host 127.0.0.1 --port 5192
~~~

访问 http://127.0.0.1:5192/ 。可另装 Playwright 和 Chromium 后运行 python smoke.py。

cases.py 包含两次就诊及四种合成情景。服务器离线调用本地 Qwen3.8-27B，对每段指定药物比较 A/B/C/D 的下一词元分数。使用已配置的 PyTorch、Transformers 和 GPU，设置 MZ_PLANNER_PATH 后可运行 python cases.py 重建候选结果。replay.json 是实际合成输入回放。模型未参与制定医学规则。

guard.py 独立匹配别名和有限状态词，记录原句位置，检查回放摘要，实时计算 HDI-001。缺失或过期回放降级至程序核查并提示人工；冲突保留复核提示。只适用于内置模板，不支持通用时间推理、其他药物、剂量或疗效预测。程序测试不代表临床有效性。

依据见 [原始药代研究](https://pubmed.ncbi.nlm.nih.gov/12189228/) 和 [MSK 草药资料](https://www.mskcc.org/cancer-care/integrative-medicine/herbs/st-john-wort)。
