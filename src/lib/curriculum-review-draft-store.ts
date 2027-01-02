import 'server-only';

import { randomUUID } from 'node:crypto';
import { mkdir, open, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { canonicalUuid, canonicalSha, REVIEW_PIPELINE_VERSION, validReviewStatus } from './curriculum-review-integrity';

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

function storePath(directory: string, bookId: string, sha: string, version: string) {
  const book = canonicalUuid(bookId);
  const fingerprint = canonicalSha(sha);
  if (version !== REVIEW_PIPELINE_VERSION) throw new Error('Unsupported review version');
  return { filePath: path.join(directory, book + '.' + fingerprint + '.' + version + '.jsonl'), legacy: path.join(directory,book+'.jsonl'), book, fingerprint };
}
async function rejectLegacy(legacy:string) {
  try { await lstat(legacy); }
  catch(error) { if ((error as NodeJS.ErrnoException).code==='ENOENT') return; throw error; }
  // Never reinterpret possibly mixed/forged old evidence or replace old history.
  throw new Error('Legacy review history requires explicit integrity migration');
}
function validateInput(input: ReviewDraftInput) {
  if (canonicalUuid(input.bookId)!==input.bookId || canonicalUuid(input.pageId)!==input.pageId
      || canonicalSha(input.sourceSha256)!==input.sourceSha256 || input.pipelineVersion!==REVIEW_PIPELINE_VERSION
      || !Number.isSafeInteger(input.pageNumber) || input.pageNumber<1 || input.lineId!==null
      || !validReviewStatus(input.status) || !['admin','supporter'].includes(input.actorRole)
      || typeof input.actorUserId!=='string' || !input.actorUserId || input.actorUserId.length>256
      || [input.sourceText,input.pgText,input.ketabText,input.draftText].some(x=>typeof x!=='string'||x.length>50000)
      || typeof input.note!=='string' || input.note.length>2000) throw new Error('Invalid review record');
}
async function readRecords(filePath: string, book:string,sha:string): Promise<ReviewDraftRecord[]> {
  try {
    const content = await readFile(filePath, 'utf8');
    const records=content.split('\n').filter(Boolean).map((line) => JSON.parse(line) as ReviewDraftRecord);
    const ids=new Set<string>(), revisions=new Map<string,number>();
    for (const record of records) {
      validateInput(record);
      const next=(revisions.get(record.pageId)??0)+1;
      if (record.bookId!==book || record.sourceSha256!==sha || !record.id || ids.has(record.id) ||
          !Number.isFinite(Date.parse(record.createdAt)) || record.revision!==next)
        throw new Error('Inconsistent draft history');
      canonicalUuid(record.id);ids.add(record.id);revisions.set(record.pageId,next);
    }
    return records;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

/** Append-only, private local test store. It never writes to Neon or object storage. */
export async function appendReviewDraft(input: ReviewDraftInput): Promise<ReviewDraftRecord> {
  const directory = getStoreDirectory();
  validateInput(input);
  const scope=storePath(directory,input.bookId,input.sourceSha256,input.pipelineVersion);
  await rejectLegacy(scope.legacy);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const {filePath,book,fingerprint}=scope;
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
    const previous = await readRecords(filePath,book,fingerprint);
    const revision = previous.filter((item) =>
      item.pageId === input.pageId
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

export async function listReviewDrafts(bookId: string, sha:string): Promise<ReviewDraftRecord[]> {
  const directory=getStoreDirectory();
  const scope=storePath(directory,bookId,sha,REVIEW_PIPELINE_VERSION);
  await rejectLegacy(scope.legacy);
  return readRecords(scope.filePath,scope.book,scope.fingerprint);
}

