import unittest
from unittest.mock import patch
from guard import app
from workbench import render, KEYS
from cases import NOTES
from pilot import digest


class DeskTests(unittest.TestCase):
    def test_sources(self):
        html = render()
        for key in ('therapy', *KEYS):
            self.assertIn(NOTES[key], html)
            self.assertIn(digest(NOTES[key]), html)
        self.assertNotIn('__DATA__',html)
        self.assertNotIn('"facts": null',html)

    def test_changed_prompt(self):
        with patch('workbench.prompts', return_value=['changed']):
            self.assertIn('"facts": null',render())

    def test_fallback(self):
        with patch('workbench.json.loads',side_effect=ValueError):
            self.assertIn('"facts": null',render())

    def test_lab(self):
        with app.test_client() as client:
            with client.get('/demo') as res:
                self.assertEqual(res.get_data(as_text=True),render())
            with client.get('/lab') as res:
                self.assertIn('v0.2',res.get_data(as_text=True))
