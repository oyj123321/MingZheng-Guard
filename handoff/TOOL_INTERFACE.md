# Jesoo｜候选接口

在本目录运行 python check.py sample.json 。另存 sample.json，将 predictions 替换为工具输出后重跑。依赖 Python 3.10+。这是离线自检。接入主程序时由杨戬传入 intake.records 生成的记录数组，字段为 id、date、text、sha256。工具只返回 predictions 数组，交 intake.validate 校验。

每项依次为记录 ID、类别、原文逐字片段、状态。每行去首尾空格、忽略空行后从 R1 编号。片段必须在该行唯一出现，最长 80 字符。建议最多 20 项，超过 40 项整批拒绝。重复片段不要猜位置。不得返回规则、风险结论或替代原文的标准名。超时和异常单独报告，不以空结果表示成功。
