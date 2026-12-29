import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

const schema = z.object({
  status: z.enum(['reviewing', 'resolved', 'closed']),
  note: z.string().trim().min(3).max(2000)
});

export async function PATCH(request: Request, context: { params: Promise<{ caseId: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const user = session.user as typeof session.user & { role?: string };
  if (!user.id || user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر کل مجاز به تغییر وضعیت است.' }, { status: 403 });
  const { caseId } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'برای ثبت پیگیری یا بستن پرونده، یادداشت معتبر الزامی است.' }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const rows = await sql`
      WITH actor AS (
        INSERT INTO danoob.app_users (identity_provider, identity_subject, display_name, email, status)
        VALUES ('neon_auth', ${user.id}, ${user.name || user.email || 'مدیر دانوب'}, ${user.email ?? null}, 'active')
        ON CONFLICT (identity_provider, identity_subject)
        DO UPDATE SET display_name = EXCLUDED.display_name, email = EXCLUDED.email, updated_at = now()
        RETURNING id
      ), changed AS (
        UPDATE danoob.safety_cases c
        SET status = ${parsed.data.status},
            assigned_to_user_id = (SELECT id FROM actor),
            resolution_note = ${parsed.data.note},
            resolved_at = CASE WHEN ${parsed.data.status} IN ('resolved', 'closed') THEN now() ELSE NULL END
        WHERE c.id = ${caseId} AND c.status NOT IN ('resolved', 'closed')
        RETURNING c.id, c.student_id, c.status, c.severity
      ), audit AS (
        INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
        SELECT (SELECT id FROM actor), 'user', 'safety_case.' || status, 'safety_case', id,
          jsonb_build_object('student_id', student_id, 'severity', severity, 'note', ${parsed.data.note})
        FROM changed RETURNING id
      )
      SELECT id, status FROM changed
    `;
    if (!rows[0]) return NextResponse.json({ error: 'پرونده پیدا نشد یا قبلاً بسته شده است.' }, { status: 409 });
    return NextResponse.json({ success: true, caseId, status: parsed.data.status });
  } catch (error) {
    console.error('[danoob:safety-cases] Update failed', error);
    return NextResponse.json({ error: 'به‌روزرسانی پرونده انجام نشد.' }, { status: 500 });
  }
}
