import 'server-only';

import { neon } from '@neondatabase/serverless';

export type SchoolAdminRow = {
  id: string;
  name: string;
  timezone: string;
  status: 'active' | 'inactive';
  branchCount: number;
  activeYearCount: number;
  classroomCount: number;
  studentCount: number;
  createdAt: string;
};

export async function getSchools(): Promise<SchoolAdminRow[] | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;
  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT s.id, s.name, s.timezone, s.status, s.created_at,
        (SELECT count(*)::int FROM danoob.school_branches b WHERE b.school_id = s.id AND b.status = 'active') AS branch_count,
        (SELECT count(*)::int FROM danoob.academic_years y WHERE y.school_id = s.id AND y.status = 'active') AS active_year_count,
        (SELECT count(*)::int FROM danoob.classrooms c WHERE c.school_id = s.id AND c.status = 'active') AS classroom_count,
        (SELECT count(*)::int FROM danoob.students st WHERE st.school_id = s.id AND st.profile_status = 'active') AS student_count
      FROM danoob.schools s
      ORDER BY s.created_at DESC
      LIMIT 200
    `;
    return rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      timezone: String(row.timezone),
      status: row.status as SchoolAdminRow['status'],
      branchCount: Number(row.branch_count ?? 0),
      activeYearCount: Number(row.active_year_count ?? 0),
      classroomCount: Number(row.classroom_count ?? 0),
      studentCount: Number(row.student_count ?? 0),
      createdAt: new Date(String(row.created_at)).toISOString()
    }));
  } catch (error) {
    console.error('[danoob:schools] Failed to load schools', error);
    return null;
  }
}
