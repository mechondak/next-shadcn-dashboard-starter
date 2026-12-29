import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  gradeLevel: z.number().int().min(2).max(12),
  subjectId: z.string().uuid(),
  title: z.string().trim().min(4).max(160).optional(),
  itemCount: z.number().int().min(5).max(30).default(12)
});

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'تنظیمات آزمون تشخیصی معتبر نیست.' }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const rows = await sql`
      WITH eligible AS (
        SELECT id, code, title, description, difficulty, estimated_minutes,
          row_number() OVER (ORDER BY difficulty, code) AS position
        FROM danoob.skills
        WHERE status = 'active' AND grade_level = ${parsed.data.gradeLevel}
          AND subject_id = ${parsed.data.subjectId}
        ORDER BY difficulty, code
        LIMIT ${parsed.data.itemCount}
      ), created AS (
        INSERT INTO danoob.assessments
          (title, assessment_type, grade_level, subject_id, status, configuration)
        SELECT
          ${parsed.data.title ?? 'آزمون تشخیصی پایه ' + parsed.data.gradeLevel},
          'diagnostic', ${parsed.data.gradeLevel}, ${parsed.data.subjectId}, 'draft',
          jsonb_build_object(
            'engine_version','diagnostic-v0.1',
            'item_count',(SELECT COUNT(*) FROM eligible),
            'skill_map',(SELECT COALESCE(jsonb_agg(jsonb_build_object(
              'skill_id',id,'code',code,'title',title,'description',description,
              'difficulty',difficulty,'sequence',position
            ) ORDER BY position),'[]'::jsonb) FROM eligible),
            'adaptive_policy','begin at lower difficulty; route up/down based on verified response evidence',
            'publication_gate','teacher_or_supporter_approval_required'
          )
        WHERE EXISTS (SELECT 1 FROM eligible)
        RETURNING id, title, grade_level, subject_id, status, configuration, created_at
      )
      SELECT * FROM created
    `;
    if (!rows[0]) return NextResponse.json({ error: 'برای این پایه و درس هنوز مهارت فعال و تأییدشده‌ای در نقشه درسی وجود ندارد.' }, { status: 409 });
    return NextResponse.json({ success: true, assessment: rows[0], note: 'این فقط ساختار آزمون و نقشه مهارت‌هاست؛ متن سؤال‌ها باید از محتوای کتاب تأییدشده تولید و بازبینی شود.' }, { status: 201 });
  } catch (error) {
    console.error('[danoob:diagnostics] Draft creation failed', error);
    return NextResponse.json({ error: 'ساخت پیش‌نویس آزمون تشخیصی انجام نشد.' }, { status: 500 });
  }
}
