import unittest,json
from guard import app,check,ROOT

class TestGuard(unittest.TestCase):
    def setUp(self):
        self.r=json.loads((ROOT/'replay.json').read_text())
    def test_states(self):
        for case,expected in zip(['active','denied','unclear','unknown'],['潜在','本条','停用','成分']):
            d=check(case,'none',self.r)
            self.assertFalse(d['degraded'])
            self.assertTrue(d['title'].startswith(expected))
    def test_remove(self):
        for k in ['drug','herb']:
            self.assertIn('缺少',check('active',k,self.r)['title'])
        self.assertIn('优先',check('active','none',self.r)['title'])
    def test_conflict(self):
        self.r['items']['active']['vote']='B'
        self.assertIn('冲突',check('active','none',self.r)['title'])
    def test_stale(self):
        self.r['items']['therapy']['hash']='bad'
        for r in [self.r,{}]:
            d=check('active','none',r)
            self.assertTrue(d['degraded'])
            self.assertIn('优先',d['title'])
    def test_alias(self):
        d=check('active','none',self.r)
        self.assertEqual([len(r['spans']) for r in d['rows']],[2,2])
    def test_api(self):
        c=app.test_client()
        with c.get('/') as resp:self.assertEqual(resp.status_code,200)
        self.assertEqual(c.get('/api/check').json['rule'],'HDI-001@0.1')
        for q in ['case=bad','text=free','omit=all']:
            self.assertEqual(c.get('/api/check?'+q).status_code,400)
        self.assertEqual(c.post('/api/check').status_code,405)
