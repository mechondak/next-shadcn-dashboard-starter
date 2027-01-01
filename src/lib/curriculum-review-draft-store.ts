import 'server-only';

import { randomUUID } from 'node:crypto';
import { mkdir, open, readFile } from 'node:fs/promises';
import path from 'node:path';

export type ReviewDraftStatus = 'draft_saved' | 'second_review_required' | 'decorative_no_body_text';

export type ReviewDraftInput = {
  bookId: string;
  pageId: string;
  pageNumber: number;
  lineId: string | null;
  sourceSha256: string;
  pipelineVersion: string;
  sourceText: string;
  pgText: string;
  ketabText: string;
  draftText: string;
  note: string;
  status: ReviewDraftStatus;
  actorUserId: string;
  actorRole: 'admin' | 'supporter';
};

export type ReviewDraftRecord = ReviewDraftInput & {
  id: string;
  revision: number;
  createdAt: string;
};

function getStoreDirectory() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Local JSONL review store is disabled in production');
  }
  if (process.env.CURRICULUM_REVIEW_DRAFT_STORE !== 'local-jsonl') {
    throw new Error('CURRICULUM_REVIEW_DRAFT_STORE must explicitly be local-jsonl');
  }
  const configured = process.env.CURRICULUM_REVIEW_DRAFT_DIR;
  if (!configured || !path.isAbsolute(configured)) {
    throw new Error('CURRICULUM_REVIEW_DRAFT_DIR must be an absolute private directory');
  }
  return path.resolve(configured);
}

function safeBookId(bookId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookId)) {
    throw new Error('Invalid book id');
  }
  return bookId.toLowerCase();
}

async function readRecords(filePath: string): Promise<ReviewDraftRecord[]> {
  try {
    const content = await readFile(filePath, 'utf8');
    return content.split('\n').filter(Boolean).map((line) => JSON.parse(line) as ReviewDraftRecord);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

/** Append-only, private local test store. It never writes to Neon or object storage. */
export async function appendReviewDraft(input: ReviewDraftInput): Promise<ReviewDraftRecord> {
  const directory = getStoreDirectory();
  const bookId = safeBookId(input.bookId);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const filePath = path.join(directory, bookId + '.jsonl');
  const lockPath = filePath + '.lock';

  let lock;
  try {
    lock = await open(lockPath, 'wx', 0o600);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new Error('Review draft store is busy; retry after the active writer finishes');
    }
    throw error;
  }

  try {
    const previous = await readRecords(filePath);
    const revision = previous.filter((item) =>
      item.pageId === input.pageId && item.lineId === input.lineId
    ).length + 1;
    const record: ReviewDraftRecord = {
      ...input,
      id: randomUUID(),
      revision,
      createdAt: new Date().toISOString()
    };
    const file = await open(filePath, 'a', 0o600);
    try {
      await file.writeFile(JSON.stringify(record) + '\n', 'utf8');
      await file.sync();
    } finally {
      await file.close();
    }
    return record;
  } finally {
    await lock.close();
    // Only the process that successfully created this exclusive lock removes it.
    const { unlink } = await import('node:fs/promises');
    await unlink(lockPath).catch(() => undefined);
  }
}

export async function listReviewDrafts(bookId: string): Promise<ReviewDraftRecord[]> {
  const directory = getStoreDirectory();
  const safeId = safeBookId(bookId);
  return readRecords(path.join(directory, safeId + '.jsonl'));
}
