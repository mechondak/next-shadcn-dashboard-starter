-- DanooB's supported school-grade range is 2–12.
-- No grade-1 records exist in DEV at the time this migration was authored.

ALTER TABLE danoob.students DROP CONSTRAINT IF EXISTS students_official_grade_check;
ALTER TABLE danoob.students ADD CONSTRAINT students_official_grade_check CHECK (official_grade BETWEEN 2 AND 12);

ALTER TABLE danoob.skills DROP CONSTRAINT IF EXISTS skills_grade_level_check;
ALTER TABLE danoob.skills ADD CONSTRAINT skills_grade_level_check CHECK (grade_level BETWEEN 2 AND 12);

ALTER TABLE danoob.classrooms DROP CONSTRAINT IF EXISTS classrooms_grade_level_check;
ALTER TABLE danoob.classrooms ADD CONSTRAINT classrooms_grade_level_check CHECK (grade_level BETWEEN 2 AND 12);

ALTER TABLE danoob.enrollment_codes DROP CONSTRAINT IF EXISTS enrollment_codes_grade_level_check;
ALTER TABLE danoob.enrollment_codes ADD CONSTRAINT enrollment_codes_grade_level_check CHECK (grade_level BETWEEN 2 AND 12);

ALTER TABLE danoob.enrollment_requests DROP CONSTRAINT IF EXISTS enrollment_requests_grade_level_check;
ALTER TABLE danoob.enrollment_requests ADD CONSTRAINT enrollment_requests_grade_level_check CHECK (grade_level BETWEEN 2 AND 12);

INSERT INTO danoob.schema_migrations (version, description)
VALUES ('20261229_003', 'Align all student and curriculum grade constraints to grades 2 through 12')
ON CONFLICT (version) DO NOTHING;
