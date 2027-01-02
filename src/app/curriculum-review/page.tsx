import PageContainer from '@/components/layout/page-container';
import { getCurriculumReviewActor } from '@/lib/curriculum-review-access';
import { redirect } from 'next/navigation';
import CurriculumReviewWorkbenchLive from '@/features/curriculum-review/components/curriculum-review-workbench-live';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'بازبینی خصوصی کتاب | دانوب', robots: { index: false, follow: false } };

/** Separate role-aware entry point: avoids granting supporters access to the admin dashboard shell. */
export default async function PrivateCurriculumReviewPage() {
  const actor = await getCurriculumReviewActor();
  if (!actor) redirect('/auth/access-denied');

  return (
    <PageContainer
      pageTitle='بازبینی خصوصی کتاب'
      pageDescription='دسترسی محدود براساس نقش و مالکیت کتاب؛ ثبت نسخه‌های پیش‌نویس بدون تغییر محتوای اصلی'
    >
      <CurriculumReviewWorkbenchLive readOnly={actor.role === 'reviewer'} />
    </PageContainer>
  );
}
