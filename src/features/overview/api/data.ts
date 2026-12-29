import 'server-only';

import { neon } from '@neondatabase/serverless';

export type OverviewMetrics = {
  totalSchools: number;
  totalBranches: number;
  totalClassrooms: number;
  totalTeachers: number;
  totalStudents: number;
  totalBooks: number;
  totalSkills: number;
  activeSkills: number;
  draftSkills: number;
  retiredSkills: number;
  evidenceCount: number;
  masteryCount: number;
  pendingReviewBooks: number;
  skillsByStatus: Array<{ status: string; count: number }>;
  studentsByGrade: Array<{ grade: number; count: number }>;
  masteryByStatus: Array<{ status: string; count: number }>;
  evidenceTrend: Array<{ month: string; count: number }>;
};

export async function getOverviewMetrics(): Promise<OverviewMetrics | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;

  try {
    const sql = neon(connectionString);
    const [row] = await sql`
      SELECT
        (SELECT count(*)::int FROM danoob.schools WHERE status = 'active') AS total_schools,
        (SELECT count(*)::int FROM danoob.school_branches WHERE status = 'active') AS total_branches,
        (SELECT count(*)::int FROM danoob.classrooms WHERE status = 'active') AS total_classrooms,
        (SELECT count(DISTINCT user_id)::int FROM danoob.school_memberships WHERE role = 'teacher' AND status = 'active') AS total_teachers,
        (SELECT count(*)::int FROM danoob.students WHERE profile_status = 'active') AS total_students,
        (SELECT count(*)::int FROM danoob.curriculum_books) AS total_books,
        (SELECT count(*)::int FROM danoob.skills) AS total_skills,
        (SELECT count(*)::int FROM danoob.skills WHERE status = 'active') AS active_skills,
        (SELECT count(*)::int FROM danoob.skills WHERE status = 'draft') AS draft_skills,
        (SELECT count(*)::int FROM danoob.skills WHERE status = 'retired') AS retired_skills,
        (SELECT count(*)::int FROM danoob.learning_evidence) AS evidence_count,
        (SELECT count(*)::int FROM danoob.student_skill_mastery) AS mastery_count,
        (SELECT count(*)::int FROM danoob.curriculum_books WHERE verification_status = 'pending') AS pending_review_books,
        COALESCE((
          SELECT json_agg(json_build_object('status', status, 'count', total) ORDER BY status)
          FROM (SELECT status, count(*)::int AS total FROM danoob.skills GROUP BY status) AS grouped_skills
        ), '[]'::json) AS skills_by_status,
        COALESCE((
          SELECT json_agg(json_build_object('grade', official_grade, 'count', total) ORDER BY official_grade)
          FROM (SELECT official_grade, count(*)::int AS total FROM danoob.students WHERE profile_status = 'active' GROUP BY official_grade) AS grouped_students
        ), '[]'::json) AS students_by_grade,
        COALESCE((
          SELECT json_agg(json_build_object('status', status, 'count', total) ORDER BY status)
          FROM (SELECT status, count(*)::int AS total FROM danoob.student_skill_mastery GROUP BY status) AS grouped_mastery
        ), '[]'::json) AS mastery_by_status,
        COALESCE((
          SELECT json_agg(json_build_object('month', to_char(month_start, 'YYYY-MM'), 'count', total) ORDER BY month_start)
          FROM (
            SELECT month_start,
              (SELECT count(*)::int FROM danoob.learning_evidence e
               WHERE e.observed_at >= month_start
                 AND e.observed_at < month_start + interval '1 month') AS total
            FROM generate_series(
              date_trunc('month', now()) - interval '5 months',
              date_trunc('month', now()),
              interval '1 month'
            ) AS month_start
          ) AS monthly_evidence
        ), '[]'::json) AS evidence_trend
    `;

    if (!row) return null;
    return {
      totalSchools: Number(row.total_schools ?? 0),
      totalBranches: Number(row.total_branches ?? 0),
      totalClassrooms: Number(row.total_classrooms ?? 0),
      totalTeachers: Number(row.total_teachers ?? 0),
      totalStudents: Number(row.total_students ?? 0),
      totalBooks: Number(row.total_books ?? 0),
      totalSkills: Number(row.total_skills ?? 0),
      activeSkills: Number(row.active_skills ?? 0),
      draftSkills: Number(row.draft_skills ?? 0),
      retiredSkills: Number(row.retired_skills ?? 0),
      evidenceCount: Number(row.evidence_count ?? 0),
      masteryCount: Number(row.mastery_count ?? 0),
      pendingReviewBooks: Number(row.pending_review_books ?? 0),
      skillsByStatus: (row.skills_by_status ?? []) as OverviewMetrics['skillsByStatus'],
      studentsByGrade: (row.students_by_grade ?? []) as OverviewMetrics['studentsByGrade'],
      masteryByStatus: (row.mastery_by_status ?? []) as OverviewMetrics['masteryByStatus'],
      evidenceTrend: (row.evidence_trend ?? []) as OverviewMetrics['evidenceTrend']
    };
  } catch (error) {
    console.error('[danoob:overview] Failed to load development metrics', error);
    return null;
  }
}
