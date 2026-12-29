import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

const reviewSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  note: z.string().trim().max(1000).optional().default('')
});

export async function PATCH(request: Request, context: { params: Promise<{ requestId: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const user = session.user as typeof session.user & { role?: string };
  if (!user.id || user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر کل مجاز به بررسی درخواست است.' }, { status: 403 });
  const { requestId } = await context.params;
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات بررسی معتبر نیست.' }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const actor = await sql`
      INSERT INTO danoob.app_users (identity_provider, identity_subject, display_name, email, status)
      VALUES ('neon_auth', ${user.id}, ${user.name || user.email || 'مدیر دانوب'}, ${user.email ?? null}, 'active')
      ON CONFLICT (identity_provider, identity_subject)
      DO UPDATE SET display_name = EXCLUDED.display_name, email = EXCLUDED.email, updated_at = now()
      RETURNING id
    `;
    if (!actor[0]) return NextResponse.json({ error: 'هویت مدیر در پایگاه داده ثبت نشد.' }, { status: 500 });
    let updated;
    if (parsed.data.decision === 'reject') {
      updated = await sql`
        WITH changed AS (
          UPDATE danoob.enrollment_requests
          SET status = 'rejected', reviewed_by_user_id = ${actor[0].id},
              reviewed_at = now(), review_note = NULLIF(${parsed.data.note}, '')
          WHERE id = ${requestId} AND status = 'pending'
          RETURNING id, school_id, display_name
        ), audit AS (
          INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
          SELECT ${actor[0].id}, 'user', 'enrollment.rejected', 'enrollment_request', id,
            jsonb_build_object('school_id', school_id, 'display_name', display_name, 'note', ${parsed.data.note})
          FROM changed RETURNING id
        )
        SELECT id FROM changed
      `;
    } else {
      updated = await sql`
        WITH target AS (
          SELECT r.*, ec.classroom_id
          FROM danoob.enrollment_requests r
          JOIN danoob.enrollment_codes ec ON ec.id = r.enrollment_code_id
          WHERE r.id = ${requestId} AND r.status = 'pending'
          FOR UPDATE OF r
        ), student AS (
          INSERT INTO danoob.students (school_id, user_id, display_name, official_grade, profile_status)
          SELECT school_id, applicant_user_id, display_name, grade_level, 'active' FROM target
          ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
          WHERE danoob.students.school_id = EXCLUDED.school_id
          RETURNING id, school_id
        ), classroom_link AS (
          INSERT INTO danoob.classroom_enrollments (school_id, student_id, classroom_id, academic_year_id, status)
          SELECT t.school_id, st.id, t.classroom_id, t.academic_year_id, 'active'
          FROM target t JOIN student st ON st.school_id = t.school_id
          WHERE t.classroom_id IS NOT NULL
          ON CONFLICT (student_id, academic_year_id) WHERE status = 'active' DO NOTHING
          RETURNING id
        ), changed AS (
          UPDATE danoob.enrollment_requests r
          SET status = 'approved', reviewed_by_user_id = ${actor[0].id},
              reviewed_at = now(), review_note = NULLIF(${parsed.data.note}, ''),
              student_id = st.id
          FROM target t JOIN student st ON st.school_id = t.school_id
          WHERE r.id = t.id
          RETURNING r.id, r.school_id, r.display_name, r.student_id
        ), audit AS (
          INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
          SELECT ${actor[0].id}, 'user', 'enrollment.approved', 'enrollment_request', id,
            jsonb_build_object('school_id', school_id, 'student_id', student_id, 'display_name', display_name, 'note', ${parsed.data.note})
          FROM changed RETURNING id
        )
        SELECT id, student_id FROM changed
      `;
    }
    if (!updated[0]) return NextResponse.json({ error: 'درخواست پیدا نشد، قبلاً بررسی شده یا حساب دانش‌آموز با مدرسه دیگری مرتبط است.' }, { status: 409 });
    return NextResponse.json({ success: true, requestId, decision: parsed.data.decision });
  } catch (error) {
    console.error('[danoob:enrollment-requests] Review failed', error);
    return NextResponse.json({ error: 'ثبت تصمیم انجام نشد؛ درخواست بدون تغییر باقی مانده است.' }, { status: 500 });
  }
}
