import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const requestSchema = z.object({
  startsOn: z.string().date().optional(),
  days: z.number().int().min(1).max(7).default(5),
  itemsPerDay: z.number().int().min(1).max(3).default(2),
  minutesPerItem: z.number().int().min(5).max(60).default(20)
});

type Context = { params: Promise<{ studentId: string }> };

export async function POST(request: Request, { params }: Context) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const user = session.user as typeof session.user & { role?: string };
  if (!user.id || user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر مجاز به ساخت برنامه آزمایشی است.' }, { status: 403 });
  const { studentId } = await params;
  if (!z.string().uuid().safeParse(studentId).success) return NextResponse.json({ error: 'شناسه دانش‌آموز معتبر نیست.' }, { status: 400 });
  const parsed = requestSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: 'تنظیمات برنامه معتبر نیست.' }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const startsOn = parsed.data.startsOn ?? new Date().toISOString().slice(0, 10);
    const rows = await sql`
      WITH student AS (
        SELECT id, official_grade FROM danoob.students WHERE id = ${studentId}
      ), candidates AS (
        SELECT s.id, s.title, s.description, s.estimated_minutes, s.difficulty,
          COALESCE(m.mastery_score, 0) AS mastery_score,
          COALESCE(m.confidence, 0) AS confidence,
          COALESCE(m.status, 'not_assessed') AS mastery_status,
          COALESCE(m.evidence_count, 0) AS evidence_count,
          CASE WHEN m.skill_id IS NULL THEN 'baseline_diagnostic'
               WHEN m.mastery_score < 0.65 THEN 'remediation'
               WHEN m.next_review_at <= now() THEN 'spaced_review'
               ELSE 'skill_practice' END AS reason
        FROM danoob.skills s
        CROSS JOIN student st
        LEFT JOIN danoob.student_skill_mastery m ON m.student_id = st.id AND m.skill_id = s.id
        WHERE s.status = 'active' AND s.grade_level = st.official_grade
          AND NOT EXISTS (
            SELECT 1 FROM danoob.skill_prerequisites p
            LEFT JOIN danoob.student_skill_mastery pm
              ON pm.student_id = st.id AND pm.skill_id = p.prerequisite_skill_id
            WHERE p.skill_id = s.id
              AND COALESCE(pm.mastery_score, 0) < p.required_mastery
          )
        ORDER BY
          CASE WHEN m.skill_id IS NULL THEN 0 WHEN m.mastery_score < 0.65 THEN 1
               WHEN m.next_review_at <= now() THEN 2 ELSE 3 END,
          COALESCE(m.mastery_score, 0), s.difficulty, s.title
        LIMIT ${parsed.data.days * parsed.data.itemsPerDay}
      ), numbered AS (
        SELECT *, row_number() OVER (ORDER BY
          CASE reason WHEN 'baseline_diagnostic' THEN 0 WHEN 'remediation' THEN 1 ELSE 2 END,
          mastery_score, title
        ) AS rn FROM candidates
      ), plan AS (
        INSERT INTO danoob.learning_plans
          (student_id, version, plan_type, status, starts_on, ends_on, generated_reason, decision_trace)
        SELECT ${studentId},
          COALESCE((SELECT MAX(version) + 1 FROM danoob.learning_plans WHERE student_id = ${studentId}), 1),
          'weekly', 'draft', ${startsOn}::date,
          ${startsOn}::date + (${parsed.data.days - 1}::integer),
          'Draft generated from active same-grade curriculum skills, mastery evidence and prerequisite gates.',
          jsonb_build_object(
            'engine_version','planner-v0.1',
            'policy','same_grade_only; active_skills_only; prerequisite_gated; draft_requires_human_review',
            'days',${parsed.data.days}, 'items_per_day',${parsed.data.itemsPerDay},
            'minutes_per_item',${parsed.data.minutesPerItem},
            'candidate_count',(SELECT COUNT(*) FROM candidates),
            'generated_at',now()
          )
        RETURNING id, version, starts_on, ends_on
      ), items AS (
        INSERT INTO danoob.learning_plan_items
          (plan_id, skill_id, item_type, title, instructions, scheduled_for, estimated_minutes, sequence_no)
        SELECT (SELECT id FROM plan), n.id,
          CASE WHEN n.reason = 'baseline_diagnostic' THEN 'assessment'
               WHEN n.reason = 'spaced_review' THEN 'review'
               WHEN n.reason = 'remediation' THEN 'lesson' ELSE 'practice' END,
          n.title,
          jsonb_build_object(
            'reason',n.reason,'skill_description',n.description,
            'mastery_score',n.mastery_score,'confidence',n.confidence,
            'evidence_count',n.evidence_count,
            'difficulty',n.difficulty,
            'teacher_note','این فعالیت پیش‌نویس است؛ پیش از انتشار باید توسط معلم یا پشتیبان بررسی شود.'
          ),
          (${startsOn}::date + ((n.rn - 1) / ${parsed.data.itemsPerDay})::integer)::timestamptz
            + interval '9 hours',
          ${parsed.data.minutesPerItem}, n.rn::integer
        FROM numbered n
        RETURNING id
      )
      SELECT plan.id AS plan_id, plan.version, plan.starts_on, plan.ends_on,
        (SELECT COUNT(*)::integer FROM items) AS item_count,
        (SELECT COUNT(*)::integer FROM candidates) AS eligible_skill_count
      FROM plan
    `;
    if (!rows[0]) return NextResponse.json({ error: 'دانش‌آموز پیدا نشد.' }, { status: 404 });
    return NextResponse.json({ success: true, plan: rows[0], status: 'draft' }, { status: 201 });
  } catch (error) {
    console.error('[danoob:learning-planner] Draft generation failed', error);
    return NextResponse.json({ error: 'ساخت پیش‌نویس برنامه انجام نشد.' }, { status: 500 });
  }
}
