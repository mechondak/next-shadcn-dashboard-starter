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
      SELECT c.id, c.severity, c.category, c.status, c.summary, c.created_at,
        c.resolution_note, s.display_name AS student_name, s.official_grade
      FROM danoob.safety_cases c
      JOIN danoob.students s ON s.id = c.student_id
      ORDER BY CASE c.severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
        c.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ cases: rows.map((row) => ({
      id: String(row.id), severity: String(row.severity), category: String(row.category),
      status: String(row.status), summary: String(row.summary),
      createdAt: new Date(String(row.created_at)).toISOString(),
      resolutionNote: row.resolution_note ? String(row.resolution_note) : null,
      studentName: String(row.student_name), grade: Number(row.official_grade)
    })) });
  } catch (error) {
    console.error('[danoob:safety-cases] Failed to load cases', error);
    return NextResponse.json({ error: 'دریافت موارد نظارتی انجام نشد.' }, { status: 500 });
  }
}
