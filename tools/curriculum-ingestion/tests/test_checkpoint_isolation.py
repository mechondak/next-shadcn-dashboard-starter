import copy
import json
import tempfile
import unittest
from pathlib import Path

import fitz

from danoob_curriculum.pipeline import process_selected_lines, sha256_file
from danoob_curriculum.quality import QualityConfig


class IsolationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.a, self.b = self.root / 'a.pdf', self.root / 'b.pdf'
        for path, text in ((self.a, 'Synthetic book A'), (self.b, 'Synthetic book B')):
            doc = fitz.open()
            page = doc.new_page(width=144, height=144)
            page.insert_text((10, 28), text)
            doc.save(path)
            doc.close()
        self.checkpoint = self.root / 'run.json'
        self.calls = []
        self.versions = {'pg': 'test-pg-recording-runner-v1', 'ketab': 'test-ketab-recording-runner-v1'}
        self.line = [{'page_number': 1, 'line_index': 0, 'bbox': [10, 10, 400, 250]}]

    def tearDown(self):
        self.temp.cleanup()

    def run_engine(self, pdf=None, lines=None, config=None, checkpoint=None, versions=None):
        def runner(crop):
            self.calls.append(Path(crop))
            pix = fitz.Pixmap(crop)
            return {'text': 'SIMULATED OCR OUTPUT', 'confidence': .99, 'width': pix.width}
        return process_selected_lines(
            pdf or self.a, self.line if lines is None else lines, self.root / 'crops',
            runner, runner, config or QualityConfig(), checkpoint or self.checkpoint,
            engine_versions=self.versions if versions is None else versions
        )

    def test_real_crop_resume_once(self):
        first = self.run_engine()
        self.assertEqual(len(self.calls), 2)
        self.assertTrue(self.calls[0].exists())
        self.assertIn(sha256_file(self.a), str(self.calls[0]))
        second = self.run_engine()
        self.assertEqual(first, second)
        self.assertEqual(len(self.calls), 2)

    def test_cross_book_fail_closed_and_preserve(self):
        self.run_engine()
        old = self.checkpoint.read_bytes()
        with self.assertRaisesRegex(ValueError, 'identity mismatch'):
            self.run_engine(self.b)
        self.assertEqual(self.checkpoint.read_bytes(), old)
        self.assertEqual(len(self.calls), 2)

    def test_separate_book_checkpoint_and_crop_path(self):
        first = self.run_engine()
        second = self.run_engine(self.b, checkpoint=self.root / 'book-b.json')
        self.assertEqual(len(first), 1)
        self.assertEqual(len(second), 1)
        self.assertNotEqual(first[0]['crop_path'], second[0]['crop_path'])
        self.assertIn(sha256_file(self.b), second[0]['crop_path'])

    def test_model_config_and_geometry_change_rejected(self):
        self.run_engine()
        old = self.checkpoint.read_bytes()
        for kwargs in (
            {'config': QualityConfig(high_dpi=500)},
            {'versions': {'pg': 'v2', 'ketab': 'v1'}},
            {'lines': [{'page_number': 1, 'line_index': 0, 'bbox': [20, 10, 400, 250]}]}
        ):
            with self.assertRaisesRegex(ValueError, 'identity mismatch'):
                self.run_engine(**kwargs)
        self.assertEqual(self.checkpoint.read_bytes(), old)

    def test_legacy_corrupt_checkpoint_not_overwritten(self):
        for old in (b'{"results":[]}', b'invalid JSON'):
            self.checkpoint.write_bytes(old)
            with self.assertRaisesRegex(ValueError, 'original preserved'):
                self.run_engine()
            self.assertEqual(self.checkpoint.read_bytes(), old)

    def test_duplicate_foreign_and_approved_results_rejected(self):
        self.run_engine()
        snapshot = json.loads(self.checkpoint.read_text())
        for action in ('duplicate', 'foreign', 'approved'):
            data = copy.deepcopy(snapshot)
            if action == 'duplicate':
                data['results'].append(copy.deepcopy(data['results'][0]))
            elif action == 'foreign':
                data['results'][0]['idempotency_key'] = 'other'
            else:
                data['results'][0]['approved'] = True
            self.checkpoint.write_text(json.dumps(data))
            old = self.checkpoint.read_bytes()
            with self.assertRaisesRegex(ValueError, 'original preserved'):
                self.run_engine()
            self.assertEqual(old, self.checkpoint.read_bytes())

    def test_pending_manual_crop_cannot_mutate_to_different_geometry(self):
        first = self.run_engine(lines=[{'page_number': 1, 'line_index': 0, 'bbox': None}])
        self.assertEqual(first[0]['status'], 'needs_manual_crop')
        self.assertEqual(len(self.calls), 0)
        with self.assertRaisesRegex(ValueError, 'identity mismatch'):
            self.run_engine()

    def test_missing_model_identity_blocked(self):
        with self.assertRaises(ValueError):
            self.run_engine(versions={})
        self.assertFalse(self.checkpoint.exists())
        self.assertEqual(len(self.calls), 0)

    def test_duplicate_and_path_traversal_ids_rejected(self):
        for lines in (
            self.line * 2,
            [{'page_number': 1, 'line_index': '../x', 'bbox': None}],
            [{'page_number': 1, 'line_index': 1, 'bbox': [0, 0, -1, 2]}]
        ):
            with self.assertRaises(ValueError):
                self.run_engine(lines=lines)
        self.assertFalse(self.checkpoint.exists())
        self.assertEqual(len(self.calls), 0)

    def test_out_of_range_crop_rejected(self):
        with self.assertRaises(ValueError):
            self.run_engine(lines=[{'page_number': 2, 'line_index': 0, 'bbox': [10, 10, 400, 250]}])
        with self.assertRaises(ValueError):
            self.run_engine(lines=[{'page_number': 1, 'line_index': 0, 'bbox': [10, 10, 900, 250]}])
        self.assertFalse(self.checkpoint.exists())
        self.assertEqual(len(self.calls), 0)

    def test_writer_lock_not_overwritten_or_removed(self):
        lock = self.checkpoint.with_name(self.checkpoint.name + '.lock')
        lock.write_text('other writer')
        with self.assertRaisesRegex(ValueError, 'already locked'):
            self.run_engine()
        self.assertEqual(lock.read_text(), 'other writer')
        self.assertFalse(self.checkpoint.exists())

    def test_source_dpi_used_in_real_render(self):
        result = self.run_engine(
            config=QualityConfig(source_dpi=150, high_dpi=450),
            lines=[{'page_number': 1, 'line_index': 0, 'bbox': [10, 10, 200, 100]}]
        )
        pix = fitz.Pixmap(result[0]['crop_path'])
        self.assertEqual(pix.width, 570)


if __name__ == '__main__':
    unittest.main()
