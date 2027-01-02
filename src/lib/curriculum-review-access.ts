import 'server-only';

import { neon } from '@neondatabase/serverless';
import { auth } from '@/lib/auth/server';

export type CurriculumReviewActor = {
  userId: string;
  displayName: string;
  email: string | null;
  role: 'admin' | 'supporter' | 'reviewer';
  appUserId: string | null;
  isAdmin: boolean;
};

export type CurriculumBookRecord = {
  id: string;
  title: string;
  grade_level: number;
  academic_year: string;
  original_filename: string;
  storage_bucket: string;
  storage_object_key: string;
  sha256: string;
  page_count: number | null;
  processing_status: string;
  verification_status: string;
  uploaded_by: string | null;
  created_at: string;
};

export function getCurriculumReviewSql() {
  const connectionString = process.env.CURRICULUM_REVIEW_READONLY_DATABASE_URL;
  if (!connectionString) {
    throw new Error('CURRICULUM_REVIEW_READONLY_DATABASE_URL is not configured');
  }
  return neon(connectionString);
}

/** Admins can review all books. Supporters can review only books they uploaded.
 * Ownership is deliberately tied to curriculum_books.uploaded_by because the
 * current curriculum_books schema has no school_id ownership column.
 */
export async function getCurriculumReviewActor(): Promise<CurriculumReviewActor | null> {
  const { data: session } = await auth.getSession();
  if (!session?.user) return null;

  const user = session.user as typeof session.user & { id: string; role?: string; name?: string | null; email?: string | null; emailVerified?: boolean };
  // A scoped review subject never falls through to the wider admin/supporter path,
  // even when its grant has been revoked. This grant is usable only on DEV Preview.
  const sql = getCurriculumReviewSql();
  const scope = await sql`
    SELECT EXISTS(SELECT 1 FROM danoob.curriculum_review_grants g WHERE g.identity_subject = ${user.id}) AS restricted,
      EXISTS(SELECT 1 FROM danoob.curriculum_review_grants g WHERE g.identity_subject = ${user.id} AND g.revoked_at IS NULL) AS active
  `;
  if (scope[0]?.restricted) {
    if (!scope[0].active || user.emailVerified !== true ||
        process.env.VERCEL_ENV !== 'preview' ||
        process.env.VERCEL_GIT_COMMIT_REF !== 'danoob-foundation') return null;
    return {
      userId: user.id, displayName: user.name || user.email || 'بازبین کتاب',
      email: user.email ?? null, role: 'reviewer', appUserId: null, isAdmin: false
    };
  }
  if (user.role === 'admin') {
    return {
      userId: user.id,
      displayName: user.name || user.email || 'مدیر دانوب',
      email: user.email ?? null,
      role: 'admin',
      appUserId: null,
      isAdmin: true
    };
  }

  const rows = await sql`
    SELECT au.id
    FROM danoob.app_users au
    JOIN danoob.school_memberships sm ON sm.user_id = au.id
    WHERE au.identity_provider = 'neon_auth'
      AND au.identity_subject = ${user.id}
      AND au.status = 'active'
      AND sm.status = 'active'
      AND sm.role = 'supporter'
    ORDER BY sm.created_at ASC
    LIMIT 1
  `;

  if (!rows[0]?.id) return null;
  return {
    userId: user.id,
    displayName: user.name || user.email || 'پشتیبان مدرسه',
    email: user.email ?? null,
    role: 'supporter',
    appUserId: String(rows[0].id),
    isAdmin: false
  };
}

export async function getAuthorizedCurriculumBook(
  actor: CurriculumReviewActor,
  bookId: string
): Promise<CurriculumBookRecord | null> {
  const sql = getCurriculumReviewSql();
  const rows = await sql`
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
    LIMIT 1
  `;
  return (rows[0] as CurriculumBookRecord | undefined) ?? null;
}
