import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { NextResponse } from 'next/server';
import { getAuthorizedCurriculumBook, getCurriculumReviewActor, getCurriculumReviewSql } from '@/lib/curriculum-review-access';
import { getCurriculumStorage } from '@/lib/curriculum-storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ bookId: string; pageNumber: string }> }) {
  const actor = await getCurriculumReviewActor();
  if (!actor) return NextResponse.json({ error: 'دسترسی به تصویر کتاب مجاز نیست.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });

  const { bookId, pageNumber: rawPage } = await context.params;
  const pageNumber = Number(rawPage);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookId)
    || !Number.isInteger(pageNumber) || pageNumber < 1) {
    return NextResponse.json({ error: 'نشانی صفحه معتبر نیست.' }, { status: 400 });
  }

  try {
    const book = await getAuthorizedCurriculumBook(actor, bookId);
    if (!book) return NextResponse.json({ error: 'کتاب پیدا نشد یا دسترسی ندارید.' }, { status: 404 });
    const sql = getCurriculumReviewSql();
    const pages = await sql`
      SELECT id FROM danoob.curriculum_book_pages
      WHERE book_id = ${bookId}::uuid AND page_number = ${pageNumber}
      LIMIT 1
    `;
    if (!pages[0]) return NextResponse.json({ error: 'صفحه پیدا نشد.' }, { status: 404 });

    const storage = getCurriculumStorage('worker');
    if (!storage || book.storage_bucket !== storage.bucket) {
      return NextResponse.json({ error: 'دسترسی خواندنی به فضای خصوصی کتاب پیکربندی نشده است.' }, { status: 503 });
    }
    const url = await getSignedUrl(storage.client, new GetObjectCommand({
      Bucket: storage.bucket,
      Key: book.storage_object_key,
      ResponseContentType: 'application/pdf',
      ResponseCacheControl: 'private, no-store'
    }), { expiresIn: 60 });
    return NextResponse.json({ url, pageNumber, expiresInSeconds: 60 }, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch (error) {
    console.error('[danoob:curriculum-review] Private PDF URL failed', error);
    return NextResponse.json({ error: 'ساخت دسترسی موقت به PDF انجام نشد.' }, { status: 503 });
  }
}
