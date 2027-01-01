from __future__ import annotations

from dataclasses import dataclass
from difflib import SequenceMatcher
from typing import Any
import re
import unicodedata


@dataclass(frozen=True)
class QualityConfig:
    script_ranges: tuple[tuple[int, int], ...] = ()
    min_confidence: float = 0.85
    max_engine_disagreement: float = 0.08
    max_replacement_chars: int = 0
    max_private_use_ratio: float = 0.002
    max_control_ratio: float = 0.001
    high_dpi: int = 450
    source_dpi: int = 300


@dataclass
class LineQuality:
    line_id: str
    damage_score: float
    disagreement: float | None
    flags: list[str]
    priority: int
    needs_high_dpi: bool
    preferred_candidate: str | None
    preferred_reason: str | None


def normalize_for_comparison(value: str | None) -> str:
    value = unicodedata.normalize('NFC', value or '').translate(str.maketrans({'ي': 'ی', 'ى': 'ی', 'ك': 'ک'}))
    return ''.join(ch for ch in value if not ch.isspace() and unicodedata.category(ch) not in {'Mn', 'Cf', 'Pc', 'Pd', 'Ps', 'Pe', 'Po'})


def text_damage_signals(text: str | None, config: QualityConfig = QualityConfig()) -> dict[str, Any]:
    raw = text or ''
    n = max(1, len(raw))
    replacement = raw.count('\ufffd')
    private_use = sum(unicodedata.category(ch) == 'Co' for ch in raw)
    controls = sum(unicodedata.category(ch) == 'Cc' and ch not in '\n\r\t' for ch in raw)
    mojibake = len(re.findall(r'(?:[ÃÂØÙÐÞ][\u0080-\u00ff]|[\u0370-\u03ff])', raw))
    letters = [ch for ch in raw if ch.isalpha()]
    outside = sum(not any(lo <= ord(ch) <= hi for lo, hi in config.script_ranges) for ch in letters) if config.script_ranges else 0
    mismatch = outside / max(1, len(letters)) if config.script_ranges else 0.0
    flags: list[str] = []
    score = 0.0
    if replacement > config.max_replacement_chars:
        flags.append('replacement_character'); score += min(1.0, 0.65 + replacement / n * 8)
    if private_use / n > config.max_private_use_ratio:
        flags.append('private_use_glyphs'); score += min(0.7, private_use / n * 8)
    if controls / n > config.max_control_ratio:
        flags.append('control_characters'); score += min(0.6, controls / n * 20)
    if mojibake:
        flags.append('suspicious_mojibake_or_glyph_noise'); score += min(0.5, mojibake / n * 12)
    if config.script_ranges and mismatch > 0.25:
        flags.append('script_mismatch'); score += min(0.7, mismatch * 0.8)
    return {
        'score': round(min(1.0, score), 4), 'flags': flags, 'length': len(raw),
        'replacement_chars': replacement, 'private_use_chars': private_use,
        'control_chars': controls, 'script_mismatch_ratio': round(mismatch, 4)
    }


def engine_disagreement(a: str | None, b: str | None) -> float | None:
    aa, bb = normalize_for_comparison(a), normalize_for_comparison(b)
    if not aa and not bb: return None
    if not aa or not bb: return 1.0
    return round(1.0 - SequenceMatcher(None, aa, bb, autojunk=False).ratio(), 4)


def assess_line(line_id: str, existing_text: str | None, pg_text: str | None, ketab_text: str | None,
                pg_confidence: float | None = None, ketab_confidence: float | None = None,
                config: QualityConfig = QualityConfig()) -> LineQuality:
    signals = text_damage_signals(existing_text, config)
    flags = list(signals['flags'])
    priority = int(signals['score'] * 100)
    disagreement = engine_disagreement(pg_text, ketab_text)
    if not (pg_text or '').strip(): flags.append('pg_empty'); priority += 24
    if not (ketab_text or '').strip(): flags.append('ketab_empty'); priority += 24
    if not (pg_text or '').strip() and not (ketab_text or '').strip(): flags.append('both_ocr_empty'); priority += 30
    if disagreement is not None and disagreement > config.max_engine_disagreement:
        flags.append('engine_disagreement'); priority += min(35, int(disagreement * 45))
    for name, confidence in (('pg', pg_confidence), ('ketab', ketab_confidence)):
        if confidence is not None and confidence < config.min_confidence:
            flags.append(name + '_low_confidence'); priority += int((config.min_confidence - confidence) * 40) + 4
    preferred, reason = None, 'human_choice_required'
    if signals['score'] == 0 and disagreement is not None and disagreement <= config.max_engine_disagreement and pg_confidence is not None and ketab_confidence is not None and abs(pg_confidence - ketab_confidence) >= 0.12:
        preferred = 'pg' if pg_confidence > ketab_confidence else 'ketab'
        reason = 'confidence_gap_only_suggestion'
    return LineQuality(line_id, signals['score'], disagreement, sorted(set(flags)), min(250, priority), bool(flags), preferred, reason)


def poetry_visual_order(lines, direction: str = 'rtl', row_tolerance: float = 0.55):
    """Geometry-only order suggestion; never an automatic semantic decision."""
    prepared = []
    for item in lines:
        box = item.get('bbox') or item.get('bbox_px_300dpi')
        if not box or len(box) != 4: continue
        x0, y0, x1, y1 = map(float, box)
        prepared.append((item, (x0 + x1) / 2, (y0 + y1) / 2, max(1.0, y1 - y0)))
    prepared.sort(key=lambda x: x[2])
    rows = []
    for record in prepared:
        if not rows:
            rows.append([record]); continue
        previous = rows[-1]
        median_height = sorted(x[3] for x in previous)[len(previous) // 2]
        if abs(record[2] - sum(x[2] for x in previous) / len(previous)) <= median_height * row_tolerance:
            previous.append(record)
        else:
            rows.append([record])
    output = []
    for row in rows:
        row.sort(key=lambda x: x[1], reverse=(direction == 'rtl'))
        output.extend(x[0] for x in row)
    return output


def infer_section_candidates(heading_candidates: list[dict[str, Any]], toc_entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Weighted TOC suggestions; every result remains pending human review."""
    output = []
    for heading in heading_candidates:
        raw = heading.get('text') or ''
        normalized = normalize_for_comparison(raw)
        ranked = []
        for entry in toc_entries:
            title = normalize_for_comparison(entry.get('title', ''))
            if not title: continue
            similarity = SequenceMatcher(None, normalized, title, autojunk=False).ratio()
            score = 0.62 * similarity
            if heading.get('role') in {'heading', 'title', 'decorative_title'}: score += 0.18
            if heading.get('near_page_top'): score += 0.08
            if heading.get('same_page_number'): score += 0.12
            ranked.append((score, entry))
        ranked.sort(key=lambda item: item[0], reverse=True)
        output.append({
            'heading': raw,
            'candidate': ranked[0][1] if ranked else None,
            'weight': round(ranked[0][0], 4) if ranked else 0.0,
            'status': 'candidate_pending_human_review'
        })
    return output
