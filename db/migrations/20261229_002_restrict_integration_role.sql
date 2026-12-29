-- Restrict the integration role from direct access to admin/tenant-management tables.
-- n8n and other integrations must use authenticated DanooB API endpoints, not mutate these tables.

REVOKE ALL PRIVILEGES ON TABLE
  danoob.school_branches,
  danoob.academic_years,
  danoob.classrooms,
  danoob.classroom_staff,
  danoob.classroom_enrollments,
  danoob.enrollment_codes,
  danoob.enrollment_requests,
  danoob.platform_user_roles
FROM PUBLIC, danoob_api;

INSERT INTO danoob.schema_migrations (version, description)
VALUES ('20261229_002', 'Restrict direct integration-role access to organization and authorization tables')
ON CONFLICT (version) DO NOTHING;
