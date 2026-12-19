import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from guard import app
from intake import records, scan
from public_book import DATA, passage


class PublicBookTests(unittest.TestCase):
    def test_structure(self):
        self.assertEqual((len(DATA['labels']),len(DATA['rules']),len(DATA['roles'])),(8,71,418))
        self.assertEqual(len({r[0] for r in DATA['roles']}),244)
        self.assertEqual(len({tuple(r[:2]) for r in DATA['rules']}),71)
        for a,b,section,topic,start,end in DATA['rules']:
            self.assertIn(a,DATA['labels'])
            self.assertIn(b,DATA['names'])
            self.assertLess(start,end)

    def test_bounds_and_tampering(self):
        self.assertEqual(app.test_client().get('/api/atlas/label/71').status_code,404)
        with TemporaryDirectory() as d:
            path=Path(d)/'sources'
            path.mkdir()
            (path/'irinotecan.json').write_text('{}')
            with self.assertRaises(LookupError):
                passage(0,d)

    @unittest.skipUnless(os.getenv('GUARD_KB'),'SPL snapshot not mounted')
    def test_all_passages(self):
        for i,rule in enumerate(DATA['rules']):
            item=passage(i)
            self.assertEqual(item['term'].lower().replace('’',"'"),rule[1])

    def test_all_pair_names(self):
        for a,b,*_ in DATA['rules']:
            names = [DATA['names'][x] for x in (a,b)]
            for x,y in [(a,b),names]:
                rows=records('2026-11-01 当前服用'+x+'。\n2026-11-02 当前服用'+y+'。')
                self.assertEqual(sorted(f['name'] for f in scan(rows)),sorted(names))
        row=records('2026-11-01 Currently using leucovorin calcium.')
        self.assertEqual([f['raw'] for f in scan(row)],['leucovorin calcium'])

    def test_bilingual(self):
        for word,name in [('利福平','利福平'),('ibuprofen','布洛芬'),('ginkgo','银杏'),
                          ('依诺肝素','依诺肝素'),('埃索美拉唑','埃索美拉唑')]:
            self.assertEqual([x['name'] for x in scan(records('2026-11-03 当前使用'+word+'。'))],[name])
