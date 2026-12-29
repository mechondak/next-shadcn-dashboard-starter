import 'server-only';

import { neon } from '@neondatabase/serverless';

export type EnrollmentRequestRow = {
  id: string; displayName: string; grade: number; status: string; requestedAt: string;
  reviewNote: string | null; schoolName: string; academicYear: string; classroomName: string | null;
  applicantName: string;
};
export type SafetyCaseRow = {
  id: string; severity: string; category: string; status: string; summary: string;
  createdAt: string; resolutionNote: string | null; studentName: string; grade: number;
};
export type CurriculumReviewRow = {
  chunkId: string; bookId: string; bookTitle: string; academicYear: string; grade: number;
  pageStart: number; pageEnd: number; chapterTitle: string | null; lessonTitle: string | null;
  sectionTitle: string | null; contentType: string; contentText: string; estimatedTokens: number | null;
  reviewStatus: string; createdAt: string;
};

function getSql() {
  const connectionString = process.env.DANOO_DATABASE_URL;
  return connectionString ? neon(connectionString) : null;
}

export async function getEnrollmentRequests(): Promise<EnrollmentRequestRow[] | null> {
  const sql = getSql(); if (!sql) return null;
  try {
    const rows = await sql`
      SELECT r.id, r.display_name, r.grade_level, r.status, r.requested_at, r.review_note,
        s.name AS school_name, y.label AS academic_year, c.section_name AS classroom_name,
        u.display_name AS applicant_name
      FROM danoob.enrollment_requests r
      JOIN danoob.schools s ON s.id = r.school_id
      JOIN danoob.academic_years y ON y.id = r.academic_year_id
      JOIN danoob.app_users u ON u.id = r.applicant_user_id
      LEFT JOIN danoob.enrollment_codes ec ON ec.id = r.enrollment_code_id
      LEFT JOIN danoob.classrooms c ON c.id = ec.classroom_id
      ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.requested_at DESC
      LIMIT 250
    `;
    return rows.map((r) => ({ id: String(r.id), displayName: String(r.display_name), grade: Number(r.grade_level),
      status: String(r.status), requestedAt: new Date(String(r.requested_at)).toISOString(),
      reviewNote: r.review_note ? String(r.review_note) : null, schoolName: String(r.school_name),
      academicYear: String(r.academic_year), classroomName: r.classroom_name ? String(r.classroom_name) : null,
      applicantName: String(r.applicant_name) }));
  } catch (error) { console.error('[danoob:operations] Enrollment queue failed', error); return null; }
}

export async function getSafetyCases(): Promise<SafetyCaseRow[] | null> {
  const sql = getSql(); if (!sql) return null;
  try {
    const rows = await sql`
      SELECT c.id, c.severity, c.category, c.status, c.summary, c.created_at, c.resolution_note,
        s.display_name AS student_name, s.official_grade
      FROM danoob.safety_cases c JOIN danoob.students s ON s.id = c.student_id
      ORDER BY CASE c.severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
        c.created_at DESC LIMIT 200
    `;
    return rows.map((r) => ({ id: String(r.id), severity: String(r.severity), category: String(r.category),
      status: String(r.status), summary: String(r.summary), createdAt: new Date(String(r.created_at)).toISOString(),
      resolutionNote: r.resolution_note ? String(r.resolution_note) : null,
      studentName: String(r.student_name), grade: Number(r.official_grade) }));
  } catch (error) { console.error('[danoob:operations] Safety queue failed', error); return null; }
}

export async function getCurriculumReviewQueue(): Promise<CurriculumReviewRow[] | null> {
  const sql = getSql(); if (!sql) return null;
  try {
    const rows = await sql`
      SELECT chunk_id, book_id, book_title, academic_year, grade_level, page_start, page_end,
        chapter_title, lesson_title, section_title, content_type, content_text, estimated_tokens,
        review_status, created_at
      FROM danoob.curriculum_review_queue_view
      ORDER BY created_at ASC LIMIT 100
    `;
    return rows.map((r) => ({ chunkId: String(r.chunk_id), bookId: String(r.book_id), bookTitle: String(r.book_title),
      academicYear: String(r.academic_year), grade: Number(r.grade_level), pageStart: Number(r.page_start),
      pageEnd: Number(r.page_end), chapterTitle: r.chapter_title ? String(r.chapter_title) : null,
      lessonTitle: r.lesson_title ? String(r.lesson_title) : null, sectionTitle: r.section_title ? String(r.section_title) : null,
      contentType: String(r.content_type), contentText: String(r.content_text),
      estimatedTokens: r.estimated_tokens === null ? null : Number(r.estimated_tokens),
      reviewStatus: String(r.review_status), createdAt: new Date(String(r.created_at)).toISOString() }));
  } catch (error) { console.error('[danoob:operations] Curriculum review queue failed', error); return null; }
}

export type ProcessingJobRow = {
  id: string; bookId: string; title: string; grade: number; academicYear: string;
  status: string; stage: string; attempts: number; maxAttempts: number;
  errorCode: string | null; errorMessage: string | null; createdAt: string;
};

export async function getCurriculumProcessingJobs(): Promise<ProcessingJobRow[] | null> {
  const sql = getSql(); if (!sql) return null;
  try {
    const rows = await sql`
      SELECT j.id, j.book_id, j.status, j.stage, j.attempt_count, j.max_attempts,
        j.error_code, j.error_message, j.created_at, b.title, b.grade_level, b.academic_year
      FROM danoob.curriculum_processing_jobs j
      JOIN danoob.curriculum_books b ON b.id = j.book_id
      ORDER BY CASE j.status WHEN 'failed' THEN 0 WHEN 'running' THEN 1 WHEN 'queued' THEN 2 ELSE 3 END,
        j.created_at DESC LIMIT 100
    `;
    return rows.map((r) => ({ id: String(r.id), bookId: String(r.book_id), title: String(r.title),
      grade: Number(r.grade_level), academicYear: String(r.academic_year), status: String(r.status),
      stage: String(r.stage), attempts: Number(r.attempt_count), maxAttempts: Number(r.max_attempts),
      errorCode: r.error_code ? String(r.error_code) : null, errorMessage: r.error_message ? String(r.error_message) : null,
      createdAt: new Date(String(r.created_at)).toISOString() }));
  } catch (error) { console.error('[danoob:operations] Processing jobs failed', error); return null; }
}
