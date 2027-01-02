import { NextResponse } from 'next/server';
import { getCurriculumReviewActor, getCurriculumReviewSql } from '@/lib/curriculum-review-access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const actor = await getCurriculumReviewActor();
    if (!actor) return NextResponse.json({ error: 'دسترسی به صف بازبینی مجاز نیست.' }, { status: 403, headers: { 'Cache-Control': 'no-store, private' } });
    const sql = getCurriculumReviewSql();
    const rows = await sql`
      SELECT b.id, b.title, b.grade_level, b.academic_year, b.original_filename,
        b.sha256, b.page_count, b.processing_status, b.verification_status, b.created_at
      FROM danoob.curriculum_books b
      WHERE (${actor.isAdmin}::boolean OR b.uploaded_by = ${actor.appUserId}::uuid
        OR (${actor.role === 'reviewer'}::boolean AND EXISTS (
          SELECT 1 FROM danoob.curriculum_review_grants g
          WHERE g.identity_subject = ${actor.userId} AND g.book_id = b.id AND g.revoked_at IS NULL
        )))
      ORDER BY b.created_at DESC
      LIMIT 100
    `;
    return NextResponse.json({ books: rows, actorRole: actor.role }, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch {
    console.error('[danoob:curriculum-review] Book list failed');
    return NextResponse.json({ error: 'دریافت کتاب‌ها ممکن نشد؛ اتصال خواندنی بازبینی را بررسی کن.' }, { status: 503, headers: { 'Cache-Control': 'no-store, private' } });
  }
}
