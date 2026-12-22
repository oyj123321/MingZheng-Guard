import json,os,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from library010 import build
from rag010 import search,resolve_concepts,parse_boolean_fts,pathway_hints
from intake import records,scan


class ClinicalV027Tests(unittest.TestCase):
    def setUp(self):
        self.dir=tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.root=Path(self.dir.name)
        (self.root/'sources').mkdir()
        # Add irinotecan, rivaroxaban, and a LiverTox-style Polygonum multiflorum fixture
        (self.root/'sources/irinotecan.json').write_text(json.dumps(dict(results=[dict(
            openfda=dict(generic_name=['irinotecan'],brand_name=['CAMPTOSAR'],route=['INTRAVENOUS']),
            set_id='iri',id='v1-iri',effective_time='20261201',version='1',
            drug_interactions=["Avoid St. John's wort (CYP3A4 inducer) with irinotecan; exposure to SN-38 is reduced."]
        )])))
        (self.root/'sources/rivaroxaban.json').write_text(json.dumps(dict(results=[dict(
            openfda=dict(generic_name=['rivaroxaban'],brand_name=['XARELTO'],route=['ORAL']),
            set_id='riv',id='v1-riv',effective_time='20261201',version='1',
            drug_interactions=["Avoid concomitant use of rivaroxaban with combined P-gp and strong CYP3A inducers like St. John's wort."]
        )])))
        (self.root/'pmid_hsw.json').write_text(json.dumps(dict(resultList=dict(result=[dict(
            pmid='99990001',pubYear='2025',
            title='Polygonum multiflorum Hepatotoxicity Review (LiverTox)',
            abstractText='Polygonum multiflorum (He Shou Wu) is associated with clinically apparent liver injury and hepatotoxicity.'
        )]))))
        build(self.root)
        self.env=patch.dict(os.environ,GUARD_KB=self.dir.name,GUARD_MODELS='')
        self.env.start()
        self.addCleanup(self.env.stop)

    def test_botanical_separation_and_parent_child(self):
        raw_c=resolve_concepts('生何首乌')
        prep_c=resolve_concepts('制何首乌')
        swt_c=resolve_concepts('首乌藤')
        tsq_c=resolve_concepts('土三七')
        sq_c=resolve_concepts('三七')
        self.assertEqual(raw_c[0]['id'],'CONCEPT:HSW_RAW')
        self.assertEqual(raw_c[0]['parent'],'CONCEPT:HSW')
        self.assertEqual(prep_c[0]['id'],'CONCEPT:HSW_PREP')
        self.assertEqual(prep_c[0]['parent'],'CONCEPT:HSW')
        self.assertEqual(swt_c[0]['id'],'CONCEPT:SWT')
        self.assertNotEqual(swt_c[0]['id'],'CONCEPT:HSW')
        self.assertEqual(tsq_c[0]['id'],'CONCEPT:TSQ')
        self.assertEqual(sq_c[0]['id'],'CONCEPT:SQ')
        _,notes=pathway_hints(swt_c,'首乌藤')
        self.assertTrue(any('严禁自动合并' in n for n in notes))

    def test_chinese_or_expansion_hits_english_livertox(self):
        res=search(self.root,'何首乌')
        self.assertTrue(res['items'])
        self.assertIn('Polygonum multiflorum',res['items'][0]['title'])

    def test_fts5_boolean_syntax(self):
        expr=parse_boolean_fts('伊立替康 OR 利伐沙班')
        self.assertIn(' OR ',expr)
        res_or=search(self.root,'伊立替康 OR 利伐沙班')
        self.assertGreaterEqual(len(res_or['items']),2)
        res_not=search(self.root,'圣约翰草 NOT 利伐沙班')
        self.assertEqual(len(res_not['items']),1)
        self.assertIn('伊立替康',res_not['items'][0]['title'])

    def test_shared_pathway_hint_when_no_direct_pair(self):
        res=search(self.root,'伊立替康 利伐沙班')
        self.assertEqual(res['items'],[])
        self.assertTrue(any('CYP3A4' in h and '圣约翰草' in h for h in res['hints']))
        self.assertIn('未命中不代表安全',res['status'])

    def test_pdac_traditional_intake_extraction(self):
        note='2026-12-18 今日主訴皮膚瘙癢，近期頸部腫大。\n2026-12-12 65歲，胰腺導管腺癌（PDAC），既往胃炎。\n2026-12-18 化療方案含伊立替康；目前服用利伐沙班；仍在自行服用聖約翰草。'
        names={f['name'] for f in scan(records(note))}
        self.assertTrue({'皮肤瘙痒','颈部肿大','胰腺癌','胃炎','伊立替康','利伐沙班','圣约翰草'}<=names)


if __name__=='__main__':
    unittest.main()
