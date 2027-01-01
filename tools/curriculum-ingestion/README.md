# Generic curriculum ingestion and review core (DEV)
Language-neutral, grade/book-independent quality triage and human-review preparation.

- Detects damaged extraction independent of text length (U+FFFD, private-use glyphs, controls, mojibake, optional script profile).
- Selects suspicious/empty/low-confidence lines for PG + Ketab; clean long text is not re-OCRed solely because it is long.
- Preserves original text and both OCR readings.
- Scores per-line confidence, disagreement, empty output, and source damage.
- Renders only selected crops at configurable high DPI.
- Uses atomic per-line checkpoints and idempotency keys.
- Provides geometry-only poetry order suggestions and weighted TOC structure candidates.
- Never approves or publishes automatically; no database adapter is included.
Run unit tests from tools/curriculum-ingestion with: python -m unittest discover -s tests -v
