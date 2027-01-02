# DanooB curriculum ingestion core — DEV

## Native-first math extraction

- Preserve original PDF glyph IDs, source coordinates, vector IDs and page identity.
- Native text and geometry are inspected first; no OCR model is invoked by this module.
- Pages with usable native text remain native-first candidates.
- OCR is only marked as a selective candidate for replacement glyphs or image-only pages; this code does not execute OCR.
- ROI proposals are one horizontal row at a time. Large horizontal gaps split columns rather than joining them.
- Text collisions, cropped glyphs/vectors, incomplete expressions, overlapping source references and nested/multi-level fractions fail closed as `hold`.
- Empty outlined boxes are represented only as observed blanks; no digit, answer or solution is inferred.
- Every output is pending; there is no database adapter, approval action or publication path.

## Tests

Run from the repository root:

```bash
PYTHONPATH=tools/curriculum-ingestion python -m unittest discover -s tools/curriculum-ingestion/tests -v
```

The CI suite uses synthetic PDFs. Owner-supplied textbooks and extracted page content are not included in this repository.
