import { GetObjectCommand } from '@aws-sdk/client-s3';
import { neon } from '@neondatabase/serverless';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurriculumStorage } from '@/lib/curriculum-storage';

export const runtime = 'nodejs';
export const maxDuration = 60;

type ExtractedPage = { pageNumber: number; rawText: string; normalizedText: string; warnings: string[] };
type Chunk = { pageStart: number; pageEnd: number; contentText: string; contentHash: string; estimatedTokens: number; metadata: Record<string, unknown> };

function authorized(request: Request) {
  const expected = process.env.DANOO_API_SECRET ?? process.env.DANOO_WORKER_SECRET;
  const supplied = request.headers.get('x-secret') ?? request.headers.get('x-danoob-worker-secret') ?? '';
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

function normalizePersian(text: string) {
  return text.normalize('NFKC').replace(/[\u064A\u0649]/g, 'ی').replace(/\u0643/g, 'ک')
    .replace(/\u0640/g, '').replace(/[\t\u00a0 ]+/g, ' ').replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n').trim();
}

function splitIntoChunks(page: ExtractedPage, bookId: string): Chunk[] {
  const paragraphs = page.normalizedText.split(/\n{1,2}/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  for (const paragraph of paragraphs) {
    const pieces = paragraph.match(/[\s\S]{1,4200}/g) ?? [];
    for (const piece of pieces) {
      if (current && current.length + piece.length + 2 > 4600) {
        chunks.push(current);
        current = '';
      }
      current = current ? current + '\n\n' + piece : piece;
    }
  }
  if (current) chunks.push(current);
  return chunks.map((contentText, index) => ({
    pageStart: page.pageNumber,
    pageEnd: page.pageNumber,
    contentText,
    contentHash: createHash('sha256').update(bookId + ':' + page.pageNumber + ':' + index + ':' + contentText).digest('hex'),
    estimatedTokens: Math.ceil(contentText.length / 4),
    metadata: { extraction_method: 'embedded_text', source_page: page.pageNumber, chunk_index: index + 1, rtl_review_required: true }
  }));
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: 'Unauthorized worker request.' }, { status: 401 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  const storage = getCurriculumStorage();
  if (!connectionString || !storage) return NextResponse.json({ error: 'Worker database or private storage is not configured.' }, { status: 503 });
  const sql = neon(connectionString);
  const workerId = 'danoob-pdf-' + randomUUID();
  let claimed: { id: string; book_id: string; storage_bucket: string; storage_object_key: string; file_size_bytes: number; sha256: string; title: string; grade_level: number; academic_year: string } | undefined;
  let failureStage: 'claim_job' | 'download_pdf' | 'extract_text' | 'persist_content' = 'claim_job';
  try {
    const rows = await sql`
      WITH candidate AS (
        SELECT id FROM danoob.curriculum_processing_jobs
        WHERE (
          status = 'queued'
          OR (status = 'running' AND heartbeat_at < now() - interval '15 minutes')
        ) AND attempt_count < max_attempts
        ORDER BY created_at ASC
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      ), claimed AS (
        UPDATE danoob.curriculum_processing_jobs j
        SET status = 'running', stage = 'downloading_pdf', worker_id = ${workerId},
            attempt_count = j.attempt_count + 1, started_at = COALESCE(j.started_at, now()),
            heartbeat_at = now(), error_code = NULL, error_message = NULL, updated_at = now()
        FROM candidate c
        WHERE j.id = c.id
        RETURNING j.id, j.book_id
      )
      SELECT c.id, c.book_id, b.storage_bucket, b.storage_object_key, b.file_size_bytes,
        b.sha256, b.title, b.grade_level, b.academic_year
      FROM claimed c JOIN danoob.curriculum_books b ON b.id = c.book_id
    `;
    claimed = rows[0] as typeof claimed;
    if (!claimed) return NextResponse.json({ processed: false, reason: 'queue_empty' });
    failureStage = 'download_pdf';
    if (claimed.storage_bucket !== storage.bucket) throw new Error('The job references a storage bucket outside the configured development bucket.');
    const object = await storage.client.send(new GetObjectCommand({ Bucket: storage.bucket, Key: claimed.storage_object_key }));
    const bytes = await object.Body?.transformToByteArray();
    if (!bytes || bytes.byteLength !== Number(claimed.file_size_bytes)) throw new Error('Stored PDF is missing or its byte size does not match the book record.');
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') throw new Error('Stored object does not have a valid PDF file signature.');
    if (createHash('sha256').update(bytes).digest('hex') !== claimed.sha256.toLowerCase()) throw new Error('Stored PDF SHA-256 does not match the registered file hash.');

    await sql`
      UPDATE danoob.curriculum_processing_jobs
      SET stage = 'extracting_text', heartbeat_at = now(), updated_at = now()
      WHERE id = ${claimed.id} AND worker_id = ${workerId} AND status = 'running'
    `;

    failureStage = 'extract_text';
    // Do not initialize PDF.js on cold starts or empty queue checks.
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const document = await getDocument({ data: new Uint8Array(bytes), useSystemFonts: true, disableFontFace: true }).promise;
    const pages: ExtractedPage[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const rawText = textContent.items.map((item: any) => typeof item.str === 'string' ? item.str : '').filter(Boolean).join(' ');
      const normalizedText = normalizePersian(rawText);
      pages.push({ pageNumber, rawText, normalizedText, warnings: normalizedText.length < 20 ? ['little_or_no_embedded_text'] : ['rtl_visual_review_required'] });
      page.cleanup();
    }
    await document.destroy();

    failureStage = 'persist_content';
    const usablePages = pages.filter((page) => page.normalizedText.length >= 20);
    const pagePayload = pages.map((page) => ({
      page_number: page.pageNumber, raw_text: page.rawText, normalized_text: page.normalizedText,
      page_structure: { page_number: page.pageNumber, language: 'fa', direction: 'rtl' },
      warnings: page.warnings
    }));
    if (pagePayload.length) {
      await sql`
        INSERT INTO danoob.curriculum_book_pages
          (book_id, page_number, extraction_method, raw_text, normalized_text, page_structure, review_status, warnings)
        SELECT ${claimed.book_id}::uuid, p.page_number, 'embedded_text', p.raw_text, p.normalized_text,
          p.page_structure, 'pending', p.warnings
        FROM jsonb_to_recordset(${JSON.stringify(pagePayload)}::jsonb)
          AS p(page_number integer, raw_text text, normalized_text text, page_structure jsonb, warnings jsonb)
        ON CONFLICT (book_id, page_number) DO NOTHING
      `;
    }
    const chunks = usablePages.flatMap((page) => splitIntoChunks(page, claimed!.book_id));
    if (chunks.length) {
      const chunkPayload = chunks.map((chunk) => ({
        page_start: chunk.pageStart, page_end: chunk.pageEnd, content_text: chunk.contentText,
        content_hash: chunk.contentHash, estimated_tokens: chunk.estimatedTokens, metadata: chunk.metadata
      }));
      await sql`
        INSERT INTO danoob.curriculum_content_chunks
          (book_id, page_start, page_end, content_type, content_text, structured_content, estimated_tokens, content_hash, review_status, metadata)
        SELECT ${claimed.book_id}::uuid, c.page_start, c.page_end, 'lesson_text', c.content_text,
          '{}'::jsonb, c.estimated_tokens, c.content_hash, 'pending', c.metadata
        FROM jsonb_to_recordset(${JSON.stringify(chunkPayload)}::jsonb)
          AS c(page_start integer, page_end integer, content_text text, content_hash text, estimated_tokens integer, metadata jsonb)
        ON CONFLICT (book_id, content_hash) DO NOTHING
      `;
    }

    const requiresOcr = usablePages.length === 0;
    await sql`
      WITH job AS (
        UPDATE danoob.curriculum_processing_jobs
        SET status = 'review_required', stage = ${requiresOcr ? 'ocr_required' : 'awaiting_human_review'},
            completed_at = now(), heartbeat_at = now(),
            error_code = CASE WHEN ${requiresOcr} THEN 'OCR_REQUIRED' ELSE NULL END,
            error_message = CASE WHEN ${requiresOcr} THEN 'No usable embedded text was found. OCR or manual transcription is required before educational use.' ELSE NULL END,
            metrics = jsonb_build_object('page_count', ${pages.length}, 'pages_with_text', ${usablePages.length}, 'chunks_created', ${chunks.length}, 'extraction_method', 'embedded_text'),
            updated_at = now()
        WHERE id = ${claimed.id} AND worker_id = ${workerId}
        RETURNING book_id
      )
      UPDATE danoob.curriculum_books
      SET page_count = ${pages.length}, processing_status = 'review_required',
          metadata = metadata || jsonb_build_object('extraction_method', 'embedded_text', 'pages_with_text', ${usablePages.length}, 'chunks_created', ${chunks.length}, 'ocr_required', ${requiresOcr}),
          updated_at = now()
      WHERE id = (SELECT book_id FROM job)
    `;
    return NextResponse.json({
      processed: true, jobId: claimed.id, bookId: claimed.book_id,
      status: 'review_required', pageCount: pages.length, pagesWithText: usablePages.length,
      chunksCreated: chunks.length, nextStep: requiresOcr ? 'ocr_or_manual_transcription' : 'human_content_review'
    });
  } catch (error) {
    console.error('[danoob:curriculum-worker] Processing failed', error);
    if (claimed) {
      try {
        const message = error instanceof Error ? error.message : 'Unknown PDF ingestion failure.';
        await sql`
          WITH changed AS (
            UPDATE danoob.curriculum_processing_jobs
            SET status = CASE WHEN attempt_count >= max_attempts THEN 'failed' ELSE 'queued' END,
                stage = CASE WHEN attempt_count >= max_attempts THEN 'failed' ELSE 'retry_wait' END,
                error_code = 'PDF_INGESTION_FAILED', error_message = LEFT(${message}, 2000),
                heartbeat_at = now(), updated_at = now()
            WHERE id = ${claimed.id}
            RETURNING status
          )
          UPDATE danoob.curriculum_books
          SET processing_status = CASE WHEN (SELECT status FROM changed) = 'failed' THEN 'failed' ELSE 'queued' END,
              updated_at = now()
          WHERE id = ${claimed.book_id}
        `;
      }
      catch (updateError) { console.error('[danoob:curriculum-worker] Could not record failure', updateError); }
    }
    return NextResponse.json({ error: 'PDF processing failed. The job was returned to the queue or marked failed according to its retry limit.', stage: failureStage }, { status: 500 });
  }
}
