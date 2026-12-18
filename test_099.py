import unittest
from unittest.mock import patch
from guard import app
from intake import scan,records
from retrieval099 import retrieve


class Guard099(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.data = dict(task='HDI-001',conflicts=1,missing=0)

    def plan(self, **values):
        return self.client.post('/api/next', json={**self.data,**values}, headers={'X-Guard':'assist'})

    def test_alias(self):
        self.assertEqual([f['name'] for f in scan(records('使用CPT-11，非CPT-110'))],['伊立替康'])

    def test_search(self):
        self.assertEqual(retrieve('HDI-001')['items'][0][0],'PMID12189228')
        self.assertEqual(retrieve('A1')['items'][0][0],'NCI')

    def test_invalid(self):
        self.assertEqual(self.plan(missing=-1).status_code,400)
        self.assertEqual(self.plan(prompt='xxx').status_code,400)
        self.assertEqual(self.client.post('/api/tongue').status_code,400)

    @patch('live.infer')
    def test_policy(self, infer):
        for tool in ('delete','ask'):
            infer.return_value='{"tool":"'+tool+'","cite":0}'
            self.assertEqual(self.plan().status_code,503)
        infer.return_value='{"tool":"review","cite":0}'
        self.assertEqual(self.plan().json['choice']['tool'],'review')
        self.assertEqual(self.plan(conflicts=0).status_code,503)
        infer.return_value='{"tool":"retrieve","cite":-1}'
        self.assertEqual(self.plan().status_code,503)
