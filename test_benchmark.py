import json
import unittest
from benchmark import jobs, metrics, evaluate, faults
from scenarios import corpus,paired
from guard import app


class BenchmarkTests(unittest.TestCase):
    def test_separation(self):
        self.assertEqual(len({c['sha'] for c in corpus()}),72)
        sample=paired()[0]
        meta,item=jobs(sample,'B',{})
        self.assertNotIn('expected',item)
        self.assertNotIn('kind',item)
        self.assertEqual(meta['expected'],'A')

    def test_incomplete(self):
        sample=paired()[0]
        self.assertEqual(jobs(sample,'C',{})[0]['status'],'skipped')
        with self.assertRaises(ValueError):
            jobs(sample,'C',{(sample['id'],'extract'):{'sha':'stale'}})

    def test_counts(self):
        rows=[dict(status='ok',expected=y,label=z,totalMs=1) for y,z in
              [('A','A'),('C','B'),('A','C'),('B','A')]]
        m=metrics(rows+[dict(status='skipped'),dict(status='failed')])
        self.assertEqual([m[k] for k in ('tp','fp','fn','unknownAsNegative','ok','n')],[1,1,1,1,4,6])
        self.assertEqual(m['f1'],.5)
        self.assertIsNone(metrics([])['recall'])

    def test_stress(self):
        outcomes=evaluate(corpus(),'F',{},True)
        self.assertFalse([x['id'] for x in outcomes if x['reason']])
        self.assertEqual(metrics(outcomes)['spanRate'],1)
        self.assertTrue(all(x['passed'] for x in faults()))

    def test_dashboard(self):
        with app.test_client().get('/bench') as response:
            self.assertEqual(response.status_code,200)
            self.assertNotIn('__RESULT__',response.get_data(as_text=True))
