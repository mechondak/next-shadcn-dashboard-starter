import { NextResponse } from 'next/server';
import { z } from 'zod';
import { neon } from '@neondatabase/serverless';
import { getAdminSession } from '@/lib/auth/server';

const createSchoolSchema = z.object({
  name: z.string().trim().min(2).max(160),
  timezone: z.enum(['Asia/Tehran', 'Europe/Istanbul', 'Asia/Dubai', 'UTC'])
});

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });

  const parsed = createSchoolSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات مدرسه معتبر نیست.' }, { status: 400 });

  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });

  const user = session.user as typeof session.user & { role?: string };
  if (!user.id || user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر کل مجاز به این عملیات است.' }, { status: 403 });

  try {
    const sql = neon(connectionString);
    const [created] = await sql`
      WITH actor AS (
        INSERT INTO danoob.app_users (identity_provider, identity_subject, display_name, email, status)
        VALUES ('neon_auth', ${user.id}, ${user.name || user.email || 'مدیر دانوب'}, ${user.email ?? null}, 'active')
        ON CONFLICT (identity_provider, identity_subject)
        DO UPDATE SET display_name = EXCLUDED.display_name, email = EXCLUDED.email, updated_at = now()
        RETURNING id
      ), identity AS (
        INSERT INTO danoob.user_identities (user_id, provider, provider_subject, verified_at)
        SELECT id, 'neon_auth', ${user.id}, now() FROM actor
        ON CONFLICT (provider, provider_subject)
        DO UPDATE SET user_id = EXCLUDED.user_id, verified_at = COALESCE(danoob.user_identities.verified_at, EXCLUDED.verified_at)
        RETURNING user_id
      ), platform_role AS (
        INSERT INTO danoob.platform_user_roles (user_id, role)
        SELECT user_id, 'platform_admin' FROM identity
        ON CONFLICT (user_id, role) DO UPDATE SET role = EXCLUDED.role
        RETURNING user_id
      ), new_school AS (
        INSERT INTO danoob.schools (name, timezone, status)
        SELECT ${parsed.data.name}, ${parsed.data.timezone}, 'active' FROM platform_role
        RETURNING id, name, timezone, status, created_at
      ), audit AS (
        INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
        SELECT platform_role.user_id, 'user', 'school.created', 'school', new_school.id,
          jsonb_build_object('name', new_school.name, 'timezone', new_school.timezone)
        FROM platform_role CROSS JOIN new_school
        RETURNING id
      )
      SELECT id, name, timezone, status, created_at FROM new_school
    `;
    if (!created) return NextResponse.json({ error: 'ایجاد مدرسه انجام نشد.' }, { status: 500 });
    return NextResponse.json({ school: { id: String(created.id), name: String(created.name), timezone: String(created.timezone), status: String(created.status) } }, { status: 201 });
  } catch (error) {
    console.error('[danoob:schools] Failed to create school', error);
    return NextResponse.json({ error: 'ایجاد مدرسه انجام نشد. لاگ سرور را بررسی کن.' }, { status: 500 });
  }
}
