import copy
from importlib.util import find_spec
from pathlib import Path
import json
import unittest
from unittest.mock import patch
from guard import app
from policy import load, validate, condition


class PolicyTests(unittest.TestCase):
    def setUp(self):
        data = load(set())
        self.assertEqual(len(data.pop('sha256')),64)
        self.book = data

    def test_collision(self):
        other = copy.deepcopy(self.book['checks'][0])
        other.update(id='QC-SAME', ask='不同动作')
        other['when']['all'].reverse()
        self.book['checks'].append(other)
        with self.assertRaises(ValueError):
            validate(self.book,set())

    def test_reject_unsafe(self):
        for item in [{'eval':'test'}, {'not':{}}, {'all':[]},
                     {'name':'甲','state':'当前','days':-1},
                     {'lab':'甲','op':'>','value':1},
                     {'lab':'甲','op':'==','value':float('nan'),'unit':'u'}]:
            with self.assertRaises(ValueError):
                condition(item)

    def test_references(self):
        self.book['checks'][0]['source']='invalid'
        with self.assertRaises(ValueError):
            validate(self.book,set())

    def test_focused_extraction(self):
        data = dict(text='今日发热\n否认服用黄芪',model=True,focus='R2')
        with patch('live.infer',return_value=json.dumps([
                ['R1','症状','发热','当前'],['R2','草药','黄芪','否认']])) as infer:
            res = app.test_client().post('/api/intake',json=data,headers={'X-Guard':'synthetic'})
            self.assertEqual(res.status_code,200)
            self.assertNotIn('今日发热',infer.call_args.args[0]['prompt'])
            self.assertEqual([f['record'] for f in res.json['facts'] if f['source']=='模型'],['R2'])
            self.assertIn('丢弃 1',res.json['status'])
            data['focus']='R3'
            self.assertEqual(app.test_client().post('/api/intake',json=data,
                             headers={'X-Guard':'synthetic'}).status_code,400)

    @unittest.skipUnless(find_spec('openpyxl') and
                         Path('handoff/CHECKS.xlsx').exists(),'local workbook only')
    def test_import(self):
        from policy import preview
        self.assertIn('未发布',preview('handoff/CHECKS.xlsx')['status'])
