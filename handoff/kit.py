"""Local staging only. Run from the handoff directory."""
import csv
import json
import sys
from pathlib import Path

SCHEMA = {
    '实体': ['编号','类别','标准名','别名','来源编号'],
    '规则': ['编号','适用前提','触发条件','不适用条件','缺项补问','分级','来源编号','定位','审核状态'],
    '文献': ['编号','标题','链接','查阅日期'],
    '病例': ['编号','病例组','合成声明','跨次原文','拟用清单'],
    '答案': ['编号','预期提醒','不应触发','依据原句','待补问','复核人']
}
OPTIONS = {'合成声明':'仅合成','类别':'药物,草药,方案,检验,方剂',
           '分级':'高危忌用,机转慎用,证据不足','审核状态':'草案,待复核,已复核'}
SAMPLE = {'实体':['EX01','草药','圣约翰草','贯叶连翘|贯叶金丝桃','MSK'],
          '文献':['MSK','St John’s Wort','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/st-john-wort','2026-12-18'],
          '病例':['EX01','G01','仅合成','2026-11-01 当前使用伊立替康。\n2026-11-03 否认服用贯叶连翘。','未提供']}


def templates():
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    from openpyxl.worksheet.datavalidation import DataValidation
    for name, tables in [('MEDICAL_KNOWLEDGE',['实体','规则','文献']),
                         ('CASE_TEMPLATE',['病例']),('BLIND_ANSWERS',['答案'])]:
        book = Workbook()
        book.remove(book.active)
        for table in tables:
            sheet = book.create_sheet(table)
            sheet.append(SCHEMA[table])
            sheet.freeze_panes = 'B2'
            sheet.sheet_properties.tabColor = '00796B'
            sheet.row_dimensions[1].height = 30
            sheet.row_dimensions[2].height = 48
            for c in sheet[1]:
                c.font = Font(color='FFFFFF', bold=True)
                c.fill = PatternFill('solid', fgColor='123747')
                sheet.column_dimensions[c.column_letter].width = 20 if c.column <= 2 else 36
                if c.value in OPTIONS:
                    v = DataValidation(type='list', formula1='"'+OPTIONS[c.value]+'"', showErrorMessage=True)
                    sheet.add_data_validation(v)
                    v.add(f'{c.column_letter}2:{c.column_letter}501')
            if table in SAMPLE:
                sheet.append(SAMPLE[table])
                for c in sheet[2]:
                    c.alignment = Alignment(wrap_text=True, vertical='center')
                    c.fill = PatternFill('solid', fgColor='DEF4EE')
        book.save(name+'.xlsx')


def read(path):
    if path.suffix == '.xlsx':
        from openpyxl import load_workbook
        out = {}
        for sheet in load_workbook(path, read_only=True):
            rows = sheet.values
            header = list(next(rows))
            if header != SCHEMA.get(sheet.title):
                raise ValueError(sheet.title+' 表头不匹配')
            out[sheet.title] = [dict(zip(header,r)) for r in rows if any(v is not None for v in r)]
        return out
    if path.suffix == '.csv':
        with path.open(encoding='utf-8-sig', newline='') as f:
            return {path.stem:list(csv.DictReader(f))}
    return json.loads(path.read_text('utf-8-sig'))


def preview(data):
    names, seen = {}, {}
    for table, rows in data.items():
        for i, row in enumerate(rows, 2):
            loc = f'{table} 第{i}行 '
            if set(row) != set(SCHEMA[table]):
                raise ValueError(loc+'字段不匹配')
            for field, v in row.items():
                s = str(v if v is not None else '').strip()
                if (not s and field != '别名') or s.startswith('='):
                    raise ValueError(loc+field+' 缺失或含公式')
                if field in OPTIONS and s not in OPTIONS[field].split(','):
                    raise ValueError(loc+field+' 选项无效')
                row[field] = s
            key = (table,row['编号'])
            if key in seen:
                raise ValueError(loc+('重复' if seen[key]==row else '编号冲突'))
            seen[key] = row
            if table == '实体':
                for term in [row['标准名'],*row['别名'].split('|')]:
                    term = term.strip().casefold().replace('’',"'")
                    if term and term in names:
                        raise ValueError(loc+'别名冲突 '+term)
                    names[term] = key
            if table == '文献' and not row['链接'].startswith('https://'):
                raise ValueError(loc+'需要 HTTPS 文献地址')
    for row in data.get('实体',[])+data.get('规则',[]):
        if ('文献',row['来源编号']) not in seen:
            raise ValueError(row['编号']+' 缺少对应文献')
    return {'status':'仅预览，未启用','tables':data}


if __name__ == '__main__':
    if sys.argv[1:] == ['templates']:
        templates()
    elif sys.argv[1:2] == ['preview']:
        data = {}
        for filename in sys.argv[2:]:
            for table, rows in read(Path(filename)).items():
                data.setdefault(table,[]).extend(rows)
        if not data or '答案' in data:
            sys.exit('只接收开发用材料，盲测答案请独立保管')
        print(json.dumps(preview(data),ensure_ascii=False,indent=2))
    else:
        sys.exit('python kit.py preview MEDICAL_KNOWLEDGE.xlsx CASE_TEMPLATE.xlsx')
