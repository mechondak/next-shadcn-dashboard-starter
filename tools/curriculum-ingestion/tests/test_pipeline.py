import unittest
from danoob_curriculum.quality import QualityConfig, assess_line, text_damage_signals, poetry_visual_order, infer_section_candidates
from danoob_curriculum.pipeline import select_ocr_targets, make_review_queue, save_draft_checkpoint
import tempfile, json
from pathlib import Path

class PipelineTests(unittest.TestCase):
    def test_long_corrupt_text_detected(self):
        text=("long readable paragraph "*20)+"�"+("continuation "*20)
        self.assertIn("replacement_character",text_damage_signals(text)["flags"])
    def test_clean_long_text_not_flagged_by_length(self):
        self.assertEqual(text_damage_signals("clean paragraph "*80)["flags"],[])
    def test_target_selection_has_no_length_cutoff(self):
        rows=select_ocr_targets([{"page_number":1,"line_index":1,"raw_text":"clean "*80},{"page_number":1,"line_index":2,"raw_text":"broken �"+"clean "*80},{"page_number":1,"line_index":3,"raw_text":"","confidence":0.0}])
        self.assertEqual([x["line_index"] for x in rows],[2,3])
    def test_empty_and_disagreement_raise_priority(self):
        q=assess_line("p1:l1","bad �","PG text","")
        self.assertIn("ketab_empty",q.flags); self.assertIn("engine_disagreement",q.flags)
    def test_poetry_rtl_geometry(self):
        rows=poetry_visual_order([{"id":"left","bbox":[0,100,80,120]},{"id":"right","bbox":[120,101,200,121]}])
        self.assertEqual([x["id"] for x in rows],["right","left"])
    def test_toc_mapping_is_pending(self):
        x=infer_section_candidates([{"text":"Lesson 1","role":"heading","near_page_top":True}],[{"title":"Lesson 1"}])
        self.assertEqual(x[0]["status"],"candidate_pending_human_review")
    def test_checkpoint_is_non_publishing(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/"draft.json"; save_draft_checkpoint(p,"sha","0.1",[])
            d=json.loads(p.read_text()); self.assertFalse(d["database_write"]); self.assertFalse(d["published"])

if __name__ == "__main__": unittest.main()
