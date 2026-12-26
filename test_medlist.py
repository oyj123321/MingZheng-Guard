import json
import subprocess
import unittest
from pathlib import Path

from medlist import CASES, report, review, summary, extract

DATA = json.loads(CASES.read_text('utf8'))
TEXTS = [c['text'] for c in DATA['cases']+DATA['open_errors']]


def item(text, name):
    return next(i for i in review(text)['items'] if i['name'] == name)


class Medlist(unittest.TestCase):
    def test_cases(self):
        for case, got, ok in report()[0]:
            with self.subTest(case['id']):
                self.assertEqual(got, dict(current=sorted(case['current']), open=sorted(case['open'])))

    def test_open_errors_are_current(self):
        # Fails once an entry is fixed, so the error table cannot go stale.
        for e in DATA['open_errors']:
            with self.subTest(e['text']):
                self.assertEqual(item(e['text'], e['name'])['status'], e['got'])

    def test_stop_date(self):
        for text, expected in [('利伐沙班已停用3天。', ('2026-11-13',)*2), ('华法林上周停了。', ('2026-11-09','2026-11-15')),
                               ('昨日停用华法林。', ('2026-11-15',)*2), ('华法林 2026-11-10 停用。', ('2026-11-10',)*2),
                               ('曾服用华法林，停用时间不详。', None)]:
            name = '利伐沙班' if '利伐' in text else '华法林'
            with self.subTest(text):
                self.assertEqual(item('2026-11-16 '+text, name)['stopped'], expected)

    def test_history(self):
        def use(*lines):
            i = item('\n'.join(lines), '华法林')
            return i['state'], i['status']
        on, off, no = '2026-11-02 目前服用华法林。', '2026-11-09 已停用华法林。', '2026-11-09 否认服用华法林。'
        self.assertEqual(use(on, off), ('既往','KNOWN'))
        self.assertEqual(use(off, on), ('既往','KNOWN'))
        self.assertEqual(use(off, '2026-11-16 重新开始服用华法林。'), ('当前','KNOWN'))
        self.assertEqual(use(off, '2026-11-16 目前服用华法林。'), ('未知','CONFLICT'))
        self.assertEqual(use(on, no), ('未知','CONFLICT'))
        self.assertEqual(use(on, '已停用华法林。'), ('未知','CONFLICT'))
        self.assertEqual(use(on, '2026-11-16 是否仍服用华法林不详。'), ('未知','UNKNOWN'))

    def test_model_never_settles(self):
        text = '2026-11-16 胰腺癌，目前服用华法林，头孢自备。'
        agree = review(text, '[["R1","药物","华法林","当前"]]')
        self.assertEqual(agree['current'], ['华法林'])
        clash = review(text, '[["R1","药物","华法林","既往"],["R1","药物","头孢","当前"],["R1","药物","不存在","当前"]]')
        self.assertEqual((clash['current'], clash['discarded']), ([], 1))
        self.assertEqual({i['name']: i['status'] for i in clash['items']}, {'华法林':'CONFLICT','头孢':'UNKNOWN'})
        with self.assertRaises(ValueError):
            review(text, 'broken')

    def test_product_identity(self):
        # Same product name under several registration numbers is never picked automatically.
        r = review('2026-11-16 目前服用附子理中丸。')
        self.assertIsNone(r['items'][0]['concept'])
        self.assertIn('产品身份:附子理中丸=UNKNOWN', summary(r)['open'])

    def test_traditional_text(self):
        from intake import T2S, fold
        text = '2026-11-16 家屬稱患者服用聖約翰草，體溫 38°C 🎯，目前服用華法林。'
        self.assertEqual(len(fold(text)), len(text))
        _, facts, _ = extract(text)
        self.assertEqual([(f['name'], f['raw'], f['owner']) for f in facts if f['kind'] in ('药物','草药')],
                         [('华法林','華法林','患者'), ('圣约翰草','聖約翰草','患者')])
        self.assertIn("const t2s099='"+T2S+"'", (Path(__file__).parent/'review099.js').read_text('utf8'))

    def test_unlisted_name_is_never_silent(self):
        for text, field in [('目前服用利伐沙斑。','药名疑误'), ('目前服用头孢。','药名或成分')]:
            r = review('2026-11-16 胰腺癌。'+text)
            self.assertEqual(r['current'], [])
            self.assertIn(field, [g['field'] for g in r['gaps']])
        for text in ('饭后服用较好。', '否认服用其他药物。', '没食欲。'):
            self.assertEqual(review('2026-11-16 胰腺癌。'+text)['gaps'], [])

    def test_unnamed_stop_asks_once(self):
        r = review('2026-11-02 胰腺癌，当前使用伊立替康。目前服用利伐沙班、圣约翰草。\n2026-11-16 家属称上周已停药。')
        self.assertEqual(sorted(r['current']), sorted(['伊立替康','利伐沙班','圣约翰草']))
        self.assertEqual([g['field'] for g in r['gaps']], ['停的是哪种药'])
        self.assertEqual(r['gaps'][0]['options'][-1], '伊立替康')
        self.assertTrue(all(i['stopMentioned'] for i in r['items']))

    def test_stopped_drugs_stay_on_watch(self):
        for said, phase in [('已停用圣约翰草，末次日期不详','待确认'), ('圣约翰草已停用60天','停用·影响期未核'),
                            ('圣约翰草吃完了，没再买','待确认'), ('圣约翰草漏服两天','在用')]:
            r = review('2026-11-16 胰腺癌。'+said+'。')
            with self.subTest(said):
                self.assertEqual((r['items'][0]['phase'], r['watch']), (phase, ['圣约翰草']))
        self.assertEqual(review('2026-11-16 胰腺癌。否认服用圣约翰草。')['watch'], [])

    def test_browser_copies_agree(self):
        rows, want = [], []
        for text in TEXTS:
            source, facts, _ = extract(text)
            facts = [f for f in facts if f['kind'] in ('药物','草药','方案')]
            for i, f in enumerate(facts):
                f['id'] = 'F'+str(i)
            rows.append(dict(rows=source, facts=facts))
            want.append([[f['state'], f['owner'], f['pending']] for f in facts])
        script = r'''
const fs=require('fs'),{timeline099,fold099}=require('./review099')
const html=fs.readFileSync('visit.html','utf8')
const body=html.slice(html.indexOf(' // Mirrors intake.state'),html.indexOf(' const out=[]',html.indexOf('localScan27')))
const inferState=new Function('fold099',body+';return inferState')(fold099)
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(({rows,facts})=>{
 timeline099(rows,facts,{})
 return facts.map(f=>[inferState(rows.find(r=>r.id===f.record).text,f.start,f.end),f.subject,f.ownerPending])
})))'''
        done = subprocess.run(['node','-e',script], input=json.dumps(rows).encode(), capture_output=True,
                              cwd=Path(__file__).parent, timeout=60)
        self.assertEqual(done.returncode, 0, done.stderr.decode())
        self.assertEqual(json.loads(done.stdout), want)


if __name__ == '__main__':
    unittest.main()
