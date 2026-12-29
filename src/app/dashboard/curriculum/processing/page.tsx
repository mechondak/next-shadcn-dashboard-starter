import PageContainer from '@/components/layout/page-container';
import { getCurriculumProcessingJobs } from '@/features/operations/api/data';
import { ProcessingJobsQueue } from '@/features/operations/components/operations-queues';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'صف پردازش کتاب‌ها | دانوب' };

export default async function CurriculumProcessingPage() {
  const jobs = await getCurriculumProcessingJobs();
  return <PageContainer pageTitle='صف پردازش کتاب‌ها' pageDescription='پایش وضعیت تبدیل منابع PDF به محتوای آماده بازبینی'><ProcessingJobsQueue jobs={jobs} /></PageContainer>;
}
