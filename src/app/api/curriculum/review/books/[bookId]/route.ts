import { NextResponse } from 'next/server';
import { getAuthorizedCurriculumBook, getCurriculumReviewActor, getCurriculumReviewSql } from '@/lib/curriculum-review-access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ bookId: string }> }) {
  const actor = await getCurriculumReviewActor();
  if (!actor) return NextResponse.json({ error: 'دسترسی به محتوای کتاب مجاز نیست.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });

  const { bookId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookId)) {
    return NextResponse.json({ error: 'شناسه کتاب معتبر نیست.' }, { status: 400 });
  }

  try {
    const book = await getAuthorizedCurriculumBook(actor, bookId);
    if (!book) return NextResponse.json({ error: 'کتاب پیدا نشد یا مالکیت آن برای این حساب مجاز نیست.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    const sql = getCurriculumReviewSql();
    const pages = await sql`
      SELECT id, page_number, extraction_method, raw_text, normalized_text,
        page_structure, confidence, review_status, warnings
      FROM danoob.curriculum_book_pages
      WHERE book_id = ${bookId}::uuid
      ORDER BY page_number ASC
    `;
    return NextResponse.json({ book, pages }, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch (error) {
    console.error('[danoob:curriculum-review] Book pages failed', error);
    return NextResponse.json({ error: 'خواندن صفحات کتاب انجام نشد.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
