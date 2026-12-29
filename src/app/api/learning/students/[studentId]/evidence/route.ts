import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const evidenceSchema = z.object({
  skillId: z.string().uuid(),
  sourceType: z.enum(['diagnostic', 'lesson', 'practice', 'game', 'homework', 'teacher_observation', 'assessment']),
  resultScore: z.number().min(0).max(1),
  difficulty: z.number().int().min(1).max(5).nullable().optional(),
  responseTimeMs: z.number().int().min(0).nullable().optional(),
  hintCount: z.number().int().min(0).max(20).default(0),
  errorCode: z.string().trim().max(100).nullable().optional(),
  sourceId: z.string().uuid().nullable().optional(),
  evidencePayload: z.record(z.string(), z.unknown()).default({})
});

type Context = { params: Promise<{ studentId: string }> };

export async function GET(_request: Request, { params }: Context) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const { studentId } = await params;
  if (!z.string().uuid().safeParse(studentId).success) return NextResponse.json({ error: 'شناسه دانش‌آموز معتبر نیست.' }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT m.skill_id, s.code, s.title, s.subject_id, s.grade_level,
        m.mastery_score, m.confidence, m.evidence_count, m.status,
        m.last_evidence_at, m.next_review_at, m.calculation_version
      FROM danoob.student_skill_mastery m
      JOIN danoob.skills s ON s.id = m.skill_id
      WHERE m.student_id = ${studentId}
      ORDER BY m.updated_at DESC
      LIMIT 500
    `;
    return NextResponse.json({ mastery: rows });
  } catch (error) {
    console.error('[danoob:learning-evidence] Mastery read failed', error);
    return NextResponse.json({ error: 'دریافت وضعیت تسلط انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Context) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const user = session.user as typeof session.user & { role?: string };
  if (!user.id || user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر مجاز به ثبت شواهد آزمایشی است.' }, { status: 403 });
  const { studentId } = await params;
  if (!z.string().uuid().safeParse(studentId).success) return NextResponse.json({ error: 'شناسه دانش‌آموز معتبر نیست.' }, { status: 400 });
  const parsed = evidenceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات شاهد یادگیری معتبر نیست.', details: parsed.error.flatten() }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const result = await sql`
      WITH actor AS (
        INSERT INTO danoob.app_users (identity_provider, identity_subject, display_name, email, status)
        VALUES ('neon_auth', ${user.id}, ${user.name || user.email || 'مدیر دانوب'}, ${user.email ?? null}, 'active')
        ON CONFLICT (identity_provider, identity_subject)
        DO UPDATE SET display_name = EXCLUDED.display_name, email = EXCLUDED.email, updated_at = now()
        RETURNING id
      ), inserted AS (
        INSERT INTO danoob.learning_evidence
          (student_id, skill_id, source_type, source_id, result_score, difficulty, response_time_ms,
           error_code, hint_count, evidence_payload, observed_by_user_id)
        SELECT ${studentId}, ${parsed.data.skillId}, ${parsed.data.sourceType}, ${parsed.data.sourceId ?? null},
          ${parsed.data.resultScore}, ${parsed.data.difficulty ?? null}, ${parsed.data.responseTimeMs ?? null},
          ${parsed.data.errorCode ?? null}, ${parsed.data.hintCount},
          ${JSON.stringify(parsed.data.evidencePayload)}::jsonb, (SELECT id FROM actor)
        WHERE EXISTS (SELECT 1 FROM danoob.students WHERE id = ${studentId})
          AND EXISTS (SELECT 1 FROM danoob.skills WHERE id = ${parsed.data.skillId} AND status = 'active')
        RETURNING id, student_id, skill_id
      ), mastery AS (
        SELECT * FROM danoob.recompute_student_skill_mastery(
          (SELECT student_id FROM inserted), (SELECT skill_id FROM inserted)
        )
      )
      SELECT inserted.id AS evidence_id, mastery.mastery_score, mastery.confidence,
        mastery.evidence_count, mastery.mastery_status, mastery.next_review_at
      FROM inserted CROSS JOIN mastery
    `;
    if (!result[0]) return NextResponse.json({ error: 'دانش‌آموز یا مهارت فعال پیدا نشد.' }, { status: 404 });
    return NextResponse.json({ success: true, result: result[0] }, { status: 201 });
  } catch (error) {
    console.error('[danoob:learning-evidence] Evidence insert failed', error);
    return NextResponse.json({ error: 'ثبت شاهد یادگیری انجام نشد.' }, { status: 500 });
  }
}
