import 'server-only';

import { neon } from '@neondatabase/serverless';

export type StudentAdminRow = {
  id: string;
  displayName: string;
  grade: number;
  status: 'active' | 'inactive' | 'archived';
  evidenceCount: number;
  masteryCount: number;
  createdAt: string;
};

export async function getStudents(): Promise<StudentAdminRow[] | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;

  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT
        s.id,
        s.display_name,
        s.official_grade,
        s.profile_status,
        s.created_at,
        count(DISTINCT e.id)::int AS evidence_count,
        count(DISTINCT m.skill_id)::int AS mastery_count
      FROM danoob.students AS s
      LEFT JOIN danoob.learning_evidence AS e ON e.student_id = s.id
      LEFT JOIN danoob.student_skill_mastery AS m ON m.student_id = s.id
      GROUP BY s.id, s.display_name, s.official_grade, s.profile_status, s.created_at
      ORDER BY s.created_at DESC
      LIMIT 100
    `;

    return rows.map((row) => ({
      id: String(row.id),
      displayName: String(row.display_name),
      grade: Number(row.official_grade),
      status: row.profile_status as StudentAdminRow['status'],
      evidenceCount: Number(row.evidence_count ?? 0),
      masteryCount: Number(row.mastery_count ?? 0),
      createdAt: new Date(String(row.created_at)).toISOString()
    }));
  } catch (error) {
    console.error('[danoob:students] Failed to load student list', error);
    return null;
  }
}
