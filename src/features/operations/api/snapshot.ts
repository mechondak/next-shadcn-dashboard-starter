import 'server-only';
import { neon } from '@neondatabase/serverless';

export type OperationsSnapshot = {
  pendingEnrollments: number;
  openSafetyCases: number;
  pendingCurriculumReviews: number;
  failedProcessingJobs: number;
};

export async function getOperationsSnapshot(): Promise<OperationsSnapshot | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;
  try {
    const sql = neon(connectionString);
    const [row] = await sql`
      SELECT
        (SELECT count(*)::int FROM danoob.enrollment_requests WHERE status = 'pending') AS pending_enrollments,
        (SELECT count(*)::int FROM danoob.safety_cases WHERE status NOT IN ('resolved', 'closed')) AS open_safety_cases,
        (SELECT count(*)::int FROM danoob.curriculum_content_chunks WHERE review_status = 'pending') AS pending_curriculum_reviews,
        (SELECT count(*)::int FROM danoob.curriculum_processing_jobs WHERE status = 'failed') AS failed_processing_jobs
    `;
    if (!row) return null;
    return {
      pendingEnrollments: Number(row.pending_enrollments ?? 0),
      openSafetyCases: Number(row.open_safety_cases ?? 0),
      pendingCurriculumReviews: Number(row.pending_curriculum_reviews ?? 0),
      failedProcessingJobs: Number(row.failed_processing_jobs ?? 0)
    };
  } catch (error) {
    console.error('[danoob:operations] Snapshot failed', error);
    return null;
  }
}
