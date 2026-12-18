"""Validate a limited, non-executable condition tree. Imports never write runtime rules."""
import hashlib
import json
import math
import re
from pathlib import Path

FILE = Path(__file__).with_name('checks.json')
STATES = {'当前','否认','既往','计划','未知'}


def condition(node, depth=0):
    if type(node) is not dict or not node or depth > 8:
        raise ValueError('无效条件或嵌套过深')
    keys = set(node)
    if keys in ({'all'}, {'any'}):
        children = next(iter(node.values()))
        if type(children) is not list or not 1 <= len(children) <= 16:
            raise ValueError('逻辑组必须包含 1–16 个条件')
        return (next(iter(node)), tuple(sorted([condition(c, depth+1) for c in children],key=repr)))
    if keys == {'not'}:
        return ('not',condition(node['not'], depth+1))
    if 'days' in keys:
        if type(node['days']) is not int or not 0 <= node['days'] <= 36500:
            raise ValueError('时间窗须为非负整数天')
        keys.remove('days')
    if keys == {'lab','op','unit','value'}:
        n = node['value']
        if (type(n) not in (float,int) or not math.isfinite(n)
                or node['op'] not in ('<','<=','>','>=','==')):
            raise ValueError('检验比较条件错误')
        keys -= {'op','value'}
    elif keys == {'name','state'}:
        if node['state'] not in STATES:
            raise ValueError('状态错误')
    elif keys not in ({'draft'},{'kind'},{'dated'}) or 'days' in node:
        raise ValueError('条件字段错误')
    for key in keys:
        if type(node[key]) is not str or not node[key].strip():
            raise ValueError('缺少字段 '+key)
    return tuple(sorted(node.items()))


def validate(data, references):
    if set(data) != {'version','checks'} or not re.fullmatch(r'\d+\.\d+\.\d+',data['version']):
        raise ValueError('版本格式错误')
    if type(data['checks']) is not list or len(data['checks']) > 100:
        raise ValueError('规则清单错误')
    ids, expressions = set(), {}
    for row in data['checks']:
        if set(row) != {'id','source','priority','review','title','ask','when'}:
            raise ValueError('规则字段不匹配')
        code = row['id']
        if not re.fullmatch(r'QC-[A-Z0-9-]{1,24}',code) or code in ids:
            raise ValueError('编号错误或重复 '+code)
        ids.add(code)
        if type(row['priority']) is not int or not 1 <= row['priority'] <= 99:
            raise ValueError('优先级须为 1–99')
        if row['source'] not in references | {'LOCAL'}:
            raise ValueError('引用未登记 '+code)
        if row['review'] not in ('演示草案','待复核','已复核'):
            raise ValueError('审核状态无效')
        if not all(isinstance(row[k],str) and row[k].strip() for k in ('title','ask')):
            raise ValueError('标题或动作缺失')
        key = condition(row['when'])
        if key in expressions:
            raise ValueError('条件重复或动作冲突 '+expressions[key]+' / '+code)
        expressions[key] = code
    return data


def load(refs, path=FILE):
    raw = path.read_bytes()
    return dict(validate(json.loads(raw.decode('utf-8-sig')), refs),
                sha256=hashlib.sha256(raw).hexdigest())


HEADERS = ['id','priority','source','review','title','ask','when']


def preview(path):
    from openpyxl import load_workbook
    from knowledge import DATA
    sheet = load_workbook(path,read_only=True)['条件规则']
    it = sheet.iter_rows(values_only=True)
    if list(next(it)) != HEADERS:
        raise ValueError('表头不匹配')
    refs = {r['id'] for r in DATA['references']}
    base = load(refs)
    incoming = []
    for cells in it:
        if not any(v is not None for v in cells):
            continue
        if any(str(v).lstrip().startswith('=') for v in cells):
            raise ValueError('不允许公式')
        row = dict(zip(HEADERS,cells))
        row['when'] = json.loads(row['when'])
        incoming.append(row)
    if not incoming:
        raise ValueError('无候选规则')
    validate(dict(version=base['version'],checks=base['checks']+incoming),refs)
    return dict(status='仅审批预览，未发布',base=base['sha256'],candidates=incoming)


if __name__ == '__main__':
    import sys
    print(json.dumps(preview(sys.argv[1]),ensure_ascii=False,indent=2))
