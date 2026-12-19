import json
from unittest import TestCase
from unittest.mock import patch
from rulebook import PATH, validate, payload
from guard import app


class Rules(TestCase):
    def setUp(self):
        self.book=json.loads(PATH.read_text(encoding='utf-8-sig'))

    def test_integrity(self):
        self.assertEqual(len(json.loads(payload())['sha256']),64)

    def test_duplicate(self):
        self.book['rules']*=2
        with self.assertRaises(ValueError):
            validate(self.book)

    def test_missing(self):
        self.book['rules'].pop()
        with self.assertRaises(ValueError):
            validate(self.book)

    def test_unsupported(self):
        self.book['rules'][0]['execute']='invalid'
        with self.assertRaises(ValueError):
            validate(self.book)

    def test_fail_closed(self):
        with patch('rulebook.payload',side_effect=ValueError):
            self.assertEqual(app.test_client().get('/').status_code,503)

    def test_trace(self):
        res=app.test_client().post('/api/intake',headers={'X-Guard':'synthetic'},
            json=dict(model=False,text='合成测试'))
        self.assertEqual(res.json['trace'][0]['tool'],'scan')

    def test_governance(self):
        for invalid in [dict(blocking=True),dict(evidence='E3'),dict(status='已复核'),dict(version='0'),dict(section='')]:
            book=json.loads(PATH.read_text(encoding='utf-8-sig'))
            book['rules'][0]['governance'].update(invalid)
            with self.assertRaises(ValueError):
                validate(book)
