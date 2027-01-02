from __future__ import annotations

import hashlib
import math
import statistics
import unicodedata
from collections import Counter

import fitz


MATH_OPERATORS = set("+-−÷×=<>/٫.,٬٪%")


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def glyphs(page):
    """Retain native PDF glyphs, physical coordinates and source identity."""
    result = []
    for bi, block in enumerate(page.get_text("rawdict")["blocks"]):
        for li, line in enumerate(block.get("lines", [])):
            for si, span in enumerate(line.get("spans", [])):
                for ci, char in enumerate(span.get("chars", [])):
                    x0, y0, x1, y1 = map(float, char["bbox"])
                    if x1 <= x0 or y1 <= y0:
                        continue
                    result.append({
                        "char": char["c"], "bbox": [x0, y0, x1, y1],
                        "origin": list(char["origin"]), "font": span["font"],
                        "size": float(span["size"]), "location": [bi, li, si, ci]
                    })
    return result


def _digit(glyph):
    try:
        return str(unicodedata.decimal(glyph["char"]))
    except (ValueError, TypeError):
        return None


def _center(box):
    return ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)


def _union(boxes):
    return [min(b[0] for b in boxes), min(b[1] for b in boxes),
            max(b[2] for b in boxes), max(b[3] for b in boxes)]


def _inside(roi, box, tolerance=0.5):
    return (box[0] >= roi[0] - tolerance and box[1] >= roi[1] - tolerance
            and box[2] <= roi[2] + tolerance and box[3] <= roi[3] + tolerance)


def _intersects(a, b):
    return min(a[2], b[2]) - max(a[0], b[0]) > 1 and min(a[3], b[3]) - max(a[1], b[1]) > 1


def _number(row, x0, x1):
    row = sorted(row, key=lambda g: _center(g["bbox"])[0])
    if not 1 <= len(row) <= 4:
        return None
    if max(_center(g["bbox"])[1] for g in row) - min(_center(g["bbox"])[1] for g in row) > max(g["size"] for g in row) * .16:
        return None
    if len({g["font"] for g in row}) != 1:
        return None
    for a, b in zip(row, row[1:]):
        if abs(a["bbox"][2] - b["bbox"][0]) > max(a["size"], b["size"]) * .28:
            return None
    extent = (row[0]["bbox"][0], row[-1]["bbox"][2])
    if extent[0] < x0 - 2 or extent[1] > x1 + 2:
        return None
    return {
        "digits": "".join(_digit(g) for g in row), "raw_glyphs": row,
        "bbox": [extent[0], min(g["bbox"][1] for g in row),
                 extent[1], max(g["bbox"][3] for g in row)]
    }


def fraction_candidates(page, gs=None, drawings=None):
    """Native vector/underscore fraction evidence; no OCR or answer inference."""
    gs = glyphs(page) if gs is None else gs
    drawings = page.get_drawings() if drawings is None else drawings
    numbers = [g for g in gs if _digit(g) is not None]
    bars = []
    for di, drawing in enumerate(drawings):
        if drawing.get("type") not in ("s", "fs"):
            continue
        for ii, item in enumerate(drawing.get("items", [])):
            if item[0] != "l":
                continue
            a, b = item[1:3]
            x0, x1 = sorted((float(a.x), float(b.x)))
            y = (a.y + b.y) / 2
            if abs(a.y - b.y) > .25 or not 3.5 <= x1 - x0 <= 35:
                continue
            if any(math.dist(((x0 + x1) / 2, y), ((v[0] + v[1]) / 2, v[2])) < .8 for v in bars):
                continue
            bars.append((x0, x1, y, [di, ii], None))
    groups = []
    for g in sorted((g for g in gs if g["char"] == "_"),
                    key=lambda g: (g["font"], round(g["origin"][1], 1), g["bbox"][0])):
        if groups and g["font"] == groups[-1][-1]["font"] and abs(g["origin"][1] - groups[-1][-1]["origin"][1]) < .25 and abs(g["bbox"][0] - groups[-1][-1]["bbox"][2]) < .6:
            groups[-1].append(g)
        else:
            groups.append([g])
    for group in groups:
        if not 2 <= len(group) <= 4:
            continue
        x0, x1 = group[0]["bbox"][0], group[-1]["bbox"][2]
        y = sum(g["origin"][1] + .15 * g["size"] for g in group) / len(group)
        if 3.5 <= x1 - x0 <= 35 and not any(math.dist(((x0 + x1) / 2, y), ((v[0] + v[1]) / 2, v[2])) < .8 for v in bars):
            bars.append((x0, x1, y, None, group))
    result = []
    for x0, x1, y, draw_ref, bar_glyphs in bars:
        top, bottom = [], []
        for g in numbers:
            cx, cy = _center(g["bbox"])
            size = g["size"]
            if size < 5 or size > 24 or not x0 - .8 <= cx <= x1 + .8:
                continue
            if .28 * size <= y - cy <= 1.05 * size:
                top.append(g)
            elif .28 * size <= cy - y <= 1.05 * size:
                bottom.append(g)
        numerator, denominator = _number(top, x0, x1), _number(bottom, x0, x1)
        if not numerator or not denominator:
            continue
        if numerator["raw_glyphs"][0]["font"] != denominator["raw_glyphs"][0]["font"]:
            continue
        nsize, dsize = numerator["raw_glyphs"][0]["size"], denominator["raw_glyphs"][0]["size"]
        if abs(nsize - dsize) > .2 * max(nsize, dsize):
            continue
        result.append({
            "bar_bbox_pt": [x0, y, x1, y], "bar_draw_index": draw_ref,
            "bar_glyphs": bar_glyphs, "numerator": numerator,
            "denominator": denominator,
            "warnings": ["zero_denominator_requires_review"] if denominator["digits"] == "0" else [],
            "approved": False, "published": False
        })
    return result


def _comparator_shape(page, glyph, all_glyphs):
    box = glyph["bbox"]
    if any(other["location"] != glyph["location"] and not other["char"].isspace()
           and _intersects(box, other["bbox"]) for other in all_glyphs):
        return None
    pix = page.get_pixmap(matrix=fitz.Matrix(5, 5), clip=fitz.Rect(box), colorspace=fitz.csGRAY)
    width, samples = pix.width, pix.samples
    rows = []
    for y in range(pix.height):
        xs = [x for x in range(width) if samples[y * width + x] < 110]
        if xs:
            if max(xs) - min(xs) + 1 > len(xs) + 2:
                return None
            rows.append((y, statistics.mean(xs)))
    if len(rows) < 12 or rows[-1][0] - rows[0][0] + 1 > len(rows) + 2:
        return None
    n, k = len(rows), max(2, len(rows) // 6)
    top = statistics.mean(x[1] for x in rows[:k])
    mid = statistics.mean(x[1] for x in rows[n // 2 - k // 2:n // 2 + k // 2 + 1])
    bottom = statistics.mean(x[1] for x in rows[-k:])
    if abs(top - bottom) > width * .22 or min(abs(mid - top), abs(mid - bottom)) < width * .35 or (mid - top) * (mid - bottom) <= 0:
        return None
    direction = 1 if mid > top else -1
    slopes = [direction * (b[1] - a[1]) for a, b in zip(rows, rows[1:n // 2 + 1])]
    slopes += [direction * (a[1] - b[1]) for a, b in zip(rows[n // 2:], rows[n // 2 + 1:])]
    if sum(v < -.8 for v in slopes) > 2:
        return None
    return ">" if direction == 1 else "<"


def _extract_equation(page, roi, context=None):
    if len(roi) != 4 or not all(math.isfinite(v) for v in roi) or not (0 <= roi[0] < roi[2] <= page.rect.width and 0 <= roi[1] < roi[3] <= page.rect.height):
        raise ValueError("invalid ROI")
    allg = context["glyphs"] if context else glyphs(page)
    drawings = context["drawings"] if context else page.get_drawings()
    fractions = context["fractions"] if context else fraction_candidates(page, allg, drawings)
    selected = [g for g in allg if not g["char"].isspace() and roi[0] <= _center(g["bbox"])[0] <= roi[2] and roi[1] <= _center(g["bbox"])[1] <= roi[3]]
    warnings = []
    if any(not _inside(roi, g["bbox"]) for g in allg if not g["char"].isspace() and _intersects(roi, g["bbox"])):
        warnings.append("roi_boundary_glyph")
    def local_touch(box):
        return min(roi[2], box[2] + .3) - max(roi[0], box[0] - .3) > 0 and min(roi[3], box[3] + .3) - max(roi[1], box[1] - .3) > 0
    for drawing in drawings:
        box = list(drawing["rect"])
        if drawing["type"] == "s" and max(box[2] - box[0], box[3] - box[1]) <= 40 and local_touch(box) and not _inside(roi, box):
            warnings.append("roi_boundary_vector")
    tokens, used_glyphs, used_draws = [], set(), set()
    def add(token, box, glyph_refs=(), draw_refs=(), kind="operand"):
        ids = [tuple(g["location"]) for g in glyph_refs]
        if any(i in used_glyphs for i in ids) or any(i in used_draws for i in draw_refs):
            warnings.append("duplicate_source_consumption")
        used_glyphs.update(ids); used_draws.update(draw_refs)
        tokens.append({"token": token, "bbox": box, "glyph_ids": [list(i) for i in ids], "draw_ids": list(draw_refs), "kind": kind})
    for f in fractions:
        bar = f["bar_bbox_pt"]
        if not (roi[0] <= (bar[0] + bar[2]) / 2 <= roi[2] and roi[1] <= bar[1] <= roi[3]):
            continue
        refs = f["numerator"]["raw_glyphs"] + f["denominator"]["raw_glyphs"] + (f["bar_glyphs"] or [])
        if any(not _inside(roi, g["bbox"]) for g in refs):
            warnings.append("fraction_crosses_roi"); continue
        if f["bar_glyphs"] and any(tuple(g["location"]) not in {tuple(x["location"]) for x in selected if x["char"] == "_"} for g in f["bar_glyphs"]):
            warnings.append("unverified_underscore_bar"); continue
        if f["warnings"]:
            warnings.extend(f["warnings"])
        draw_refs = [f["bar_draw_index"][0]] if f["bar_draw_index"] else []
        add(f["numerator"]["digits"] + "/" + f["denominator"]["digits"],
            _union([bar, f["numerator"]["bbox"], f["denominator"]["bbox"]]), refs, draw_refs, "fraction")
    # Empty outlined boxes/circles are explicit blanks, never inferred digits.
    for di, drawing in enumerate(drawings):
        box = list(drawing["rect"]); w, h = box[2] - box[0], box[3] - box[1]
        kinds = [item[0] for item in drawing.get("items", [])]
        closed = bool(drawing.get("closePath")) or kinds == ["re"] or (kinds and kinds[0] == "c" and kinds[-1] in ("c", "l") and drawing["items"][0][1].distance_to(drawing["items"][-1][-1]) < .3)
        if drawing["type"] != "s" or drawing.get("fill") is not None or not closed or not (6 <= w <= 30 and 6 <= h <= 30 and .85 <= w / h <= 1.15):
            continue
        if not (roi[0] <= (box[0] + box[2]) / 2 <= roi[2] and roi[1] <= (box[1] + box[3]) / 2 <= roi[3]):
            continue
        inside = [g for g in selected if box[0] <= _center(g["bbox"])[0] <= box[2] and box[1] <= _center(g["bbox"])[1] <= box[3]]
        if not inside and (kinds == ["re"] or (kinds.count("c") == 4 and kinds.count("l") in (0, 4))):
            add("?", box, (), [di], "blank")
    remain = [g for g in selected if tuple(g["location"]) not in used_glyphs]
    remain.sort(key=lambda g: _center(g["bbox"])[0])
    i = 0
    while i < len(remain):
        g, char = remain[i], remain[i]["char"]
        if _digit(g) is not None:
            group = [g]; i += 1
            while i < len(remain):
                nxt, prev = remain[i], group[-1]
                if not (_digit(nxt) is not None or nxt["char"] in ("/", "٫", ".", "٬")) or abs(nxt["origin"][1] - prev["origin"][1]) > .3 or abs(nxt["bbox"][0] - prev["bbox"][2]) > max(nxt["size"], prev["size"]) * .22:
                    break
                group.append(nxt); i += 1
            value = "".join(_digit(x) if _digit(x) is not None else x["char"] for x in group)
            if any(c in value for c in ("/", "٫", ".", "٬")):
                if _digit(group[-1]) is None: warnings.append("incomplete_decimal_glyphs")
                value = "dec:" + value
            add(value, _union([x["bbox"] for x in group]), group, (), "number")
            continue
        if char in MATH_OPERATORS:
            value = {"-": "−", "،": ","}.get(char, char)
            if char in "<>":
                proof = _comparator_shape(page, g, allg)
                if proof is None:
                    warnings.append("ambiguous_bidi_comparator")
                else:
                    value = proof
            add(value, g["bbox"], [g], (), "operator")
        else:
            warnings.append("unclassified_glyph:" + repr(char))
        i += 1
    if not tokens:
        warnings.append("empty")
    if tokens:
        heights = [t["bbox"][3] - t["bbox"][1] for t in tokens]
        centers = [_center(t["bbox"])[1] for t in tokens]
        if max(centers) - min(centers) > max(4, max(heights) * .3):
            warnings.append("multiple_baselines")
        tokens.sort(key=lambda t: _center(t["bbox"])[0])
        if any(a["bbox"][2] > b["bbox"][0] + 1.5 for a, b in zip(tokens, tokens[1:])):
            warnings.append("overlapping_tokens")
        if any(a["kind"] not in ("operator", "blank") and b["kind"] not in ("operator", "blank") for a, b in zip(tokens, tokens[1:])):
            warnings.append("adjacent_unresolved_operands")
        if tokens[0]["kind"] == "operator" or tokens[-1]["kind"] == "operator":
            warnings.append("incomplete_expression")
    warnings = sorted(set(warnings))
    return {
        "roi_pt": list(roi), "candidate": [t["token"] for t in tokens] if not warnings else None,
        "raw_tokens": tokens, "warnings": warnings, "status": "pending",
        "approved": False, "published": False
    }


def _row_proposals(page, page_number, source_sha256, padding_pt=1.5, column_gap_factor=2.4):
    gs = glyphs(page); nonspace = [g for g in gs if not g["char"].isspace()]
    drawings = page.get_drawings(); fractions = fraction_candidates(page, gs, drawings)
    fraction_ids, atoms = set(), []
    for f in fractions:
        used = f["numerator"]["raw_glyphs"] + f["denominator"]["raw_glyphs"] + (f["bar_glyphs"] or [])
        ids = {tuple(g["location"]) for g in used}
        box = _union([f["numerator"]["bbox"], f["denominator"]["bbox"], f["bar_bbox_pt"]])
        draw_ids = [f["bar_draw_index"][0]] if f["bar_draw_index"] else []
        overlap = fraction_ids & ids
        if overlap:
            owners = [a for a in atoms if a["kind"] in ("fraction", "nested_fraction") and overlap.intersection({tuple(g["location"]) for g in a["glyphs"]})]
            if owners:
                owner = owners[0]
                owner["kind"] = "nested_fraction"
                if "fractions" not in owner: owner["fractions"] = [owner.pop("fraction")]
                owner["fractions"].append(f); owner["bbox"] = _union([owner["bbox"], box])
                existing = {tuple(g["location"]) for g in owner["glyphs"]}
                owner["glyphs"].extend(g for g in used if tuple(g["location"]) not in existing)
                owner["draw_ids"] = sorted(set(owner["draw_ids"] + draw_ids))
                fraction_ids.update(ids)
            continue
        fraction_ids.update(ids)
        atoms.append({"kind": "fraction", "bbox": box, "glyphs": used, "draw_ids": draw_ids, "fraction": f})
    # Explicit empty outline atoms.
    for di, drawing in enumerate(drawings):
        box = list(drawing["rect"]); w, h = box[2] - box[0], box[3] - box[1]
        kinds = [item[0] for item in drawing.get("items", [])]
        closed = bool(drawing.get("closePath")) or kinds == ["re"] or (kinds and kinds[0] == "c" and kinds[-1] in ("c", "l") and drawing["items"][0][1].distance_to(drawing["items"][-1][-1]) < .3)
        if drawing["type"] != "s" or drawing.get("fill") is not None or not closed or not (6 <= w <= 30 and 6 <= h <= 30 and .85 <= w / h <= 1.15):
            continue
        inside = [g for g in nonspace if box[0] <= _center(g["bbox"])[0] <= box[2] and box[1] <= _center(g["bbox"])[1] <= box[3]]
        if not inside and (kinds == ["re"] or (kinds.count("c") == 4 and kinds.count("l") in (0, 4))):
            atoms.append({"kind": "blank", "bbox": box, "glyphs": [], "draw_ids": [di]})
    for g in nonspace:
        if tuple(g["location"]) not in fraction_ids and (_digit(g) is not None or g["char"] in MATH_OPERATORS):
            atoms.append({"kind": "glyph", "bbox": g["bbox"], "glyphs": [g], "draw_ids": [], "glyph": g})
    if not atoms: return []
    sizes = [g["size"] for a in atoms for g in a["glyphs"] if g.get("size", 0) > 0]
    typical = statistics.median(sizes) if sizes else 10.0
    atoms.sort(key=lambda a: (_center(a["bbox"])[1], a["bbox"][0]))
    rows = []
    for atom in atoms:
        cy = _center(atom["bbox"])[1]
        if rows and abs(cy - rows[-1]["center_y"]) <= max(3, typical * .48):
            rows[-1]["atoms"].append(atom)
            rows[-1]["center_y"] = sum(_center(x["bbox"])[1] for x in rows[-1]["atoms"]) / len(rows[-1]["atoms"])
        else:
            rows.append({"center_y": cy, "atoms": [atom]})
    proposals = []
    for row_index, row in enumerate(rows):
        row_atoms = sorted(row["atoms"], key=lambda a: a["bbox"][0])
        if len(row_atoms) < 2 and not any(a["kind"] == "nested_fraction" for a in row_atoms):
            continue
        groups, current = [], []
        for atom in row_atoms:
            if current and atom["bbox"][0] - current[-1]["bbox"][2] > max(12, typical * column_gap_factor):
                groups.append(current); current = []
            current.append(atom)
        if current: groups.append(current)
        for column_index, group in enumerate(groups):
            if len(group) < 2 and not any(a["kind"] == "nested_fraction" for a in group):
                continue
            if not any(a["kind"] in ("fraction", "blank", "nested_fraction") for a in group) and not any(a.get("glyph", {}).get("char") in MATH_OPERATORS for a in group):
                continue
            box = _union([a["bbox"] for a in group])
            roi = [max(0, box[0] - padding_pt), max(0, box[1] - padding_pt),
                   min(page.rect.width, box[2] + padding_pt), min(page.rect.height, box[3] + padding_pt)]
            reasons = []
            if any(a["kind"] == "nested_fraction" for a in group):
                reasons.append("nested_or_overlapping_fraction")
            group_ids = {tuple(g["location"]) for a in group for g in a["glyphs"]}
            for g in nonspace:
                if tuple(g["location"]) in group_ids or _digit(g) is not None or g["char"] in MATH_OPERATORS:
                    continue
                if _intersects(roi, g["bbox"]):
                    reasons.append("text_collision"); break
            baselines = [g["origin"][1] for a in group if a["kind"] == "glyph" for g in a["glyphs"]]
            if baselines and max(baselines) - min(baselines) > max(2.5, typical * .30):
                reasons.append("multiple_text_baselines")
            if any(a["kind"] == "fraction" and a["fraction"]["warnings"] for a in group):
                reasons.append("fraction_warning")
            parsed = _extract_equation(page, roi, {"glyphs": gs, "drawings": drawings, "fractions": fractions})
            reasons.extend(parsed["warnings"])
            reasons = sorted(set(reasons))
            proposals.append({
                "source_sha256": source_sha256, "physical_page": page_number,
                "row_index": row_index, "column_index": column_index, "roi_pt": [round(x, 3) for x in roi],
                "atom_count": len(group),
                "fraction_count": sum(1 for a in group if a["kind"] == "fraction") + sum(len(a.get("fractions", [])) for a in group if a["kind"] == "nested_fraction"),
                "glyph_ids": [list(g["location"]) for a in group for g in a["glyphs"]],
                "draw_ids": [d for a in group for d in a["draw_ids"]],
                "candidate": parsed["candidate"] if not reasons else None,
                "parser_warnings": parsed["warnings"],
                "status": "candidate_pending_human_review" if not reasons else "hold",
                "hold_reasons": reasons, "approved": False, "published": False
            })
    glyph_owners, draw_owners = {}, {}
    for i, proposal in enumerate(proposals):
        for ref in {tuple(x) for x in proposal["glyph_ids"]}:
            glyph_owners.setdefault(ref, []).append(i)
        for ref in set(proposal["draw_ids"]):
            draw_owners.setdefault(ref, []).append(i)
    conflicts = set()
    for owners in list(glyph_owners.values()) + list(draw_owners.values()):
        if len(owners) > 1: conflicts.update(owners)
    for i in conflicts:
        proposals[i]["candidate"] = None
        proposals[i]["status"] = "hold"
        proposals[i]["hold_reasons"] = sorted(set(proposals[i]["hold_reasons"] + ["cross_roi_source_overlap"]))
    return proposals


def classify_native_page(page, physical_page, source_sha256):
    raw = page.get_text("rawdict")
    chars = [c for b in raw.get("blocks", []) for l in b.get("lines", [])
             for s in l.get("spans", []) for c in s.get("chars", []) if str(c.get("c", "")).strip()]
    replacements = [c for c in chars if c.get("c") == "\ufffd"]
    images = page.get_image_info(xrefs=True)
    if replacements:
        regions = [[max(0, c["bbox"][0] - 2), max(0, c["bbox"][1] - 2),
                    min(page.rect.width, c["bbox"][2] + 2), min(page.rect.height, c["bbox"][3] + 2)] for c in replacements]
        status, reason = "selective_ocr_candidate", "replacement_glyphs_only"
    elif chars:
        regions, status, reason = [], "native_first_candidate", "native_text_layer_present"
    elif images:
        regions = [list(map(float, im["bbox"])) for im in images if im.get("bbox")]
        status, reason = "selective_ocr_candidate", "image_only_page"
    else:
        regions, status, reason = [], "visual_review_required", "no_native_text_or_image"
    return {
        "source_sha256": source_sha256, "physical_page": physical_page,
        "native_char_count": len(chars), "replacement_char_count": len(replacements),
        "image_count": len(images), "selective_regions_pt": regions,
        "status": status, "reason": reason, "approved": False, "published": False
    }


def preflight_native_first(pdf_path, expected_sha256):
    actual = sha256_file(pdf_path)
    if actual.lower() != expected_sha256.lower():
        raise ValueError("source SHA-256 mismatch; no preflight performed")
    doc = fitz.open(pdf_path)
    try:
        pages = [classify_native_page(page, i, actual) for i, page in enumerate(doc, 1)]
        return {
            "schema": "danoob-native-first-preflight-v1", "source_sha256": actual,
            "physical_pages": len(doc), "pages": pages,
            "summary": {
                "native_first": sum(p["status"] == "native_first_candidate" for p in pages),
                "selective_ocr_candidate": sum(p["status"] == "selective_ocr_candidate" for p in pages),
                "visual_review_required": sum(p["status"] == "visual_review_required" for p in pages)
            },
            "status": "pending_review", "approved": False, "published": False,
            "ocr_executed": False, "database_write": False
        }
    finally:
        doc.close()


def propose_document_rois(pdf_path, expected_sha256):
    actual = sha256_file(pdf_path)
    if actual.lower() != expected_sha256.lower():
        raise ValueError("source SHA-256 mismatch; no ROI analysis performed")
    doc = fitz.open(pdf_path)
    try:
        proposals = []
        for i, page in enumerate(doc, 1):
            proposals.extend(_row_proposals(page, i, actual))
        return {
            "schema": "danoob-native-roi-proposals-v1", "source_sha256": actual,
            "physical_pages": len(doc), "status": "pending_review", "proposals": proposals,
            "approved": False, "published": False, "database_write": False, "ocr_executed": False
        }
    finally:
        doc.close()


def propose_rois(page, page_number, source_sha256):
    """Public page-level entry point; all results remain pending or hold."""
    return _row_proposals(page, page_number, source_sha256)
