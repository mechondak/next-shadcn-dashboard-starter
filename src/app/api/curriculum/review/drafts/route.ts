import { NextResponse } from 'next/server';
import { z } from 'zod';
import { appendReviewDraft, listReviewDrafts } from '@/lib/curriculum-review-draft-store';
import { getAuthorizedCurriculumBook, getCurriculumReviewActor, getCurriculumReviewSql } from '@/lib/curriculum-review-access';

import { canonicalUuid, canonicalSha, canonicalPageEvidence, REVIEW_PIPELINE_VERSION } from '@/lib/curriculum-review-integrity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const draftSchema = z.object({
  bookId: z.string().uuid(),
  pageId: z.string().uuid(),
  pageNumber: z.number().int().positive(),
  sourceSha256: z.string().regex(/^[a-f0-9]{64}$/i),
  draftText: z.string().max(50000),
  note: z.string().max(2000).default(''),
  status: z.enum(['draft_saved', 'second_review_required', 'decorative_no_body_text'])
}).strict();
const noStore = { 'Cache-Control': 'no-store, private' };

export async function GET(request: Request) {
  try {
  const actor = await getCurriculumReviewActor();
  if (!actor) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403, headers: noStore });
  const bookId = new URL(request.url).searchParams.get('bookId') ?? '';
  if (!z.string().uuid().safeParse(bookId).success) return NextResponse.json({ error: 'شناسه کتاب معتبر نیست.' }, { status: 400, headers: noStore });
    const book = await getAuthorizedCurriculumBook(actor, bookId);
    if (!book) return NextResponse.json({ error: 'کتاب پیدا نشد یا دسترسی ندارید.' }, { status: 404, headers: noStore });
    const drafts = await listReviewDrafts(book.id, book.sha256);
    return NextResponse.json({ bookId:book.id, sourceSha256:book.sha256, drafts }, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch {
    console.error('[danoob:curriculum-review] Draft history read failed');
    return NextResponse.json({ error: 'فضای پیش‌نویس تست پیکربندی نشده یا قابل خواندن نیست.' }, { status: 503, headers: noStore });
  }
}

export async function POST(request: Request) {
  try {
  const actor = await getCurriculumReviewActor();
  if (!actor || actor.role === 'reviewer') return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403, headers: noStore });
  const parsed = draftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات پیش‌نویس معتبر نیست.' }, { status: 400, headers: noStore });

    const item = parsed.data;
    const book = await getAuthorizedCurriculumBook(actor, item.bookId);
    if (!book) return NextResponse.json({ error: 'کتاب پیدا نشد یا دسترسی ندارید.' }, { status: 404, headers: noStore });
    if (book.sha256.toLowerCase() !== item.sourceSha256.toLowerCase()) {
      return NextResponse.json({ error: 'SHA منبع با نسخه فعلی کتاب مطابقت ندارد؛ پیش‌نویس ذخیره نشد.' }, { status: 409, headers: noStore });
    }
    const sql = getCurriculumReviewSql();
    const pages = await sql`
      SELECT p.id, p.raw_text, p.page_structure FROM danoob.curriculum_book_pages p
      JOIN danoob.curriculum_books b ON b.id=p.book_id
      WHERE p.book_id = ${item.bookId}::uuid AND p.page_number = ${item.pageNumber}
        AND lower(b.sha256) = ${canonicalSha(item.sourceSha256)}
        AND (${actor.isAdmin}::boolean OR b.uploaded_by = ${actor.appUserId}::uuid
        OR (${actor.role === 'reviewer'}::boolean AND EXISTS (
          SELECT 1 FROM danoob.curriculum_review_grants g
          WHERE g.identity_subject = ${actor.userId} AND g.book_id = b.id AND g.revoked_at IS NULL
        )))
      LIMIT 1
    `;
    if (!pages[0] || canonicalUuid(String(pages[0].id)) !== canonicalUuid(item.pageId)) return NextResponse.json({ error: 'صفحه متعلق به این کتاب نیست.' }, { status: 404, headers: noStore });

    const record = await appendReviewDraft({
      bookId: canonicalUuid(book.id),
      pageId: canonicalUuid(String(pages[0].id)),
      pageNumber: item.pageNumber,
      sourceSha256: canonicalSha(book.sha256),
      pipelineVersion: REVIEW_PIPELINE_VERSION,
      lineId: null,
      ...canonicalPageEvidence({raw_text:pages[0].raw_text,page_structure:pages[0].page_structure}),
      draftText: item.draftText, note:item.note,status:item.status,
      actorUserId: actor.userId,
      actorRole: actor.role
    });
    return NextResponse.json({ success: true, draft: record, persistence: 'isolated-local-jsonl' }, { status: 201, headers: { 'Cache-Control': 'no-store, private' } });
  } catch {
    console.error('[danoob:curriculum-review] Draft append failed');
    return NextResponse.json({ error: 'ثبت پیش‌نویس در فضای تست انجام نشد.' }, { status: 503, headers: noStore });
  }
}

