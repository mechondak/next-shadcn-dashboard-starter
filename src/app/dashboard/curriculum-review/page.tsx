import { auth } from '@clerk/nextjs/server';
import PageContainer from '@/components/layout/page-container';
import ReviewWorkbench from '@/features/curriculum-review/components/review-workbench';
export const metadata = { title: 'Curriculum Review', robots: { index: false, follow: false } };
export default async function CurriculumReviewPage() {
  await auth.protect();
  return <PageContainer pageTitle='بازبینی کتاب' pageDescription='مقایسه متن موجود و دو موتور OCR، مشاهده تصویر منبع و ثبت پیش‌نویس بازبین'><ReviewWorkbench /></PageContainer>;
}
