from __future__ import annotations

from pathlib import Path
from typing import Callable, Any
from dataclasses import asdict
import json
import os
import tempfile
import hashlib
import math

from .quality import QualityConfig, assess_line, text_damage_signals


def sha256_file(path: str | Path) -> str:
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def _canonical_hash(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False).encode('utf-8')).hexdigest()


def atomic_json(path: str | Path, payload: Any) -> None:
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=target.name + '.', suffix='.tmp', dir=target.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.flush()
            os.fsync(f.fileno())
        os.replace(temp_name, target)
    except Exception:
        try: os.unlink(temp_name)
        except FileNotFoundError: pass
        raise


def make_review_queue(pages: list[dict[str, Any]], config: QualityConfig = QualityConfig()) -> list[dict[str, Any]]:
    queue = []
    for page in pages:
        page_no = page.get('page_number')
        existing = page.get('existing_neon', {})
        for line in page.get('ocr_candidates', {}).get('lines', []):
            line_existing = line.get('existing_text')
            q = assess_line(
                line_id=f"{page_no}:{line.get('line_index')}",
                existing_text=line_existing if line_existing is not None else existing.get('normalized_text', ''),
                pg_text=line.get('primary_pg'),
                ketab_text=line.get('comparison_ketab'),
                config=config
            )
            queue.append({
                'page_number': page_no, 'line_index': line.get('line_index'),
                'bbox': line.get('bbox_px_300dpi') or line.get('bbox'),
                'role_candidate': line.get('role_candidate', 'unknown'),
                'existing_raw': line.get('existing_raw', existing.get('raw_text', '')),
                'existing_normalized': line_existing if line_existing is not None else existing.get('normalized_text', ''),
                'quality_scope': 'line' if line_existing is not None else 'page_inherited',
                'pg_raw': line.get('primary_pg'), 'ketab_raw': line.get('comparison_ketab'),
                'quality': q.__dict__, 'review_status': 'pending'
            })
    return sorted(queue, key=lambda x: x['quality']['priority'], reverse=True)


def select_ocr_targets(line_blocks: list[dict[str, Any]], config: QualityConfig = QualityConfig()) -> list[dict[str, Any]]:
    selected = []
    for block in line_blocks:
        signals = text_damage_signals(block.get('raw_text', ''), config)
        flags = list(signals['flags'])
        confidence = block.get('confidence')
        if confidence is not None and confidence < config.min_confidence: flags.append('low_confidence')
        if not (block.get('raw_text') or '').strip(): flags.append('empty_text_layer')
        if flags:
            selected.append({**block, 'ocr_required': True, 'quality_flags': sorted(set(flags)),
                             'quality_score': signals['score'], 'review_status': 'pending'})
    return selected


def crop_line_at_dpi(pdf_path: str | Path, page_number: int, bbox_source_pixels: list[float],
                     output_path: str | Path, dpi: int = 450, *, source_dpi: int = 300) -> str:
    import fitz
    doc = fitz.open(pdf_path)
    try:
        if not 1 <= page_number <= len(doc): raise ValueError('Crop page outside PDF')
        page = doc[page_number - 1]
        rect = fitz.Rect(*(float(v) * 72.0 / source_dpi for v in bbox_source_pixels))
        if not page.rect.contains(rect) or rect.is_empty: raise ValueError('Crop outside page bounds')
        pix = page.get_pixmap(matrix=fitz.Matrix(dpi / 72.0, dpi / 72.0), clip=rect, alpha=False)
        pix.save(str(output_path))
    finally:
        doc.close()
    return str(output_path)


def run_selected_ocr(line_crop: str | Path, pg_runner: Callable[[str], dict],
                     ketab_runner: Callable[[str], dict]) -> dict:
    pg = pg_runner(str(line_crop))
    ketab = ketab_runner(str(line_crop))
    return {
        'pg': {'raw': pg.get('text'), 'confidence': pg.get('confidence'), 'engine': 'pg'},
        'ketab': {'raw': ketab.get('text'), 'confidence': ketab.get('confidence'), 'engine': 'ketab'},
        'selection': 'human_review_required', 'approved': False
    }


def _process_selected_lines_locked(
    pdf_path: str | Path, selected_lines: list[dict[str, Any]], output_dir: str | Path,
    pg_runner: Callable[[str], dict], ketab_runner: Callable[[str], dict],
    config: QualityConfig = QualityConfig(), checkpoint_path: str | Path | None = None,
    *, engine_versions: dict[str, str] | None = None
) -> list[dict[str, Any]]:
    schema = 'danoob-curriculum-selected-lines-v2'
    if checkpoint_path is not None and (
        not isinstance(engine_versions, dict) or set(engine_versions) != {'pg', 'ketab'}
        or not all(isinstance(v, str) and v.strip() for v in engine_versions.values())
    ):
        raise ValueError('Checkpoint requires explicit PG and Ketab model/runner versions')
    for dpi in (config.source_dpi, config.high_dpi):
        if type(dpi) is not int or not 1 <= dpi <= 1200: raise ValueError('DPI must be an integer in 1..1200')

    seen = set()
    for item in selected_lines:
        page, line, box = item.get('page_number'), item.get('line_index'), item.get('bbox')
        if type(page) is not int or page < 1 or type(line) is not int or line < 0:
            raise ValueError('Invalid page/line identifier')
        if (page, line) in seen: raise ValueError('Duplicate page/line in selected input')
        seen.add((page, line))
        if box is not None and (
            not isinstance(box, (list, tuple)) or len(box) != 4
            or not all(type(v) in (int, float) and math.isfinite(v) for v in box)
            or min(box) < 0 or box[0] >= box[2] or box[1] >= box[3]
        ): raise ValueError('Invalid crop geometry')

    source_sha = sha256_file(pdf_path)
    manifest = {
        'schema': schema, 'source_sha256': source_sha, 'pipeline_version': '0.1.1',
        'config': asdict(config), 'engine_versions': engine_versions,
        'selection_sha256': _canonical_hash(selected_lines)
    }
    run_sha = _canonical_hash(manifest)
    keys = {f"{source_sha}:{run_sha}:{x['page_number']}:{x['line_index']}" for x in selected_lines}
    output, completed = [], set()

    if checkpoint_path and Path(checkpoint_path).exists():
        try:
            prior = json.loads(Path(checkpoint_path).read_text(encoding='utf-8'))
            if prior.get('run_sha256') != run_sha or _canonical_hash(prior.get('manifest')) != run_sha:
                raise ValueError('Checkpoint identity mismatch; keep old draft and choose a fresh checkpoint')
            output = prior['results']
            if not isinstance(output, list): raise ValueError('Invalid checkpoint results')
            for record in output:
                key = record.get('idempotency_key')
                expected = f"{source_sha}:{run_sha}:{record.get('page_number')}:{record.get('line_index')}"
                if (key not in keys or key in completed or record.get('approved') is not False
                    or record.get('status') not in ('needs_manual_crop', 'draft_pending_human_review')
                    or key != expected):
                    raise ValueError('Checkpoint has foreign, duplicate, malformed, or approved result')
                completed.add(key)
        except (OSError, TypeError, KeyError, AttributeError, ValueError) as exc:
            raise ValueError('Checkpoint rejected; original preserved: ' + str(exc)) from exc

    target_dir = Path(output_dir) / source_sha / run_sha
    target_dir.mkdir(parents=True, exist_ok=True)

    def save():
        if checkpoint_path:
            atomic_json(checkpoint_path, {
                'source_sha256': source_sha, 'run_sha256': run_sha, 'manifest': manifest,
                'status': 'draft_pending_human_review', 'results': output,
                'database_write': False, 'approved': False, 'published': False
            })

    for item in selected_lines:
        key = f"{source_sha}:{run_sha}:{item['page_number']}:{item['line_index']}"
        if key in completed: continue
        bbox = item.get('bbox')
        if bbox is None:
            output.append({**item, 'idempotency_key': key, 'status': 'needs_manual_crop', 'approved': False})
            completed.add(key); save(); continue
        crop = target_dir / f"page-{item['page_number']}-line-{item['line_index']}-dpi-{config.high_dpi}.png"
        crop_line_at_dpi(pdf_path, item['page_number'], bbox, crop, dpi=config.high_dpi, source_dpi=config.source_dpi)
        candidates = run_selected_ocr(crop, pg_runner, ketab_runner)
        output.append({**item, 'crop_path': str(crop), 'candidates': candidates,
                       'idempotency_key': key, 'status': 'draft_pending_human_review', 'approved': False})
        completed.add(key); save()
    return output


def process_selected_lines(
    pdf_path: str | Path, selected_lines: list[dict[str, Any]], output_dir: str | Path,
    pg_runner: Callable[[str], dict], ketab_runner: Callable[[str], dict],
    config: QualityConfig = QualityConfig(), checkpoint_path: str | Path | None = None,
    *, engine_versions: dict[str, str] | None = None
) -> list[dict[str, Any]]:
    if checkpoint_path is None:
        return _process_selected_lines_locked(pdf_path, selected_lines, output_dir, pg_runner, ketab_runner,
                                              config, checkpoint_path, engine_versions=engine_versions)
    target = Path(checkpoint_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    lock_path = target.with_name(target.name + '.lock')
    try:
        fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError as exc:
        raise ValueError('Checkpoint already locked; verify no active writer before recovery') from exc
    try:
        os.close(fd)
        return _process_selected_lines_locked(pdf_path, selected_lines, output_dir, pg_runner, ketab_runner,
                                              config, checkpoint_path, engine_versions=engine_versions)
    finally:
        lock_path.unlink(missing_ok=True)


def save_draft_checkpoint(path: str | Path, source_sha: str, pipeline_version: str,
                          queue: list[dict[str, Any]]) -> None:
    atomic_json(path, {
        'source_sha256': source_sha,
        'pipeline_version': pipeline_version,
        'status': 'draft_pending_human_review',
        'review_queue': queue,
        'database_write': False,
        'approved': False,
        'published': False
    })
