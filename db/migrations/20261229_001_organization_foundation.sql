-- DanooB organization foundation v1
-- Additive migration: preserves existing schools, users, students and learning data.
-- Apply to a non-production Neon branch first. Never run against production as part of this change.

CREATE TABLE IF NOT EXISTS danoob.school_branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES danoob.schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT school_branches_school_code_key UNIQUE (school_id, code),
  CONSTRAINT school_branches_school_id_id_key UNIQUE (school_id, id),
  CONSTRAINT school_branches_name_check CHECK (length(trim(name)) > 0),
  CONSTRAINT school_branches_code_check CHECK (code ~ '^[A-Z0-9_-]{2,24}$')
);

CREATE TABLE IF NOT EXISTS danoob.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES danoob.schools(id) ON DELETE CASCADE,
  branch_id uuid,
  label text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academic_years_dates_check CHECK (ends_on > starts_on),
  CONSTRAINT academic_years_school_label_key UNIQUE (school_id, label),
  CONSTRAINT academic_years_school_id_id_key UNIQUE (school_id, id),
  CONSTRAINT academic_years_school_branch_year_key UNIQUE (school_id, branch_id, id),
  CONSTRAINT academic_years_branch_school_fkey
    FOREIGN KEY (school_id, branch_id)
    REFERENCES danoob.school_branches(school_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS academic_years_one_active_per_school_branch
  ON danoob.academic_years (school_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS danoob.classrooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES danoob.schools(id) ON DELETE CASCADE,
  branch_id uuid,
  academic_year_id uuid NOT NULL,
  grade_level smallint NOT NULL CHECK (grade_level BETWEEN 1 AND 12),
  section_name text NOT NULL,
  homeroom_teacher_user_id uuid REFERENCES danoob.app_users(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT classrooms_school_id_id_key UNIQUE (school_id, id),
  CONSTRAINT classrooms_school_class_year_key UNIQUE (school_id, id, academic_year_id),
  CONSTRAINT classrooms_id_year_key UNIQUE (id, academic_year_id),
  CONSTRAINT classrooms_id_school_year_grade_key UNIQUE (id, school_id, academic_year_id, grade_level),
  CONSTRAINT classrooms_school_year_scope_fkey
    FOREIGN KEY (school_id, academic_year_id)
    REFERENCES danoob.academic_years(school_id, id),
  CONSTRAINT classrooms_branch_year_scope_fkey
    FOREIGN KEY (school_id, branch_id, academic_year_id)
    REFERENCES danoob.academic_years(school_id, branch_id, id),
  CONSTRAINT classrooms_branch_scope_fkey
    FOREIGN KEY (school_id, branch_id)
    REFERENCES danoob.school_branches(school_id, id),
  CONSTRAINT classrooms_section_check CHECK (length(trim(section_name)) > 0),
  CONSTRAINT classrooms_scope_section_key
    UNIQUE (school_id, academic_year_id, grade_level, section_name)
);

CREATE INDEX IF NOT EXISTS classrooms_scope_idx
  ON danoob.classrooms (school_id, branch_id, academic_year_id, grade_level, status);

CREATE TABLE IF NOT EXISTS danoob.classroom_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id uuid NOT NULL,
  school_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('teacher', 'supporter')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT classroom_staff_dates_check CHECK (ends_at IS NULL OR ends_at > starts_at),
  CONSTRAINT classroom_staff_classroom_school_fkey FOREIGN KEY (school_id, classroom_id) REFERENCES danoob.classrooms(school_id, id) ON DELETE CASCADE,
  CONSTRAINT classroom_staff_school_membership_fkey FOREIGN KEY (school_id, user_id, role) REFERENCES danoob.school_memberships(school_id, user_id, role),
  CONSTRAINT classroom_staff_assignment_key UNIQUE (classroom_id, user_id, role, starts_at)
);

CREATE INDEX IF NOT EXISTS classroom_staff_user_idx
  ON danoob.classroom_staff (user_id, classroom_id);

ALTER TABLE danoob.students
  ADD CONSTRAINT students_school_id_id_key UNIQUE (school_id, id);

CREATE TABLE IF NOT EXISTS danoob.classroom_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL,
  student_id uuid NOT NULL,
  classroom_id uuid NOT NULL,
  academic_year_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'transferred', 'completed', 'withdrawn')),
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT classroom_enrollments_dates_check CHECK (ended_at IS NULL OR ended_at >= enrolled_at),
  CONSTRAINT classroom_enrollments_student_school_fkey FOREIGN KEY (school_id, student_id) REFERENCES danoob.students(school_id, id) ON DELETE CASCADE,
  CONSTRAINT classroom_enrollments_class_year_fkey FOREIGN KEY (school_id, classroom_id, academic_year_id) REFERENCES danoob.classrooms(school_id, id, academic_year_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS classroom_enrollments_one_active_per_year
  ON danoob.classroom_enrollments (student_id, academic_year_id) WHERE status = 'active';

CREATE INDEX IF NOT EXISTS classroom_enrollments_class_status_idx
  ON danoob.classroom_enrollments (classroom_id, status);

CREATE TABLE IF NOT EXISTS danoob.enrollment_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES danoob.schools(id) ON DELETE CASCADE,
  branch_id uuid,
  academic_year_id uuid NOT NULL,
  classroom_id uuid,
  grade_level smallint NOT NULL CHECK (grade_level BETWEEN 1 AND 12),
  code_hash char(64) NOT NULL UNIQUE CHECK (code_hash ~ '^[a-f0-9]{64}$'),
  code_hint char(4) NOT NULL,
  created_by_user_id uuid NOT NULL REFERENCES danoob.app_users(id),
  expires_at timestamptz NOT NULL,
  max_uses integer NOT NULL DEFAULT 1 CHECK (max_uses BETWEEN 1 AND 500),
  use_count integer NOT NULL DEFAULT 0 CHECK (use_count BETWEEN 0 AND max_uses),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT enrollment_codes_school_year_scope_fkey
    FOREIGN KEY (school_id, academic_year_id)
    REFERENCES danoob.academic_years(school_id, id),
  CONSTRAINT enrollment_codes_classroom_scope_fkey
    FOREIGN KEY (classroom_id, school_id, academic_year_id, grade_level)
    REFERENCES danoob.classrooms(id, school_id, academic_year_id, grade_level),
  CONSTRAINT enrollment_codes_id_scope_key UNIQUE (id, school_id, academic_year_id, grade_level),
  CONSTRAINT enrollment_codes_branch_scope_fkey
    FOREIGN KEY (school_id, branch_id)
    REFERENCES danoob.school_branches(school_id, id)
);

CREATE INDEX IF NOT EXISTS enrollment_codes_school_active_idx
  ON danoob.enrollment_codes (school_id, academic_year_id, expires_at)
  WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS danoob.enrollment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_code_id uuid NOT NULL,
  school_id uuid NOT NULL REFERENCES danoob.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES danoob.academic_years(id),
  applicant_user_id uuid NOT NULL REFERENCES danoob.app_users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  grade_level smallint NOT NULL CHECK (grade_level BETWEEN 1 AND 12),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by_user_id uuid REFERENCES danoob.app_users(id),
  reviewed_at timestamptz,
  review_note text,
  student_id uuid REFERENCES danoob.students(id),
  requested_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT enrollment_requests_name_check CHECK (length(trim(display_name)) > 0),
  CONSTRAINT enrollment_requests_review_check
    CHECK ((status IN ('pending', 'cancelled') AND reviewed_at IS NULL AND reviewed_by_user_id IS NULL) OR (status IN ('approved', 'rejected') AND reviewed_at IS NOT NULL AND reviewed_by_user_id IS NOT NULL)),
  CONSTRAINT enrollment_requests_code_scope_fkey
    FOREIGN KEY (enrollment_code_id, school_id, academic_year_id, grade_level)
    REFERENCES danoob.enrollment_codes(id, school_id, academic_year_id, grade_level),
  CONSTRAINT enrollment_requests_approval_student_check
    CHECK ((status = 'approved' AND student_id IS NOT NULL) OR (status <> 'approved' AND student_id IS NULL)),
  CONSTRAINT enrollment_requests_school_year_applicant_key
    UNIQUE (school_id, academic_year_id, applicant_user_id)
);

CREATE INDEX IF NOT EXISTS enrollment_requests_review_queue_idx
  ON danoob.enrollment_requests (school_id, status, requested_at DESC);

CREATE TABLE IF NOT EXISTS danoob.platform_user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES danoob.app_users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('platform_admin')),
  assigned_by_user_id uuid REFERENCES danoob.app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_user_roles_user_role_key UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS platform_user_roles_user_idx
  ON danoob.platform_user_roles (user_id, role);

INSERT INTO danoob.schema_migrations (version, description)
VALUES ('20261229_001', 'Multi-school organization, classroom and approval-based enrollment foundation')
ON CONFLICT (version) DO NOTHING;
