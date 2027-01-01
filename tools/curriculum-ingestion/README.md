# DanooB curriculum ingestion core — DEV

- Pipeline version: 0.1.1 checkpoint isolation.
- Source, config, model/runner identities and exact selection are fingerprinted.
- Cross-book, changed-run, corrupt/legacy, duplicate, foreign or approved checkpoints fail closed and remain untouched.
- Crop directories are source/run-specific; source DPI and target DPI are explicit.
- A single-writer lock prevents overlapping checkpoint writes.
- All results remain pending; this package has no DB adapter and no approval/publish action.
- The checkpoint API requires explicit pinned `engine_versions` for PG and Ketab.
- Run: `python -m unittest discover -s tests -v`.
