import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { NextResponse } from 'next/server';
import { getAuthorizedCurriculumBook, getCurriculumReviewActor, getCurriculumReviewSql } from '@/lib/curriculum-review-access';
import { getCurriculumStorage } from '@/lib/curriculum-storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ bookId: string; pageNumber: string }> }) {
  try {
  const actor = await getCurriculumReviewActor();
  if (!actor) return NextResponse.json({ error: 'دسترسی به تصویر کتاب مجاز نیست.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });

  const { bookId, pageNumber: rawPage } = await context.params;
  const pageNumber = Number(rawPage);
  const requestedSha=new URL(request.url).searchParams.get('sourceSha256') ?? '';
  const requestedPageId=new URL(request.url).searchParams.get('pageId') ?? '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookId)
    || !Number.isInteger(pageNumber) || pageNumber < 1 || !/^[a-f0-9]{64}$/i.test(requestedSha) || !/^[a-f0-9-]{36}$/i.test(requestedPageId)) {
    return NextResponse.json({ error: 'نشانی صفحه معتبر نیست.' }, { status: 400, headers: {'Cache-Control':'no-store'} });
  }

    const book = await getAuthorizedCurriculumBook(actor, bookId);
    if (!book) return NextResponse.json({ error: 'کتاب پیدا نشد یا دسترسی ندارید.' }, { status: 404, headers: {'Cache-Control':'no-store'} });
    if (book.sha256.toLowerCase()!==requestedSha.toLowerCase()) return NextResponse.json({error:'نسخه منبع تغییر کرده است.'},{status:409,headers:{'Cache-Control':'no-store'}});
    const sql = getCurriculumReviewSql();
    const pages = await sql`
      SELECT p.id FROM danoob.curriculum_book_pages p JOIN danoob.curriculum_books b ON b.id=p.book_id
      WHERE p.book_id = ${bookId}::uuid AND p.page_number = ${pageNumber}
        AND lower(b.sha256)=${requestedSha.toLowerCase()}
        AND (${actor.isAdmin}::boolean OR b.uploaded_by = ${actor.appUserId}::uuid
        OR (${actor.role === 'reviewer'}::boolean AND EXISTS (
          SELECT 1 FROM danoob.curriculum_review_grants g
          WHERE g.identity_subject = ${actor.userId} AND g.book_id = b.id AND g.revoked_at IS NULL
        )))
      LIMIT 1
    `;
    if (!pages[0] || String(pages[0].id).toLowerCase()!==requestedPageId.toLowerCase()) return NextResponse.json({ error: 'صفحه پیدا نشد.' }, { status: 404, headers: {'Cache-Control':'no-store'} });

    const storage = getCurriculumStorage('worker');
    if (!storage || book.storage_bucket !== storage.bucket) {
      return NextResponse.json({ error: 'دسترسی خواندنی به فضای خصوصی کتاب پیکربندی نشده است.' }, { status: 503, headers: {'Cache-Control':'no-store'} });
    }
    const url = await getSignedUrl(storage.client, new GetObjectCommand({
      Bucket: storage.bucket,
      Key: book.storage_object_key,
      ResponseContentType: 'application/pdf',
      ResponseCacheControl: 'private, no-store'
    }), { expiresIn: 60 });
    return NextResponse.json({ url, bookId:book.id, sourceSha256:book.sha256, pageId:String(pages[0].id), pageNumber, expiresInSeconds: 60 }, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch {
    console.error('[danoob:curriculum-review] Private PDF URL failed');
    return NextResponse.json({ error: 'ساخت دسترسی موقت به PDF انجام نشد.' }, { status: 503, headers: {'Cache-Control':'no-store'} });
  }
}

