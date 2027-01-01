import { NextResponse } from 'next/server';
import { z } from 'zod';
import { appendReviewDraft, listReviewDrafts } from '@/lib/curriculum-review-draft-store';
import { getAuthorizedCurriculumBook, getCurriculumReviewActor, getCurriculumReviewSql } from '@/lib/curriculum-review-access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const draftSchema = z.object({
  bookId: z.string().uuid(),
  pageNumber: z.number().int().positive(),
  lineId: z.string().max(120).nullable().default(null),
  sourceSha256: z.string().regex(/^[a-f0-9]{64}$/i),
  pipelineVersion: z.string().trim().min(1).max(80),
  sourceText: z.string().max(50000).default(''),
  pgText: z.string().max(50000).default(''),
  ketabText: z.string().max(50000).default(''),
  draftText: z.string().max(50000),
  note: z.string().max(2000).default(''),
  status: z.enum(['draft_saved', 'second_review_required', 'decorative_no_body_text'])
});

export async function GET(request: Request) {
  const actor = await getCurriculumReviewActor();
  if (!actor) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const bookId = new URL(request.url).searchParams.get('bookId') ?? '';
  if (!z.string().uuid().safeParse(bookId).success) return NextResponse.json({ error: 'شناسه کتاب معتبر نیست.' }, { status: 400 });
  try {
    const book = await getAuthorizedCurriculumBook(actor, bookId);
    if (!book) return NextResponse.json({ error: 'کتاب پیدا نشد یا دسترسی ندارید.' }, { status: 404 });
    const drafts = await listReviewDrafts(bookId);
    return NextResponse.json({ drafts }, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch (error) {
    console.error('[danoob:curriculum-review] Draft history read failed', error);
    return NextResponse.json({ error: 'فضای پیش‌نویس تست پیکربندی نشده یا قابل خواندن نیست.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const actor = await getCurriculumReviewActor();
  if (!actor) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const parsed = draftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات پیش‌نویس معتبر نیست.' }, { status: 400 });

  try {
    const item = parsed.data;
    const book = await getAuthorizedCurriculumBook(actor, item.bookId);
    if (!book) return NextResponse.json({ error: 'کتاب پیدا نشد یا دسترسی ندارید.' }, { status: 404 });
    if (book.sha256.toLowerCase() !== item.sourceSha256.toLowerCase()) {
      return NextResponse.json({ error: 'SHA منبع با نسخه فعلی کتاب مطابقت ندارد؛ پیش‌نویس ذخیره نشد.' }, { status: 409 });
    }
    const sql = getCurriculumReviewSql();
    const pages = await sql`
      SELECT id FROM danoob.curriculum_book_pages
      WHERE id = ${item.lineId && z.string().uuid().safeParse(item.lineId).success ? item.lineId : null}::uuid
        AND book_id = ${item.bookId}::uuid
        AND page_number = ${item.pageNumber}
      LIMIT 1
    `;
    const pageRows = pages.length ? pages : await sql`
      SELECT id FROM danoob.curriculum_book_pages
      WHERE book_id = ${item.bookId}::uuid AND page_number = ${item.pageNumber}
      LIMIT 1
    `;
    if (!pageRows[0]) return NextResponse.json({ error: 'صفحه متعلق به این کتاب نیست.' }, { status: 404 });

    const record = await appendReviewDraft({
      ...item,
      pageId: String(pageRows[0].id),
      actorUserId: actor.userId,
      actorRole: actor.role
    });
    return NextResponse.json({ success: true, draft: record, persistence: 'isolated-local-jsonl' }, { status: 201, headers: { 'Cache-Control': 'no-store, private' } });
  } catch (error) {
    console.error('[danoob:curriculum-review] Draft append failed', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'ثبت پیش‌نویس در فضای تست انجام نشد.' }, { status: 503 });
  }
}
