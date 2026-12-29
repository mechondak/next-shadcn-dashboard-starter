import { NextResponse } from 'next/server';
import { z } from 'zod';
import { neon } from '@neondatabase/serverless';
import { getAdminSession } from '@/lib/auth/server';

const schema = z.object({ name: z.string().trim().min(2).max(120), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{2,24}$/) });

export async function POST(request: Request, context: { params: Promise<{ schoolId: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const { schoolId } = await context.params;
  if (!z.string().uuid().safeParse(schoolId).success) return NextResponse.json({ error: 'شناسه مدرسه معتبر نیست.' }, { status: 400 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'نام یا کد شعبه معتبر نیست.' }, { status: 400 });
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
      ), created AS (
        INSERT INTO danoob.school_branches (school_id, name, code)
        SELECT ${schoolId}::uuid, ${parsed.data.name}, ${parsed.data.code} FROM role
        RETURNING id, name, code, school_id
      ), audit AS (
        INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
        SELECT role.user_id, 'user', 'school_branch.created', 'school_branch', created.id, jsonb_build_object('school_id', created.school_id, 'name', created.name, 'code', created.code)
        FROM role CROSS JOIN created RETURNING id
      )
      SELECT id, name, code FROM created
    `;
    if (!row) return NextResponse.json({ error: 'مدرسه پیدا نشد یا ایجاد شعبه انجام نشد.' }, { status: 404 });
    return NextResponse.json({ branch: { id: String(row.id), name: String(row.name), code: String(row.code) } }, { status: 201 });
  } catch (error) {
    console.error('[danoob:school-branches] Failed to create branch', error);
    return NextResponse.json({ error: 'ایجاد شعبه انجام نشد؛ احتمالاً کد تکراری است.' }, { status: 409 });
  }
}
