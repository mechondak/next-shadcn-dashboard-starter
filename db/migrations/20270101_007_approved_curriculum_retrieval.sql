-- Approved curriculum retrieval surface for the independent DanooB planner.
-- Apply on the development branch first. This does not activate draft skills,
-- publish books, or authorize above-grade teaching.
CREATE OR REPLACE VIEW danoob.curriculum_learning_content_view
WITH (security_invoker = true) AS
SELECT
  s.id AS skill_id, s.code AS skill_code, s.title AS skill_title,
  s.grade_level AS skill_grade, s.curriculum_code, s.subject_id,
  b.id AS book_id, b.title AS book_title, b.book_code,
  b.academic_year, b.grade_level AS book_grade, b.academic_track,
  b.verification_status, c.id AS chunk_id, c.page_start, c.page_end,
  c.chapter_title, c.lesson_title, c.section_title,
  c.content_type, c.content_text, c.structured_content,
  COALESCE(c.estimated_tokens, CEIL(char_length(c.content_text) / 2.0)::integer) AS estimated_tokens,
  m.relation_type, c.published_at
FROM danoob.curriculum_chunk_skill_map m
JOIN danoob.skills s ON s.id = m.skill_id
JOIN danoob.curriculum_content_chunks c ON c.id = m.chunk_id
JOIN danoob.curriculum_books b ON b.id = c.book_id
WHERE s.status = 'active'
  AND b.country_code = 'IR'
  AND b.subject_id = s.subject_id
  AND b.processing_status = 'published'
  AND b.verification_status IN ('verified_official', 'verified_secondary')
  AND b.approved_at IS NOT NULL AND b.published_at IS NOT NULL
  AND c.review_status IN ('accepted', 'corrected')
  AND c.published_at IS NOT NULL
  AND m.review_status IN ('accepted', 'corrected')
  AND m.approved_at IS NOT NULL
  AND c.page_start > 0 AND c.page_end >= c.page_start
  AND c.page_end <= b.page_count
  AND (SELECT count(*) FROM danoob.curriculum_book_pages p
       WHERE p.book_id = b.id AND p.page_number BETWEEN c.page_start AND c.page_end
         AND p.review_status IN ('accepted','corrected')) = c.page_end - c.page_start + 1;

-- The API role already has access to the underlying curriculum records. The
-- view is invoker-security and adds no access to student or identity data.
REVOKE ALL ON danoob.curriculum_learning_content_view FROM PUBLIC;
GRANT SELECT ON danoob.curriculum_learning_content_view TO danoob_api;
COMMENT ON VIEW danoob.curriculum_learning_content_view IS
  'Verified, published, human-reviewed Iranian learning content mapped to approved skills. Planner must additionally enforce student grade, curriculum/year, authorization and token budget; this is not an authorization gate for underlying tables.';

INSERT INTO danoob.schema_migrations (version, description)
VALUES ('20270101_007', 'Approved skill-linked curriculum retrieval surface')
ON CONFLICT (version) DO NOTHING;
