import unittest,json,tempfile
from pathlib import Path
from kb24 import docs,manifest,RIGHTS
from rag010 import matched_sentences,parse

class Test24(unittest.TestCase):
    def test_alias(self):
        self.assertEqual(parse('黃藥子'),parse('Dioscorea bulbifera'))
        self.assertEqual(parse('皮肤瘙痒'),parse('itching'))
        self.assertEqual(parse('拜瑞妥'),parse('Xarelto'))
        self.assertEqual(parse('胰腺癌 CA19-9'),parse('PDAC CA 19-9'))
    def test_guide(self):
        self.assertFalse(matched_sentences(dict(terms=['test'],items=[dict(guide=True,body='test example original.',start=0)])))
    def test_integrity_and_origin(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);folder=root/'extra';folder.mkdir()
            p=folder/'1.json'
            d=dict(kind='NCCIH',rights=RIGHTS['NCCIH'][1],url='https://www.nccih.nih.gov/health/test',title='test',sections={'one':'a','two':'a'})
            def seal():
                (root/'manifest24.json').write_text(json.dumps(manifest(folder)))
            p.write_text(json.dumps(d));seal()
            self.assertEqual(len([x for x in docs(root) if not x.get('guide')]),1)
            d['url']='https://untrusted.invalid/'
            p.write_text(json.dumps(d))
            with self.assertRaises(ValueError):list(docs(root))
            seal()
            with self.assertRaises(ValueError):list(docs(root))
