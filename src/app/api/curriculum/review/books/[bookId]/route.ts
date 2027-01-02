import { NextResponse } from 'next/server';
import { getCurriculumReviewActor, getCurriculumReviewSql } from '@/lib/curriculum-review-access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store, private' };

export async function GET(_request: Request, context: { params: Promise<{ bookId: string }> }) {
  try {
    const actor = await getCurriculumReviewActor();
    if (!actor) return NextResponse.json({ error: 'دسترسی به محتوای کتاب مجاز نیست.' }, { status: 403, headers: noStore });
    const { bookId } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookId)) {
      return NextResponse.json({ error: 'شناسه کتاب معتبر نیست.' }, { status: 400, headers: noStore });
    }

    const sql = getCurriculumReviewSql();
    // Authorize the book and read its pages in one statement/snapshot. A
    // separate ownership check followed by a page query can expose stale data.
    const rows = await sql`
      WITH authorized_book AS (
        SELECT b.id, b.title, b.grade_level, b.academic_year, b.original_filename,
          b.storage_bucket, b.storage_object_key, b.sha256, b.page_count,
          b.processing_status, b.verification_status, b.uploaded_by, b.created_at
        FROM danoob.curriculum_books b
        WHERE b.id = ${bookId}::uuid
          AND (${actor.isAdmin}::boolean OR b.uploaded_by = ${actor.appUserId}::uuid
        OR (${actor.role === 'reviewer'}::boolean AND EXISTS (
          SELECT 1 FROM danoob.curriculum_review_grants g
          WHERE g.identity_subject = ${actor.userId} AND g.book_id = b.id AND g.revoked_at IS NULL
        )))
      )
      SELECT to_jsonb(b) AS book,
        COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', p.id, 'page_number', p.page_number, 'extraction_method', p.extraction_method,
            'raw_text', p.raw_text, 'normalized_text', p.normalized_text,
            'page_structure', p.page_structure, 'confidence', p.confidence,
            'review_status', p.review_status, 'warnings', p.warnings
          ) ORDER BY p.page_number)
          FROM danoob.curriculum_book_pages p
          WHERE p.book_id = b.id
        ), '[]'::jsonb) AS pages
      FROM authorized_book b
    `;
    if (!rows[0]) return NextResponse.json({ error: 'کتاب پیدا نشد یا مالکیت آن برای این حساب مجاز نیست.' }, { status: 404, headers: noStore });
    return NextResponse.json({ book: rows[0].book, pages: rows[0].pages }, { headers: noStore });
  } catch {
    console.error('[danoob:curriculum-review] Book pages failed');
    return NextResponse.json({ error: 'خواندن صفحات کتاب انجام نشد.' }, { status: 503, headers: noStore });
  }
}
