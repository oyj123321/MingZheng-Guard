import unittest
from unittest.mock import patch
from guard import app
from pilot import SAMPLES, compare, prompts, decide, program
from study import EXPECTED


class Pilot(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_matrix(self):
        self.assertEqual(set(EXPECTED),set(SAMPLES))
        for k,v in EXPECTED.items():
            self.assertEqual(decide(program(k)),v,k)
            d = self.client.get('/api/scenario?case='+k).get_json()
            self.assertEqual(d['outcome'],v)
            for note in d['notes']:
                self.assertTrue(all(note in p for p in prompts(k)))

    def test_conflict_cannot_cancel(self):
        for k in ('fever','yellow','active','loss'):
            r = compare(k,'BBB')
            self.assertTrue(r['conflict'])
            self.assertEqual(r['guard'],'A')
        self.assertEqual(compare('negative','AAA')['guard'],'C')

    def test_missing(self):
        self.assertEqual(compare('pending','AAA')['guard'],'C')
        self.assertEqual(compare('missing','ABC')['guard'],'C')

    def test_remove_restore(self):
        for omit in ('drug','herb','none'):
            d = self.client.get('/api/scenario?case=yellow&omit='+omit).get_json()
            self.assertEqual(d['outcome'],'A' if omit=='none' else 'C')

    def test_input(self):
        for data in ({'case':'other'},{'case':'active','note':'x'},{'case':[]}):
            self.assertEqual(self.client.post('/api/live',json=data,headers={'X-Guard':'pilot'}).status_code,400)
        self.assertEqual(self.client.post('/api/live',json={'case':'loss'}).status_code,400)

    @patch('routes.infer',side_effect=TimeoutError)
    def test_down(self, mock):
        with self.assertLogs(app.logger,level='ERROR'):
            r = self.client.post('/api/live',json={'case':'fever'},headers={'X-Guard':'pilot'})
        self.assertEqual(r.status_code,503)
        self.assertEqual(self.client.get('/api/scenario?case=fever').json['outcome'],'A')
