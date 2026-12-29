-- Curriculum ingestion worker permissions, restricted to the API role on DEV.
GRANT SELECT (id, storage_bucket, storage_object_key, file_size_bytes, sha256, title, grade_level, academic_year)
  ON danoob.curriculum_books TO danoob_api;
GRANT UPDATE (processing_status, page_count, updated_at)
  ON danoob.curriculum_books TO danoob_api;
GRANT SELECT (id, book_id, status, stage, attempt_count, max_attempts, worker_id, idempotency_key)
  ON danoob.curriculum_processing_jobs TO danoob_api;
GRANT INSERT (book_id, job_type, status, stage, idempotency_key)
  ON danoob.curriculum_processing_jobs TO danoob_api;
GRANT UPDATE (status, stage, attempt_count, worker_id, started_at, heartbeat_at, completed_at, error_code, error_message, metrics, updated_at)
  ON danoob.curriculum_processing_jobs TO danoob_api;
GRANT INSERT (book_id, page_number, extraction_method, raw_text, normalized_text, page_structure, confidence, review_status, warnings)
  ON danoob.curriculum_book_pages TO danoob_api;
GRANT INSERT (book_id, page_start, page_end, chapter_title, lesson_title, section_title, content_type, content_text, structured_content, estimated_tokens, content_hash, review_status, metadata)
  ON danoob.curriculum_content_chunks TO danoob_api;
INSERT INTO danoob.schema_migrations (version, description)
VALUES ('20261230_005', 'Grant least-privilege permissions for curriculum PDF ingestion worker')
ON CONFLICT (version) DO NOTHING;