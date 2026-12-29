import 'server-only';

import { neon } from '@neondatabase/serverless';

export type CurriculumBookRow = {
  id: string;
  title: string;
  grade: number;
  academicYear: string;
  stage: string;
  track: string | null;
  processingStatus: string;
  verificationStatus: string;
  pageCount: number | null;
  fileSizeBytes: number;
  createdAt: string;
};

export async function getCurriculumBooks(): Promise<CurriculumBookRow[] | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;

  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT id, title, grade_level, academic_year, educational_stage,
        academic_track, processing_status, verification_status,
        page_count, file_size_bytes, created_at
      FROM danoob.curriculum_books
      ORDER BY created_at DESC
      LIMIT 100
    `;
    return rows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      grade: Number(row.grade_level),
      academicYear: String(row.academic_year),
      stage: String(row.educational_stage),
      track: row.academic_track ? String(row.academic_track) : null,
      processingStatus: String(row.processing_status),
      verificationStatus: String(row.verification_status),
      pageCount: row.page_count === null ? null : Number(row.page_count),
      fileSizeBytes: Number(row.file_size_bytes),
      createdAt: new Date(String(row.created_at)).toISOString()
    }));
  } catch (error) {
    console.error('[danoob:curriculum] Failed to load curriculum books', error);
    return null;
  }
}
