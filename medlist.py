"""Medication list from synthetic visit notes: extract, normalize, verify.

Candidates come from intake.scan and, optionally, a model. Nothing is guessed. Every
field ends as KNOWN, CONFLICT or UNKNOWN, and only KNOWN current use by the patient is
listed under current. No probabilities and no medical advice.

  python medlist.py note.txt        one note as JSON
  python medlist.py --report        run medlist_cases.json and print the error table
"""
import datetime
import json
import re
import sys
from pathlib import Path

from intake import TERMS, fold, records, scan, validate, RESUME
from knowledge import resolve

KNOWN, CONFLICT, UNKNOWN = 'KNOWN', 'CONFLICT', 'UNKNOWN'
MEDS = ('药物', '草药', '方案', '中成药')
CASES = Path(__file__).with_name('medlist_cases.json')
PRODUCTS = {}
for _row in json.loads(Path(__file__).with_name('products26.json').read_text('utf8'))['rows']:
    PRODUCTS.setdefault(fold(_row['name']), []).append(_row['id'])
_PRODUCT = re.compile('|'.join(re.escape(n) for n in sorted(PRODUCTS, key=len, reverse=True)))

# Same wording as review099.js timeline099. test_medlist.py compares both.
KIN = ('母亲|父亲|妈妈|爸爸|婆婆|公公|岳母|岳父|丈夫|妻子|老伴|爱人|配偶|儿子|女儿|哥哥|姐姐|'
       '弟弟|妹妹|外婆|外公|奶奶|爷爷|姥姥|姥爷|儿媳|女婿|我妈|我爸|家属|家人|家里人|亲属|朋友|邻居|'
       '爸|妈(?!富隆)|老豆|老母|阿婆|阿公|阿嫲|阿爷|老公|老婆|(?:我|他|她|佢|嘅)(?:先生|太太)|我(?:个|嘅)?(?:仔|女)|阿哥|阿姐|家姐|细佬|大佬|细妹|叔|姨|舅|姑姑|姑妈')
SPEAKER = KIN+'|本人|患者'
# Used up or ran out. Not a confirmed stop: tablets may be left over or bought again.
RAN_OUT = r'(?:吃|用|服|食)完(?!饭|早|午|晚)|断(?:了)?药|没有?再买'
# Given in hospital, so listed last when asking which drug was stopped at home.
INFUSED = {'伊立替康','奥沙利铂','氟尿嘧啶','亚叶酸钙','吉西他滨','紫杉醇','FOLFIRINOX'}
IN_USE, STOPPED, CHECK = '在用', '停用·影响期未核', '待确认'
ONCOLOGY_DRUGS = {'伊立替康','奥沙利铂','氟尿嘧啶','吉西他滨','紫杉醇','卡培他滨','替吉奥','替加氟','奥拉帕利','厄洛替尼','FOLFIRINOX'}
TUMOUR = r'胰腺癌|胰腺[导導]管腺癌|PDAC|癌|肿瘤|腫瘤|恶性|pancreatic cancer'
TUMOUR_HINT = r'占位|化疗|放疗|靶向|免疫治疗|转移|胆(?:道|管)支架|CA\s*19-?9|Whipple|胰十二指肠'
DENY = r'否认|无|没有|未见|排除|denies|no '
UNNAMED = r'(?:中成药|中药|草药|草本|偏方|保健品|药酒|止痛药|抗凝药|降压药|一种药|自用产品|胶囊|药丸|药片)'
# Three characters or more: shorter names differ from ordinary words by one character too often.
NAMES = sorted({n for k, n, _ in TERMS if k in ('药物','草药') and re.fullmatch('[\u4e00-\u9fff]{3,}', n)})
TAKING = re.compile(r'(?:服用|口服|在吃|在服|在用|食紧|服食)(?!过敏)([\u4e00-\u9fff]{2,12})')
NOT_A_NAME = r'^(?:后|前|时|期|过|了|的|情况|方法|不|无|其他|药物?(?:$|不|情)|西药|较|一|两|至|到|半|多|等)'
FORM = re.compile(r'[^，,。；;！：:\s]{1,20}(?:胶囊|片|丸|颗粒|注射液|口服液)')


def owner(text, a, b):
    """(患者|家属|未知, pending). Any relative in the sentence keeps a drug pending."""
    text = fold(text)
    before = re.split('[。；;！]', text[:a])[-1]
    after = re.split('[。；;！]', text[b:])[0]
    who = lambda s: '未知' if not s else '患者' if s in ('本人','患者') else '家属'
    mentions = re.findall(SPEAKER, before)
    if re.search('^[^。；;！]{0,12}(?:是|为|给)(?:'+KIN+')(?:的|用|吃|服|在)', after):
        return '家属', True
    own = re.search('患者本人(?:(?!'+KIN+')[^，,])*$', before)
    report = re.search('('+SPEAKER+')(?:代诉|表示|称|说|提到|自述|告知)', before)
    found = re.findall(SPEAKER, before[report.end():]) if report else mentions
    return who(found[-1] if found else ''), not own and any(who(m) == '家属' for m in mentions)


def lookalikes(text):
    """Spans one character away from a listed drug name, as in OCR or speech errors. Never counted as that drug."""
    for name in NAMES:
        for i in range(len(text)-len(name)+1):
            part = text[i:i+len(name)]
            if sum(x != y for x, y in zip(part, name)) == 1 and re.fullmatch('[\u4e00-\u9fff]+', part):
                yield i, i+len(name), name


def stop_date(row, a, b):
    """Range for an explicit stop date, else None. A vague date is not converted."""
    text = fold(row['text'])
    # The visit date at the start of a line is not a stop date by itself.
    before = re.sub(r'^\s*\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?', '', text[:a])
    near = re.split('[。；;！]', before)[-1][-14:]+' '+re.split('[。；;！]', text[b:])[0]
    if not re.search('停|stopped', near):
        return None
    full = re.search(r'(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})', near)
    # A line that is itself "date + 停用X" dates the stop.
    own = re.match(r'\s*[-\d/.年月日]+\s*(?:起|日)?\s*停用$', text[:a])
    try:
        if full:
            day = datetime.date(*map(int, full.groups()))
            return day.isoformat(), day.isoformat()
        if not row['date']:
            return None
        seen = datetime.date.fromisoformat(row['date'])
        if own:
            return row['date'], row['date']
        ago = re.search(r'(?:停[用药服了]*\s*(\d{1,3})\s*([天周])|(\d{1,3})\s*([天周])前[^，,]*停)', near)
        if ago:
            n = int(ago[1] or ago[3])*(7 if (ago[2] or ago[4]) == '周' else 1)
            day = seen-datetime.timedelta(n)
            return day.isoformat(), day.isoformat()
        for word, n in (('昨日',1),('昨天',1),('前天',2)):
            if word in near:
                day = seen-datetime.timedelta(n)
                return day.isoformat(), day.isoformat()
        if '上周' in near:
            monday = seen-datetime.timedelta(seen.weekday()+7)
            return monday.isoformat(), (monday+datetime.timedelta(6)).isoformat()
    except ValueError:
        pass
    return None


def extract(text, candidates=None):
    """Verbatim mentions with owner. candidates is raw model JSON for intake.validate."""
    rows = records(text)
    facts = [dict(f, model=None) for f in scan(rows)]
    from intake import fact, state
    for row in rows:
        for m in _PRODUCT.finditer(fold(row['text'])):
            facts.append(dict(fact(row, *m.span(), '中成药', m[0], state(row['text'], *m.span()), '程序'), model=None))
    lost = 0
    if candidates is not None:
        more, lost = validate(rows, candidates)
        for f in more:
            same = next((g for g in facts if (g['record'],g['start'],g['end']) == (f['record'],f['start'],f['end'])), None)
            if same:
                same['model'] = f['state']
            else:
                facts.append(dict(f, model=f['state']))
    by_id = {r['id']: r for r in rows}
    for f in facts:
        f['owner'], f['pending'] = owner(by_id[f['record']]['text'], f['start'], f['end'])
    return rows, facts, lost


def normalize(facts):
    """Attach a concept only when the vocabulary has exactly one match."""
    out = []
    for f in facts:
        if f['kind'] == '中成药':
            ids = PRODUCTS[f['name']]
            concept, status = (ids[0], KNOWN) if len(ids) == 1 else (None, UNKNOWN)
        else:
            hit = resolve(f['raw']) or resolve(f['name'])
            concept, status = (hit[0], KNOWN) if hit else (None, KNOWN if f['name'] != f['raw'] or f['source'] == '程序' else UNKNOWN)
        out.append(dict(f, concept=concept, identity=status))
    return out


def settle(mentions, rows):
    """Combine dated statements on one drug. Returns state, status, reason."""
    if any(f['source'] == '模型' for f in mentions):
        return '未知', UNKNOWN, '仅模型提到，未回查原文'
    if any(f['model'] and f['model'] != f['state'] for f in mentions):
        return '未知', CONFLICT, '程序与模型判断不同'
    order = {r['id']: (r['date'], i) for i, r in enumerate(rows)}
    said = sorted((f for f in mentions if f['state'] not in ('条件假设','历史已解')),
                  key=lambda f: (*order[f['record']], f['start']))
    if not said:
        return '未知', UNKNOWN, '仅见假设或宣教'
    known = [f for f in said if f['state'] != '未知']
    if not known or said[-1]['state'] == '未知':
        return '未知', UNKNOWN, '原文未说明目前是否使用' if not known else '最近一次记录未说明目前是否使用'
    if len({f['state'] for f in known}) > 1 and any(not order[f['record']][0] for f in known):
        return '未知', CONFLICT, '说法不同且记录缺日期，无法排先后'
    text = {r['id']: fold(r['text']) for r in rows}
    for old, new in zip(known, known[1:]):
        pair = old['state'], new['state']
        clause = re.split('[，,。；;！]', text[new['record']][:new['start']])[-1]
        restarted = re.search('重新|恢复|再次|又开始|开始|started', clause) or re.search(RESUME, text[new['record']])
        if (pair[0] == pair[1] or pair == ('当前','既往') or pair[0] == '计划' and pair[1] == '当前'
                or pair[0] in ('否认','既往') and pair[1] == '当前' and restarted):
            continue
        return '未知', CONFLICT, '前后记录说法不同（'+pair[0]+' / '+pair[1]+'）'
    return known[-1]['state'], KNOWN, ''


def unnamed_stops(rows, facts):
    """{record: names} for a stop that does not say which drug. names are the drugs it lists, if any."""
    found = {}
    for row in rows:
        text = fold(row['text'])
        meds = [f for f in facts if f['record'] == row['id'] and f['kind'] in MEDS]
        for clause in re.finditer('[^，,。；;！]+', text):
            a, b, part = *clause.span(), clause[0]
            if '停' not in part or re.search('(?:未|没有?|冇|否认)停', part):
                continue
            named = any(f['start'] < b and a < f['end'] for f in meds)
            one_of = re.search('(?:其中|有)(?:一|某|几)[种个样]', part)
            if not one_of and (named or not re.search('停(?:了)?(?:用|服|药|掉|了|咗)', part)):
                continue
            start = max(text.rfind(c, 0, a) for c in '。；;！')+1
            before = [f['name'] for f in meds if start <= f['start'] and f['end'] <= a]
            # "华法林，上周停了" refers back to the single drug named just before.
            if len(before) == 1 and not one_of and not re.search('停药|的药|某|哪|什么药', part):
                continue
            found.setdefault(row['id'], []).extend(before)
    return found


def verify(rows, facts):
    """items, current and the open fields a clinician has to settle."""
    by_id = {r['id']: r for r in rows}
    items, gaps, groups = [], [], {}
    latest = max((r['date'] for r in rows), default='')
    loose = unnamed_stops(rows, facts)

    def gap(field, status, ask, record='', name='', quote=''):
        gaps.append(dict(field=field, name=name, status=status, record=record, quote=quote, ask=ask))

    for f in facts:
        row = by_id[f['record']]['text']
        if row[f['start']:f['end']] != f['raw']:
            raise ValueError('span mismatch '+f['raw'])
        if f['kind'] in MEDS:
            who = '家属' if f['owner'] == '家属' else '患者'
            groups.setdefault((f['name'], who, f['pending']), []).append(f)
    for (name, who, pending), mentions in groups.items():
        # "One of A and B was stopped" does not change what is known about A or B.
        settled = [f for f in mentions if not (f['state'] == '未知' and f['record'] in loose)]
        state, status, why = settle(settled or mentions, rows)
        last = max(mentions, key=lambda f: (by_id[f['record']]['date'], int(f['record'][1:]), f['start']))
        at = dict(record=last['record'], name=name, quote=by_id[last['record']]['text'])
        item = dict(name=name, kind=last['kind'], concept=last['concept'], identity=last['identity'],
                    owner=who, ownerStatus=UNKNOWN if pending else KNOWN, state=state, status=status, why=why,
                    stopped=None, stopMentioned=False, refs=[{k: f[k] for k in ('record','start','end','raw','state','model','source')} for f in mentions])
        if pending:
            gap('用药人', UNKNOWN, name+' 是患者本人在用，还是家属在用？', **at)
        tail = re.split('[。；;！]', fold(by_id[last['record']]['text'])[last['end']:])[0]
        ran_out = state != '既往' and re.search(RAN_OUT, tail) and not any(
            f['record'] == last['record'] and last['end'] <= f['start'] < last['end']+len(tail) for f in facts if f['kind'] in MEDS)
        if ran_out:
            state, status, why = '未知', UNKNOWN, '已用完或断药，不等于停用'
            item.update(state=state, status=status, why=why)
            gap('末次使用', UNKNOWN, name+' 已用完或断药。末次使用是哪一天？是否还有余药或会再买？', **at)
        elif status != KNOWN and last['record'] not in loose:
            gap('是否在用', status, name+' 目前是否仍在使用？'+why, **at)
        if state == '既往':
            item['stopped'] = stop_date(by_id[last['record']], last['start'], last['end'])
            if not item['stopped']:
                gap('停用日期', UNKNOWN, name+' 末次使用是哪一天？', **at)
        elapsed = None
        if item['stopped'] and latest:
            elapsed = (datetime.date.fromisoformat(latest)-datetime.date.fromisoformat(item['stopped'][1])).days
        item['daysSinceStop'] = elapsed
        # No phase says an effect has worn off: that needs a reviewed, sourced interval per drug.
        item['phase'] = (CHECK if pending or status != KNOWN else IN_USE if state == '当前' else
                         state if state != '既往' else STOPPED if item['stopped'] else CHECK)
        if last['identity'] == UNKNOWN:
            gap('产品身份', UNKNOWN, name+' 请按包装核对批准文号。', **at)
        items.append(item)

    for row in rows:
        text = fold(row['text'])
        taken = [(f['start'], f['end']) for f in facts if f['record'] == row['id'] and f['kind'] in MEDS]
        clear = lambda a, b: not any(x < b and a < y for x, y in taken)
        at = dict(record=row['id'], quote=row['text'])
        for clause in re.finditer('[^，,。；;！]+', text):
            a, b, part = *clause.span(), clause[0]
            named = not clear(a, b)
            if not named and re.search(UNNAMED, part) and not re.search('否认|未服|没有?(?:服|吃|用)|^无|拟|来开|开中药|调理|想', part) and re.search(
                    '服|吃|用|带|买', part):
                gap('药名或成分', UNKNOWN, '请提供包装、药名和成分。', **at)
            elif not named and FORM.search(part) and not re.search('否认', part):
                gap('药名或成分', UNKNOWN, '词表未收录此制剂，请核对药名和成分。', **at)
            elif not named and not re.search('否认|未|没|冇', part):
                m = TAKING.search(part)
                if m and not re.search(NOT_A_NAME, m[1]):
                    gap('药名或成分', UNKNOWN, '服药描述中有词表未识别的名称，请核对药名。', **at)
        for a, b, name in lookalikes(text):
            if clear(a, b):
                gap('药名疑误', UNKNOWN, '「'+row['text'][a:b]+'」与「'+name+'」只差一个字，请核对包装或原件。', name=name, **at)

    # One question per visit. Drugs already on the list keep their state and their warnings.
    for id_, names in loose.items():
        at = by_id[id_]['date'], int(id_[1:])
        listed = names or [i['name'] for i in items if i['owner'] == '患者' and i['phase'] in (IN_USE, CHECK)
                           and min((by_id[f['record']]['date'], int(f['record'][1:])) for f in i['refs']) <= at]
        options = sorted(dict.fromkeys(listed), key=lambda n: n in INFUSED)
        for i in items:
            if i['name'] in options and i['owner'] == '患者':
                i['stopMentioned'] = True
        gap('停的是哪种药', UNKNOWN, '记录提到停用了某种药。请选择是哪一种，并核对末次使用日期。', id_, quote=by_id[id_]['text'])
        gaps[-1]['options'] = options

    said, denied, hints = [], [], []
    for row in rows:
        for m in re.finditer(TUMOUR+'|'+TUMOUR_HINT, fold(row['text']), re.I):
            clause = re.split('[，,。；;！]', fold(row['text'])[:m.start()])[-1]
            who, pending = owner(row['text'], *m.span())
            if who == '家属' or re.search('家族|家里|家中', clause):
                continue
            sure = re.fullmatch(TUMOUR, m[0], re.I) and not re.search('疑似|可能|待排|不除外|标志物', clause)
            (denied if re.search(DENY, clause, re.I) else said if sure else hints).append(row)
    hints += [by_id[f['record']] for f in facts
              if f['name'] in ONCOLOGY_DRUGS and f['owner'] != '家属' and f['state'] != '否认']
    if said and denied or denied and hints:
        row = denied[0]
        tumour = CONFLICT
        gap('肿瘤病史', CONFLICT, '记录称无肿瘤，但另有肿瘤或抗肿瘤治疗线索，请核对病史。', row['id'], quote=row['text'])
    elif said:
        tumour = KNOWN
    elif denied:
        tumour = KNOWN
    else:
        tumour = UNKNOWN
        row = hints[0] if hints else rows[-1]
        gap('肿瘤病史', UNKNOWN, '有化疗、手术或支架等线索，但未写明诊断。请确认肿瘤病史。' if hints else
            '记录未提肿瘤病史。请问是否得过肿瘤，做过手术或化疗？', row['id'], quote=row['text'])
    seen, unique = set(), []
    for g in gaps:
        key = g['field'], g['name'], g['record']
        if key not in seen:
            seen.add(key)
            unique.append(g)
    current = [i['name'] for i in items if (i['owner'], i['ownerStatus'], i['state'], i['status']) == ('患者', KNOWN, '当前', KNOWN)]
    # Interaction checks should read watch: stopped and unclear drugs stay on it until a clinician clears them.
    watch = [i['name'] for i in items if i['owner'] == '患者' and i['phase'] in (IN_USE, STOPPED, CHECK)]
    return dict(items=items, current=current, watch=list(dict.fromkeys(watch)), oncology=tumour, gaps=unique)


def review(text, candidates=None):
    rows, facts, lost = extract(text, candidates)
    return dict(records=rows, discarded=lost, **verify(rows, normalize(facts)))


def summary(result):
    """Comparable form used by medlist_cases.json."""
    return dict(current=sorted(result['current']),
                open=sorted({g['field']+(':'+g['name'] if g['name'] else '')+'='+g['status'] for g in result['gaps']}))


def report():
    data = json.loads(CASES.read_text('utf8'))
    lines, passed = [], 0
    for case in data['cases']:
        got = summary(review(case['text']))
        ok = got == dict(current=sorted(case['current']), open=sorted(case['open']))
        passed += ok
        lines.append((case, got, ok))
    return lines, passed


if __name__ == '__main__':
    if sys.argv[1:] == ['--report']:
        lines, passed = report()
        for case, got, ok in lines:
            print('OK  ' if ok else 'FAIL', case['id'], case['group'], case['text'].replace('\n', ' / '))
            if not ok:
                print('     want', sorted(case['current']), sorted(case['open']), '\n     got ', got['current'], got['open'])
        print(f'{passed}/{len(lines)}')
    elif len(sys.argv) == 2:
        print(json.dumps(review(Path(sys.argv[1]).read_text('utf-8-sig')), ensure_ascii=False, indent=2))
    else:
        sys.exit(__doc__)
