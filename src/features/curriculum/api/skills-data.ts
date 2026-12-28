import 'server-only';

import { neon } from '@neondatabase/serverless';

export type SkillAdminRow = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  grade: number;
  difficulty: number;
  estimatedMinutes: number | null;
  status: 'draft' | 'active' | 'retired';
  updatedAt: string;
};

export async function getSkills(): Promise<SkillAdminRow[] | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;

  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT id, code, title, description, grade_level, difficulty,
        estimated_minutes, status, updated_at
      FROM danoob.skills
      ORDER BY grade_level, code
      LIMIT 300
    `;
    return rows.map((row) => ({
      id: String(row.id),
      code: String(row.code),
      title: String(row.title),
      description: row.description ? String(row.description) : null,
      grade: Number(row.grade_level),
      difficulty: Number(row.difficulty),
      estimatedMinutes: row.estimated_minutes === null ? null : Number(row.estimated_minutes),
      status: row.status as SkillAdminRow['status'],
      updatedAt: new Date(String(row.updated_at)).toISOString()
    }));
  } catch (error) {
    console.error('[danoob:skills] Failed to load skill bank', error);
    return null;
  }
}
