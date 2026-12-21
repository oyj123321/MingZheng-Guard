import json,os,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from library010 import build,chunks,digest
from rag010 import search,answer,parse
from guard import app
from intake import records,scan


class LibraryTests(unittest.TestCase):
    def test_blocked_mount_single_loader(self):
        import threading,rag010
        release=threading.Event()
        with patch.object(rag010,'loader',None),patch.object(rag010,'models',None),patch.object(rag010,'ranker',side_effect=lambda:release.wait(2)) as load:
            try:
                self.assertIsNone(rag010.bounded_ranker(0.01))
                self.assertIsNone(rag010.bounded_ranker(0.01))
            finally:
                release.set()
                rag010.loader.join(1)
            self.assertEqual(load.call_count,1)

    def setUp(self):
        self.dir=tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.root=Path(self.dir.name)
        (self.root/'sources').mkdir()
        self.path=self.root/'sources/apixaban.json'
        self.text="Apixaban text with St. John's wort, for testing only."
        self.doc=dict(openfda=dict(generic_name=['apixaban'],brand_name=['sample'],route=['ORAL']),
                      set_id='id',id='ver',effective_time='20261101',version='1',drug_interactions=[self.text])
        self.save()
        self.env=patch.dict(os.environ,GUARD_KB=self.dir.name,GUARD_MODELS='')
        self.env.start()
        self.addCleanup(self.env.stop)

    def save(self):
        self.path.write_text(json.dumps(dict(results=[self.doc])))
        build(self.root)

    def test_span(self):
        s='abcd. '*480
        rows=list(chunks(s))
        self.assertEqual(rows[-1][1],len(s))
        self.assertTrue(all(s[a:b]==t and b-a<=680 for a,b,t in rows))

    def test_coverage(self):
        self.assertEqual(parse('阿哌沙班与贯叶连翘可以合用吗'),['apixaban','hypericum'])
        self.assertEqual([x['name'] for x in scan(records('当前用阿哌沙班'))],['阿哌沙班'])
        self.assertEqual(search(self.root,'阿哌沙班 圣约翰草')['items'][0]['body'],self.text)
        self.assertFalse(search(self.root,'阿哌沙班 丹参')['items'])

    def test_refresh(self):
        self.doc['drug_interactions']=['Apixaban sample only.']
        self.save()
        self.assertFalse(search(self.root,'阿哌沙班 圣约翰草')['items'])
        self.path.write_text('invalid')
        with self.assertRaises(ValueError):build(self.root)
        self.assertTrue(search(self.root,'apixaban')['items'])

    @patch('live.infer')
    def test_answer(self,model):
        for choice in (0,2,True,1):
            model.return_value=json.dumps(dict(id=choice))
            r=search(self.root,'阿哌沙班 圣约翰草')
            answer(r)
            self.assertEqual('answer' in r,type(choice)==int and choice==1)
            if 'answer' in r:self.assertEqual(r['answer']['quote'],self.text)
        model.reset_mock()
        answer(search(self.root,'虚构药物'))
        model.assert_not_called()

    @patch('live.infer',return_value='{"id":1}')
    def test_card_question(self,model):
        def ask(question):
            return app.test_client().post('/api/rag',headers={'X-Guard':'assist'},
                json=dict(query='阿哌沙班 圣约翰草',question=question,generate=True))
        for invalid in (None,[], 'x'*121):
            self.assertEqual(ask(invalid).status_code,400)
        model.assert_not_called()
        data=ask('Which sentence mentions the pair?').json
        self.assertIn('Which sentence',model.call_args.args[0]['prompt'])
        self.assertEqual(data['items'][0]['match']['quote'],self.text)
        self.assertEqual(data['answer']['quote'],self.text)
        for k in ('start','end','quote'):
            self.assertEqual(data['answer'][k],data['items'][0]['match'][k])
        model.return_value='{"id":0}'
        self.assertNotIn('answer',ask('No answer').json)

    def test_pdf(self):
        folder=self.root/'pdf'
        folder.mkdir()
        (folder/'demo.pdf').write_bytes(b'fixture')
        meta=dict(title='Demo',url='https://example.org',version='1',sha256=digest(b'fixture'))
        (folder/'demo.json').write_text(json.dumps(meta))
        with patch('library010.subprocess.check_output',return_value=b'cover\x0cReview example.'):
            build(self.root)
        self.assertEqual(search(self.root,'example')['items'][0]['section'],'p.2')

    def test_api(self):
        c=app.test_client()
        self.assertEqual(c.get('/api/rag/catalog').json[0]['count'],1)
        self.assertEqual(c.post('/api/rag').status_code,400)
        for q,code in [('apixaban',200),('',400),('x'*151,400)]:
            r=c.post('/api/rag',json=dict(query=q,generate=False),headers={'X-Guard':'assist'})
            self.assertEqual(r.status_code,code)
