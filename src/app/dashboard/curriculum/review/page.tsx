import PageContainer from '@/components/layout/page-container';
import { getCurriculumReviewQueue } from '@/features/operations/api/data';
import { CurriculumReviewQueue } from '@/features/operations/components/operations-queues';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'بازبینی محتوای آموزشی | دانوب' };

export default async function CurriculumReviewPage() {
  const chunks = await getCurriculumReviewQueue();
  return <PageContainer pageTitle='بازبینی محتوای آموزشی' pageDescription='کنترل انسانی متن استخراج‌شده از کتاب‌های درسی پیش از استفاده در آموزش'><CurriculumReviewQueue chunks={chunks} /></PageContainer>;
}
