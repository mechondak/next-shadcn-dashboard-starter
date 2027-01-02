import hashlib
import tempfile
import unittest
from pathlib import Path

import fitz

from danoob_curriculum.native_math_engine import (
    propose_rois, propose_document_rois, preflight_native_first, classify_native_page
)


def add_fraction(page, x, numerator, denominator, *, top=40, bar=45, bottom=55, size=8):
    page.insert_text((x, top), str(numerator), fontsize=size)
    page.draw_line((x - 2, bar), (x + 10, bar), width=.5)
    page.insert_text((x, bottom), str(denominator), fontsize=size)


class NativeFirstROITests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.sha = "a" * 64

    def tearDown(self):
        self.temp.cleanup()

    def test_one_row_expression_and_native_fraction(self):
        doc = fitz.open()
        page = doc.new_page(width=220, height=120)
        add_fraction(page, 30, "1", "2")
        page.insert_text((57, 50), "+", fontsize=12)
        add_fraction(page, 85, "3", "4")
        accepted = [p for p in propose_rois(page, 1, self.sha) if p["status"] == "candidate_pending_human_review"]
        self.assertEqual(len(accepted), 1)
        self.assertEqual(accepted[0]["candidate"], ["1/2", "+", "3/4"])
        self.assertFalse(accepted[0]["approved"])
        self.assertFalse(accepted[0]["published"])
        doc.close()

    def test_two_columns_are_separate_rois(self):
        doc = fitz.open()
        page = doc.new_page(width=260, height=120)
        page.insert_text((25, 55), "3+4=7", fontsize=12)
        page.insert_text((160, 55), "5+6=11", fontsize=12)
        accepted = [p for p in propose_rois(page, 1, self.sha) if p["status"] == "candidate_pending_human_review"]
        self.assertEqual(len(accepted), 2)
        self.assertEqual([p["candidate"] for p in accepted], [["3", "+", "4", "=", "7"], ["5", "+", "6", "=", "11"]])
        self.assertLess(accepted[0]["roi_pt"][2], accepted[1]["roi_pt"][0])
        doc.close()

    def test_text_collision_fails_closed(self):
        doc = fitz.open()
        page = doc.new_page(width=160, height=100)
        page.insert_text((25, 55), "3+4=7", fontsize=12)
        page.insert_text((40, 55), "A", fontsize=12)
        proposals = propose_rois(page, 1, self.sha)
        self.assertTrue(proposals)
        self.assertTrue(all(p["status"] == "hold" for p in proposals))
        self.assertTrue(any("text_collision" in p["hold_reasons"] for p in proposals))
        doc.close()

    def test_nested_fraction_is_one_hold_not_two_readings(self):
        doc = fitz.open()
        page = doc.new_page(width=120, height=140)
        page.insert_text((55, 40), "1", fontsize=8)
        page.draw_line((50, 45), (62, 45), width=.5)
        page.insert_text((55, 55), "2", fontsize=8)
        page.draw_line((50, 60), (62, 60), width=.5)
        page.insert_text((55, 70), "3", fontsize=8)
        proposals = propose_rois(page, 1, self.sha)
        self.assertEqual(len(proposals), 1)
        self.assertIsNone(proposals[0]["candidate"])
        self.assertEqual(proposals[0]["status"], "hold")
        self.assertIn("nested_or_overlapping_fraction", proposals[0]["hold_reasons"])
        self.assertEqual(proposals[0]["fraction_count"], 2)
        self.assertEqual(len(proposals[0]["glyph_ids"]), 3)
        doc.close()

    def test_blank_outline_never_invents_digit(self):
        doc = fitz.open()
        page = doc.new_page(width=180, height=100)
        add_fraction(page, 30, "1", "2")
        page.draw_rect(fitz.Rect(58, 37, 68, 47), color=(0, 0, 0), width=.5)
        page.insert_text((85, 50), "=", fontsize=12)
        page.insert_text((110, 50), "1", fontsize=12)
        proposals = propose_rois(page, 1, self.sha)
        self.assertTrue(all(p["approved"] is False and p["published"] is False for p in proposals))
        self.assertFalse(any("1/2+3/4" in str(p["candidate"]) for p in proposals))
        doc.close()

    def test_trailing_operator_is_held(self):
        doc = fitz.open()
        page = doc.new_page(width=150, height=100)
        page.insert_text((25, 55), "3+4=", fontsize=12)
        proposals = propose_rois(page, 1, self.sha)
        self.assertTrue(proposals)
        self.assertTrue(all(p["status"] == "hold" for p in proposals))
        self.assertTrue(any("incomplete_expression" in p["hold_reasons"] for p in proposals))
        doc.close()

    def test_native_page_does_not_trigger_ocr(self):
        doc = fitz.open()
        page = doc.new_page(width=100, height=100)
        page.insert_text((20, 40), "5+6=11", fontsize=12)
        result = classify_native_page(page, 1, self.sha)
        self.assertEqual(result["status"], "native_first_candidate")
        self.assertEqual(result["selective_regions_pt"], [])
        self.assertEqual(result["replacement_char_count"], 0)
        doc.close()

    def test_source_sha_binding_and_preflight(self):
        path = self.root / "tiny.pdf"
        doc = fitz.open()
        page = doc.new_page(width=100, height=100)
        page.insert_text((20, 40), "1+2=3", fontsize=12)
        doc.new_page(width=100, height=100)
        doc.save(path)
        doc.close()
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        result = preflight_native_first(path, digest)
        self.assertEqual(result["physical_pages"], 2)
        self.assertEqual(result["summary"]["native_first"], 1)
        self.assertEqual(result["summary"]["selective_ocr_candidate"], 0)
        self.assertFalse(result["ocr_executed"])
        self.assertFalse(result["database_write"])
        with self.assertRaisesRegex(ValueError, "SHA-256 mismatch"):
            propose_document_rois(path, "0" * 64)

    def test_source_identity_and_pending_state(self):
        doc = fitz.open()
        page = doc.new_page(width=160, height=100)
        page.insert_text((25, 55), "3+4=7", fontsize=12)
        proposals = propose_rois(page, 4, self.sha)
        self.assertTrue(proposals)
        for proposal in proposals:
            self.assertEqual(proposal["source_sha256"], self.sha)
            self.assertEqual(proposal["physical_page"], 4)
            self.assertFalse(proposal["approved"])
            self.assertFalse(proposal["published"])
            self.assertTrue(proposal["glyph_ids"])
        doc.close()

    def test_no_candidate_reuses_native_sources_across_columns(self):
        doc = fitz.open()
        page = doc.new_page(width=260, height=120)
        page.insert_text((25, 55), "3+4=7", fontsize=12)
        page.insert_text((160, 55), "5+6=11", fontsize=12)
        proposals = propose_rois(page, 1, self.sha)
        candidate = [p for p in proposals if p["status"] == "candidate_pending_human_review"]
        ids = [tuple(x) for p in candidate for x in p["glyph_ids"]]
        self.assertEqual(len(ids), len(set(ids)))
        doc.close()


if __name__ == "__main__":
    unittest.main()
