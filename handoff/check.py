import json
import sys
from pathlib import Path

data = json.loads(Path(sys.argv[1]).read_text('utf-8-sig'))
lines = [s.strip() for s in data['text'].splitlines() if s.strip()]
rows = {'R'+str(i):s for i,s in enumerate(lines,1)}
items = data['predictions']
if not 1 <= len(rows) <= 20 or not isinstance(items,list) or len(items)>40:
    sys.exit('记录数或格式异常')
for i, (ref,kind,term,state) in enumerate(items,1):
    if (ref not in rows or kind not in '年龄 疾病 方案 药物 草药 操作 检验 症状'.split()
            or state not in '当前 否认 计划 既往 未知'.split() or not term.strip()
            or len(term)>80 or rows[ref].count(term)!=1):
        sys.exit(f'第 {i} 项定位或字段异常')
print(len(items),'项通过格式检查，语义待评估')
