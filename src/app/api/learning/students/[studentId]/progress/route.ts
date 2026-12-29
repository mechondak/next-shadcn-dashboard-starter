import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ studentId: string }> };

export async function GET(_request: Request, { params }: Context) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const { studentId } = await params;
  if (!z.string().uuid().safeParse(studentId).success) return NextResponse.json({ error: 'شناسه دانش‌آموز معتبر نیست.' }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const [student, mastery, points, achievements, plan] = await Promise.all([
      sql`SELECT id, display_name, official_grade, curriculum_code, learning_preferences, profile_status FROM danoob.students WHERE id=${studentId} LIMIT 1`,
      sql`SELECT COUNT(*)::int AS assessed_skills,
        COUNT(*) FILTER (WHERE status='mastered')::int AS mastered_skills,
        COUNT(*) FILTER (WHERE status IN ('learning','developing'))::int AS skills_in_progress,
        COUNT(*) FILTER (WHERE status='not_assessed')::int AS not_assessed_skills,
        ROUND(AVG(mastery_score),3) AS average_mastery,
        ROUND(AVG(confidence),3) AS average_confidence
        FROM danoob.student_skill_mastery WHERE student_id=${studentId}`,
      sql`SELECT COALESCE(SUM(points_delta),0)::int AS total_points,
        COUNT(*) FILTER (WHERE points_delta>0)::int AS positive_events
        FROM danoob.points_ledger WHERE student_id=${studentId}`,
      sql`SELECT a.code,a.title,a.description,a.icon_key,a.points_reward,sa.earned_at
        FROM danoob.student_achievements sa JOIN danoob.achievement_definitions a ON a.id=sa.achievement_id
        WHERE sa.student_id=${studentId} ORDER BY sa.earned_at DESC LIMIT 50`,
      sql`SELECT p.id,p.version,p.status,p.starts_on,p.ends_on,
        COUNT(i.id)::int AS item_count,
        COUNT(i.id) FILTER (WHERE i.status='completed')::int AS completed_count
        FROM danoob.learning_plans p LEFT JOIN danoob.learning_plan_items i ON i.plan_id=p.id
        WHERE p.student_id=${studentId}
        GROUP BY p.id ORDER BY p.version DESC LIMIT 1`
    ]);
    if (!student[0]) return NextResponse.json({ error: 'دانش‌آموز پیدا نشد.' }, { status: 404 });
    return NextResponse.json({
      student: student[0], mastery: mastery[0], motivation: { ...points[0], achievements },
      latestPlan: plan[0] ?? null,
      coachingNote: 'شاخص تسلط بدون توجه به تعداد شواهد و میزان اطمینان نباید به‌تنهایی مبنای تصمیم آموزشی باشد.'
    });
  } catch (error) {
    console.error('[danoob:learner-progress] Progress read failed', error);
    return NextResponse.json({ error: 'دریافت نمای پیشرفت دانش‌آموز انجام نشد.' }, { status: 500 });
  }
}
