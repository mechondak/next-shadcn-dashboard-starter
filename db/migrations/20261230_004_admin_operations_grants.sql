-- Least-privilege grants required by the authenticated admin operation queues and textbook upload.
-- Apply only to the isolated DanooB development branch.

GRANT SELECT (id, name) ON danoob.schools TO danoob_api;
GRANT SELECT (id, label) ON danoob.academic_years TO danoob_api;
GRANT SELECT (id, section_name) ON danoob.classrooms TO danoob_api;
GRANT SELECT (id, classroom_id) ON danoob.enrollment_codes TO danoob_api;

GRANT SELECT (
  id, enrollment_code_id, school_id, academic_year_id, applicant_user_id,
  display_name, grade_level, status, reviewed_by_user_id, reviewed_at,
  review_note, student_id, requested_at
) ON danoob.enrollment_requests TO danoob_api;
GRANT UPDATE (status, reviewed_by_user_id, reviewed_at, review_note, student_id)
  ON danoob.enrollment_requests TO danoob_api;

GRANT SELECT (id, school_id, display_name, official_grade) ON danoob.students TO danoob_api;
GRANT INSERT (school_id, display_name, official_grade, profile_status) ON danoob.students TO danoob_api;
GRANT INSERT (school_id, student_id, classroom_id, academic_year_id, status)
  ON danoob.classroom_enrollments TO danoob_api;

GRANT SELECT (id, student_id, severity, category, status, summary, created_at, resolution_note)
  ON danoob.safety_cases TO danoob_api;
GRANT UPDATE (status, assigned_to_user_id, resolution_note, resolved_at)
  ON danoob.safety_cases TO danoob_api;

GRANT INSERT (identity_provider, identity_subject, display_name, email, status),
  UPDATE (display_name, email, updated_at),
  SELECT (id, identity_provider, identity_subject, display_name, email)
  ON danoob.app_users TO danoob_api;

GRANT INSERT (actor_user_id, actor_type, action, entity_type, entity_id, details),
  SELECT (id)
  ON danoob.audit_events TO danoob_api;

INSERT INTO danoob.schema_migrations (version, description)
VALUES ('20261230_004', 'Grant least-privilege access for admin operations, safety review and curriculum upload')
ON CONFLICT (version) DO NOTHING;