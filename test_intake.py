import unittest
from unittest.mock import patch
from guard import app
from intake import records, scan, validate


class Intake(unittest.TestCase):
    def setUp(self):
        self.client=app.test_client()

    def send(self,text,model=False):
        return self.client.post('/api/intake',headers={'X-Guard':'synthetic'},json=dict(text=text,model=model))

    @patch('live.infer')
    def test_partition(self, infer):
        def send():
            return self.client.post('/api/partition',headers={'X-Guard':'synthetic'},json={'text':'既往胃炎\n今日瘙痒'})
        infer.return_value='[1,0]'
        self.assertEqual(send().json,{'labels':[1,0]})
        for raw in ['[true,0]', '[1]', '[1,4]', 'not a list']:
            infer.return_value=raw
            self.assertEqual(send().status_code,503)

    @patch('live.infer')
    def test_fast_count_and_fallback(self, infer):
        def check():
            return self.client.post('/api/intake',headers={'X-Guard':'synthetic'},
                json=dict(text='当前使用伊立替康，否认服用圣约翰草。',model=True,fast=True)).json
        infer.return_value='[[0,1],[]]'
        result=check()
        self.assertEqual(infer.call_count,1)
        self.assertIn('恰好2个整数',infer.call_args.args[0]['prompt'])
        self.assertEqual([f['state'] for f in result['facts'] if f['source']=='模型'],['当前','否认'])
        infer.return_value='[0,1,[]]'
        self.assertEqual(check()['origin']['mode'],'候选复核与补漏')
        infer.side_effect=['[[0],[]]','[["R1","药物","伊立替康","当前"]]']
        self.assertEqual(check()['origin']['mode'],'完整提取回退')
        self.assertEqual(infer.call_count,4)

    def test_open_questions(self):
        data=self.send('2026-12-02 胰腺癌，目前服用利伐沙班。\n2026-12-18 家属称上周停了一种药。').json['medlist']
        self.assertEqual([(g['field'],g['options']) for g in data['gaps']],[('停的是哪种药',['利伐沙班'])])

    def test_input(self):
        for s in ['', '2026-02-30 记录', 'x'*1801, 'a\n'*21, 123]:
            self.assertEqual(self.send(s).status_code,400)
        self.assertEqual(self.client.post('/api/intake',json={}).status_code,400)

    def test_multilingual(self):
        data=self.send("2026/2/2 Current therapy irinotecan\n2026-12-03 Denies taking St. John's wort.").json
        self.assertEqual(data['records'][0]['date'],'2026-02-02')
        self.assertEqual([f['state'] for f in data['facts']],['当前','否认'])

    def test_span(self):
        rows=records('🎯 曾服用贯叶连翘，血小板 86×10⁹/L')
        a,b=scan(rows)
        self.assertEqual(a['state'],'既往')
        self.assertEqual(b['unit'],'×10⁹/L')
        for f in (a,b):
            self.assertEqual(f['raw'],rows[0]['text'][f['start']:f['end']])

    def test_no_invention(self):
        facts,lost=validate(records('乏力，乏力'), '[["R1","症状","乏力","当前"],["R2","药物","A","未知"],["R1","症状","发热","当前"]]')
        self.assertEqual((facts,lost),([],3))

    @patch('live.infer',return_value='[["R1","症状","头晕","当前"]]')
    def test_extra(self,m):
        data=self.send('今日头晕',True).json
        self.assertEqual(data['facts'][0]['source'],'模型')

    @patch('live.infer',side_effect=TimeoutError)
    def test_failure(self,m):
        data=self.send('现用伊立替康',True).json
        self.assertIn('未完成',data['status'])
        self.assertEqual(data['facts'][0]['state'],'当前')


class DirectTest(unittest.TestCase):
    def send(self,draft='黄芪'):
        return app.test_client().post('/api/direct',headers={'X-Guard':'synthetic'},
                                      json=dict(text='R1 合成复诊',draft=draft))

    @patch('live.infer',return_value='仅作测试')
    def test_direct(self,infer):
        response=self.send()
        self.assertEqual(response.json['output'],'仅作测试')
        self.assertIn('黄芪',infer.call_args.args[0]['prompt'])
        self.assertNotIn('HDI-001',infer.call_args.args[0]['prompt'])
        self.assertEqual(response.headers['Cache-Control'],'no-store')

    def test_invalid(self):
        self.assertEqual(self.send('x'*151).status_code,400)
        self.assertEqual(app.test_client().post('/api/direct',json={}).status_code,400)

    @patch('live.infer',side_effect=TimeoutError)
    def test_unavailable(self,infer):
        self.assertEqual(self.send().status_code,503)
