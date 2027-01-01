import json
import tempfile
import unittest
from pathlib import Path

from danoob_curriculum.quality import (
    QualityConfig, text_damage_signals, assess_line, poetry_visual_order, infer_section_candidates
)
from danoob_curriculum.pipeline import make_review_queue, save_draft_checkpoint, select_ocr_targets


class QualityTests(unittest.TestCase):
    def test_long_corrupt_text_detected_independent_of_length(self):
        text = ('این متن ظاهراً طولانی است ' * 20) + '\ufffd' + ('ادامه متن ' * 20)
        result = text_damage_signals(text)
        self.assertGreater(result['score'], 0)
        self.assertIn('replacement_character', result['flags'])

    def test_clean_long_text_not_flagged_by_length(self):
        result = text_damage_signals('This is a perfectly readable long paragraph. ' * 40)
        self.assertEqual(result['score'], 0)
        self.assertEqual(result['flags'], [])

    def test_empty_and_disagreement_are_flags(self):
        q = assess_line('p1:l1', 'damaged\ufffd', 'candidate one', '')
        self.assertIn('replacement_character', q.flags)
        self.assertIn('ketab_empty', q.flags)
        self.assertIn('engine_disagreement', q.flags)
        self.assertTrue(q.needs_high_dpi)

    def test_confidence_gap_is_only_suggestion_not_approval(self):
        q = assess_line('p1:l2', 'clean source', 'same words', 'same words', .96, .71)
        self.assertEqual(q.preferred_candidate, 'pg')
        self.assertEqual(q.preferred_reason, 'confidence_gap_only_suggestion')

    def test_poetry_geometry_right_to_left(self):
        lines = [
            {'id': 'left', 'bbox': [10, 100, 100, 120]},
            {'id': 'right', 'bbox': [150, 101, 250, 121]},
            {'id': 'next', 'bbox': [10, 145, 100, 165]}
        ]
        self.assertEqual([x['id'] for x in poetry_visual_order(lines)], ['right', 'left', 'next'])

    def test_ocr_target_selection_ignores_length_cutoff(self):
        blocks = [
            {'page_number': 1, 'line_index': 0, 'raw_text': 'متن سالم طولانی ' * 40},
            {'page_number': 1, 'line_index': 1, 'raw_text': ('متن خراب طولانی ' * 40) + '\ufffd'},
            {'page_number': 1, 'line_index': 2, 'raw_text': '', 'confidence': 0.0}
        ]
        selected = select_ocr_targets(blocks)
        self.assertEqual([x['line_index'] for x in selected], [1, 2])
        self.assertTrue(all(x['ocr_required'] for x in selected))

    def test_section_candidate_is_unverified(self):
        result = infer_section_candidates(
            [{'text': 'Lesson on knowledge', 'role': 'heading', 'near_page_top': True}],
            [{'title': 'Lesson on knowledge', 'chapter': 2}]
        )
        self.assertEqual(result[0]['status'], 'candidate_pending_human_review')
        self.assertGreater(result[0]['weight'], .8)

    def test_queue_and_checkpoint_are_durable_and_non_mutating(self):
        pages = [{
            'page_number': 1,
            'existing_neon': {'raw_text': 'bad\ufffd', 'normalized_text': 'bad\ufffd'},
            'ocr_candidates': {'lines': [{'line_index': 0, 'primary_pg': 'PG', 'comparison_ketab': 'Ketab', 'bbox_px_300dpi': [1, 2, 3, 4]}]}
        }]
        queue = make_review_queue(pages)
        self.assertEqual(len(queue), 1)
        self.assertEqual(queue[0]['review_status'], 'pending')
        with tempfile.TemporaryDirectory() as td:
            path = Path(td) / 'checkpoint.json'
            save_draft_checkpoint(path, 'abc', '0.1.1', queue)
            data = json.loads(path.read_text())
            self.assertFalse(data['database_write'])
            self.assertFalse(data['approved'])
            self.assertFalse(data['published'])


if __name__ == '__main__':
    unittest.main()
