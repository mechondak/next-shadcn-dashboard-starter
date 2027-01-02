import PageContainer from '@/components/layout/page-container';
import { getCurriculumReviewActor } from '@/lib/curriculum-review-access';
import { getAdminSession } from '@/lib/auth/server';
import { redirect } from 'next/navigation';
import CurriculumReviewWorkbenchLive from '@/features/curriculum-review/components/curriculum-review-workbench-live';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'بازبینی خصوصی کتاب | دانوب', robots: { index: false, follow: false } };

export default async function CurriculumReviewPage() {
  const session = await getAdminSession();
  if (!session) redirect('/auth/access-denied');
  const actor = await getCurriculumReviewActor();
  if (!actor) redirect('/auth/access-denied');

  return (
    <PageContainer
      pageTitle='بازبینی خصوصی کتاب'
      pageDescription='مشاهده کتاب‌های مجاز، تطبیق تصویر و متن، و ثبت نسخه‌های پیش‌نویس بدون تغییر محتوای اصلی'
    >
      <CurriculumReviewWorkbenchLive readOnly={actor.role === 'reviewer'} />
    </PageContainer>
  );
}
