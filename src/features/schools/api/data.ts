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


export type SchoolDetail = {
  id: string;
  name: string;
  timezone: string;
  status: 'active' | 'inactive';
  branches: Array<{ id: string; name: string; code: string; status: string }>;
  academicYears: Array<{ id: string; label: string; branchId: string | null; branchName: string | null; startsOn: string; endsOn: string; status: string }>;
  classrooms: Array<{ id: string; grade: number; section: string; branchName: string | null; yearLabel: string; status: string; studentCount: number }>;
  teachers: Array<{ id: string; displayName: string; email: string | null }>;
};

export async function getSchoolDetail(schoolId: string): Promise<SchoolDetail | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;
  try {
    const sql = neon(connectionString);
    const [schoolRows, branches, years, classrooms, teachers] = await Promise.all([
      sql`SELECT id, name, timezone, status FROM danoob.schools WHERE id = ${schoolId} LIMIT 1`,
      sql`SELECT id, name, code, status FROM danoob.school_branches WHERE school_id = ${schoolId} ORDER BY name`,
      sql`SELECT y.id, y.label, y.branch_id, b.name AS branch_name, y.starts_on, y.ends_on, y.status
          FROM danoob.academic_years y LEFT JOIN danoob.school_branches b ON b.id = y.branch_id
          WHERE y.school_id = ${schoolId} ORDER BY y.starts_on DESC`,
      sql`SELECT c.id, c.grade_level, c.section_name, c.status, y.label AS year_label, b.name AS branch_name,
          (SELECT count(*)::int FROM danoob.classroom_enrollments ce WHERE ce.classroom_id = c.id AND ce.status = 'active') AS student_count
          FROM danoob.classrooms c
          JOIN danoob.academic_years y ON y.id = c.academic_year_id
          LEFT JOIN danoob.school_branches b ON b.id = c.branch_id
          WHERE c.school_id = ${schoolId}
          ORDER BY y.starts_on DESC, c.grade_level, c.section_name`,
      sql`SELECT u.id, u.display_name, u.email FROM danoob.school_memberships sm
          JOIN danoob.app_users u ON u.id = sm.user_id
          WHERE sm.school_id = ${schoolId} AND sm.role = 'teacher' AND sm.status = 'active'
          ORDER BY u.display_name LIMIT 500`
    ]);
    const school = schoolRows[0];
    if (!school) return null;
    return {
      id: String(school.id), name: String(school.name), timezone: String(school.timezone), status: school.status as SchoolDetail['status'],
      branches: branches.map((row) => ({ id: String(row.id), name: String(row.name), code: String(row.code), status: String(row.status) })),
      academicYears: years.map((row) => ({ id: String(row.id), label: String(row.label), branchId: row.branch_id ? String(row.branch_id) : null, branchName: row.branch_name ? String(row.branch_name) : null, startsOn: String(row.starts_on), endsOn: String(row.ends_on), status: String(row.status) })),
      classrooms: classrooms.map((row) => ({ id: String(row.id), grade: Number(row.grade_level), section: String(row.section_name), branchName: row.branch_name ? String(row.branch_name) : null, yearLabel: String(row.year_label), status: String(row.status), studentCount: Number(row.student_count ?? 0) })),
      teachers: teachers.map((row) => ({ id: String(row.id), displayName: String(row.display_name), email: row.email ? String(row.email) : null }))
    };
  } catch (error) {
    console.error('[danoob:schools] Failed to load school detail', error);
    return null;
  }
}
