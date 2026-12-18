import unittest
from unittest.mock import patch
from guard import app
from intake import records, scan, validate


class Intake(unittest.TestCase):
    def setUp(self):
        self.client=app.test_client()

    def send(self,text,model=False):
        return self.client.post('/api/intake',headers={'X-Guard':'synthetic'},json=dict(text=text,model=model))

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
