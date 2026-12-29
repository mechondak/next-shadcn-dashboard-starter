import { NextResponse } from 'next/server';
import { z } from 'zod';
import { neon } from '@neondatabase/serverless';
import { getAdminSession } from '@/lib/auth/server';

const schema = z.object({
  academicYearId: z.string().uuid(),
  gradeLevel: z.coerce.number().int().min(1).max(12),
  sectionName: z.string().trim().min(1).max(40),
  homeroomTeacherUserId: z.string().uuid().nullable()
});

export async function POST(request: Request, context: { params: Promise<{ schoolId: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const { schoolId } = await context.params;
  if (!z.string().uuid().safeParse(schoolId).success) return NextResponse.json({ error: 'شناسه مدرسه معتبر نیست.' }, { status: 400 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات کلاس معتبر نیست.' }, { status: 400 });
  const user = session.user as typeof session.user & { role?: string };
  if (user.role !== 'admin' || !user.id) return NextResponse.json({ error: 'فقط مدیر کل مجاز به این عملیات است.' }, { status: 403 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const [row] = await sql`
      WITH actor AS (
        INSERT INTO danoob.app_users (identity_provider, identity_subject, display_name, email, status)
        VALUES ('neon_auth', ${user.id}, ${user.name || user.email || 'مدیر دانوب'}, ${user.email ?? null}, 'active')
        ON CONFLICT (identity_provider, identity_subject) DO UPDATE SET display_name = EXCLUDED.display_name, email = EXCLUDED.email, updated_at = now()
        RETURNING id
      ), identity AS (
        INSERT INTO danoob.user_identities (user_id, provider, provider_subject, verified_at)
        SELECT id, 'neon_auth', ${user.id}, now() FROM actor
        ON CONFLICT (provider, provider_subject) DO UPDATE SET user_id = EXCLUDED.user_id, verified_at = COALESCE(danoob.user_identities.verified_at, EXCLUDED.verified_at)
        RETURNING user_id
      ), role AS (
        INSERT INTO danoob.platform_user_roles (user_id, role)
        SELECT user_id, 'platform_admin' FROM identity
        ON CONFLICT (user_id, role) DO UPDATE SET role = EXCLUDED.role
        RETURNING user_id
      ), eligible_year AS (
        SELECT y.id, y.branch_id FROM danoob.academic_years y
        WHERE y.id = ${parsed.data.academicYearId}::uuid AND y.school_id = ${schoolId}::uuid
      ), eligible_teacher AS (
        SELECT sm.user_id FROM danoob.school_memberships sm
        WHERE sm.school_id = ${schoolId}::uuid
          AND sm.user_id = ${parsed.data.homeroomTeacherUserId}::uuid
          AND sm.role = 'teacher' AND sm.status = 'active'
      ), created AS (
        INSERT INTO danoob.classrooms (school_id, branch_id, academic_year_id, grade_level, section_name, homeroom_teacher_user_id)
        SELECT ${schoolId}::uuid, eligible_year.branch_id, eligible_year.id, ${parsed.data.gradeLevel}, ${parsed.data.sectionName},
          CASE WHEN ${parsed.data.homeroomTeacherUserId}::uuid IS NULL THEN NULL ELSE eligible_teacher.user_id END
        FROM role CROSS JOIN eligible_year
        LEFT JOIN eligible_teacher ON true
        WHERE ${parsed.data.homeroomTeacherUserId}::uuid IS NULL OR eligible_teacher.user_id IS NOT NULL
        RETURNING id, school_id, academic_year_id, grade_level, section_name, homeroom_teacher_user_id
      ), staff AS (
        INSERT INTO danoob.classroom_staff (classroom_id, school_id, user_id, role)
        SELECT created.id, created.school_id, created.homeroom_teacher_user_id, 'teacher'
        FROM created WHERE created.homeroom_teacher_user_id IS NOT NULL
        RETURNING id
      ), audit AS (
        INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
        SELECT role.user_id, 'user', 'classroom.created', 'classroom', created.id,
          jsonb_build_object('school_id', created.school_id, 'academic_year_id', created.academic_year_id, 'grade_level', created.grade_level, 'section_name', created.section_name)
        FROM role CROSS JOIN created RETURNING id
      )
      SELECT id, grade_level, section_name FROM created
    `;
    if (!row) return NextResponse.json({ error: 'سال تحصیلی یا معلم انتخاب‌شده معتبر نیست؛ عضویت فعال معلم را بررسی کن.' }, { status: 400 });
    return NextResponse.json({ classroom: { id: String(row.id), gradeLevel: Number(row.grade_level), sectionName: String(row.section_name) } }, { status: 201 });
  } catch (error) {
    console.error('[danoob:classrooms] Failed to create classroom', error);
    return NextResponse.json({ error: 'ایجاد کلاس انجام نشد؛ ممکن است این بخش در سال تحصیلی تکراری باشد.' }, { status: 409 });
  }
}
