import unittest
from intake import scan, records


class IntakeContext(unittest.TestCase):
    def test_synthetic_phrases(self):
        for note, expected in [
            ('已嘱患者如出现发热、黑便即赴急诊', {'发热':'条件假设','黑便':'条件假设'}),
            ('否认呕血，昨夜开始黑便两次', {'呕血':'否认','黑便':'当前'}),
            ('无发热、无寒战，惟右上腹闷痛渐显', {'发热':'否认','寒战':'否认','右上腹闷痛':'当前'}),
            ('家属前日发烧，患者自诉无不适', {'发热':'未知'}),
            ('2个月前曾发急性胆管炎，支架术后已退热', {'急性胆管炎':'历史已解'}),
            ('病历未提有无黑便', {'黑便':'未知'}),
            ('否认呕血但昨夜黑便', {'呕血':'否认','黑便':'当前'}),
        ]:
            with self.subTest(note=note):
                actual={f['name']:f['state'] for f in scan(records(note))}
                self.assertEqual(actual,expected)

class CompactReview(unittest.TestCase):
    def test_decode(self):
        from intake import decode_compact
        rows=records('已嘱患者如出现发热即赴急诊')
        facts=list(scan(rows))
        result,_=decode_compact(rows,facts,'[[5],[]]')
        self.assertEqual(result[0]['source'],'模型')
        self.assertEqual(result[0]['raw'],'发热')
        self.assertEqual(result[0]['state'],'条件假设')
        for raw in ('[[],[]]', '[[9],[]]', '[[true],[]]'):
            with self.assertRaises(ValueError):
                decode_compact(rows,facts,raw)
