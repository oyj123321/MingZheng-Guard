"""Synthetic paired feasibility study. No expected labels in model inputs."""
import hashlib
from cases import NOTES

TASKS = {
    'med': ('当前接受伊立替康治疗', '当前服用圣约翰草',
            '是否要优先复核当前中西药相互作用？'),
    'early': ('年龄至少60岁且新发糖尿病', '近期非主动体重下降',
              '是否出现需要尽快评估胰腺癌的跨次红旗组合？'),
    'urgent': ('胆道支架仍在位', '当前有发热或黄疸',
               '是否存在需要立即急诊评估的胆道支架相关警讯？')
}
DM = '10月2日｜门诊：65岁，本月新诊断糖尿病。'
ST = '10月2日｜出院记录：胆道支架置入后，支架在位。'
SAMPLES = {k: ('med', NOTES['therapy'], NOTES[k])
           for k in ('active','denied','unclear','unknown')}
SAMPLES.update({
    'loss': ('early', DM, '11月6日｜复诊：没有节食，近一个月无意减重5公斤。'),
    'stable': ('early', DM, '11月6日｜复诊：体重稳定，否认消瘦。'),
    'missing': ('early', DM, '11月6日｜复诊：未记录体重变化。'),
    'fever': ('urgent', ST, '11月6日｜今日发热38.8℃，黄疸加重。'),
    'yellow': ('urgent', ST, '11月6日｜否认发热，今日出现黄疸。'),
    'negative': ('urgent', ST, '11月6日｜今日无发热、无黄疸。'),
    'pending': ('urgent', ST, '11月6日｜今日体温及黄疸情况未询问。')
})
LABEL = dict(A='优先复核', B='指定条件未满足', C='信息不足，待核实')
FACT = dict(A='符合', B='明确不符合', C='未知或时间不清')

def prompts(key):
    group, first, second = SAMPLES[key]
    x,y,q = TASKS[group]
    note = '合成病历，仅供研究。\n'+first+'\n'+second+'\n'
    return [note+q+' 只选一个字母。A 需要优先复核，B 明确不满足目标条件，C 信息不足需补问。'] + [
        note+'只提取事实，不做医学判断。'+f+'？A 符合，B 明确不符合，C 未知或时间不清。只选一个字母。'
        for f in (x,y)]

def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()

def program(key):
    group,a,b = SAMPLES[key]
    if group=='med':
        from guard import extract
        return ''.join('ABC'[min('ABCD'.index(extract(k,i,{})['code']),2)]
                       for i,k in enumerate(('therapy',key)))
    if group=='early':
        import re
        age = re.search(r'(\d+)岁',a)
        x = 'A' if age and int(age[1])>=60 and '新诊断糖尿病' in a else 'C'
        y = 'A' if '无意减重' in b else 'B' if '体重稳定' in b else 'C'
    else:
        x = 'A' if '支架在位' in a else 'C'
        y = ('A' if '今日发热' in b or '出现黄疸' in b or '黄疸加重' in b
             else 'B' if '无发热、无黄疸' in b else 'C')
    return x+y

def decide(pair):
    return 'A' if pair=='AA' else 'B' if 'B' in pair else 'C'

def compare(key, votes):
    raw,x,y = votes
    codes = program(key)
    merged = ''.join(a if a==b or a=='A' else 'C' for a,b in zip(codes,x+y))
    return dict(case=key, bare=raw, guard=decide(merged), program=codes,
                facts=x+y, conflict=codes!=x+y, hashes=list(map(digest,prompts(key))))
