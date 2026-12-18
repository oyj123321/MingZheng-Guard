import json
import unittest
from pathlib import Path
import knowledge as k
import intake


class KnowledgeTests(unittest.TestCase):
    def test_lookup(self):
        book = json.loads(Path('rules.json').read_text('utf-8-sig'))
        self.assertEqual(k.lookup_interaction('贯叶金丝桃', 'Camptosar', book)[0]['id'], 'HDI-001')
        self.assertFalse(k.lookup_interaction('未知', 'irinotecan', book))
        self.assertEqual(k.resolve('PLT')[2], '血小板')
        self.assertEqual(len(k.resolve_regimen('folfirinox')), 4)

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            k.build(dict(k.DATA, entities=k.DATA['entities']*2))

    def test_adapter(self):
        rows = intake.records('目前服用贯叶连翘')
        facts, lost = intake.validate(rows, json.dumps([['R1','草药',term,'当前']
                                                       for term in ['贯叶连翘','圣约翰草']]))
        self.assertEqual(lost, 1)
        self.assertEqual(facts[0]['name'], '圣约翰草')
