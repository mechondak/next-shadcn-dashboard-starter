import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT r.id, r.display_name, r.grade_level, r.status, r.requested_at, r.review_note,
        s.name AS school_name, y.label AS academic_year, c.section_name AS classroom_name,
        u.display_name AS applicant_name
      FROM danoob.enrollment_requests r
      JOIN danoob.schools s ON s.id = r.school_id
      JOIN danoob.academic_years y ON y.id = r.academic_year_id
      JOIN danoob.app_users u ON u.id = r.applicant_user_id
      LEFT JOIN danoob.enrollment_codes ec ON ec.id = r.enrollment_code_id
      LEFT JOIN danoob.classrooms c ON c.id = ec.classroom_id
      ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.requested_at DESC
      LIMIT 250
    `;
    return NextResponse.json({ requests: rows.map((row) => ({
      id: String(row.id), displayName: String(row.display_name), grade: Number(row.grade_level),
      status: String(row.status), requestedAt: new Date(String(row.requested_at)).toISOString(),
      reviewNote: row.review_note ? String(row.review_note) : null,
      schoolName: String(row.school_name), academicYear: String(row.academic_year),
      classroomName: row.classroom_name ? String(row.classroom_name) : null,
      applicantName: String(row.applicant_name)
    })) });
  } catch (error) {
    console.error('[danoob:enrollment-requests] Failed to load requests', error);
    return NextResponse.json({ error: 'دریافت درخواست‌ها انجام نشد.' }, { status: 500 });
  }
}
