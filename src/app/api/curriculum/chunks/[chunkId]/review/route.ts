import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

const schema = z.object({ decision: z.enum(['approve', 'reject']), note: z.string().trim().max(1000).optional().default('') });

export async function PATCH(request: Request, context: { params: Promise<{ chunkId: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const user = session.user as typeof session.user & { role?: string };
  if (!user.id || user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر کل مجاز به بررسی محتوا است.' }, { status: 403 });
  const { chunkId } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات بررسی معتبر نیست.' }, { status: 400 });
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
        UPDATE danoob.curriculum_content_chunks c
        SET review_status = CASE WHEN ${parsed.data.decision} = 'approve' THEN 'accepted' ELSE 'rejected' END,
            updated_at = now()
        WHERE c.id = ${chunkId} AND c.review_status = 'pending'
        RETURNING c.id, c.book_id, c.page_start, c.page_end, c.review_status
      ), review_event AS (
        INSERT INTO danoob.curriculum_review_events (book_id, chunk_id, reviewer_id, action, before_value, after_value, note)
        SELECT book_id, id, (SELECT id FROM actor), ${parsed.data.decision},
          jsonb_build_object('review_status', 'pending'),
          jsonb_build_object('review_status', review_status), NULLIF(${parsed.data.note}, '')
        FROM changed RETURNING id
      ), audit AS (
        INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
        SELECT (SELECT id FROM actor), 'user', 'curriculum.chunk.' || review_status, 'curriculum_chunk', id,
          jsonb_build_object('book_id', book_id, 'page_start', page_start, 'page_end', page_end, 'note', ${parsed.data.note})
        FROM changed RETURNING id
      )
      SELECT id, review_status FROM changed
    `;
    if (!rows[0]) return NextResponse.json({ error: 'بخش محتوا پیدا نشد یا قبلاً بررسی شده است.' }, { status: 409 });
    return NextResponse.json({ success: true, chunkId, reviewStatus: rows[0].review_status });
  } catch (error) {
    console.error('[danoob:curriculum-review] Update failed', error);
    return NextResponse.json({ error: 'ثبت نتیجه بررسی محتوا انجام نشد.' }, { status: 500 });
  }
}
