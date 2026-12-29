import PageContainer from '@/components/layout/page-container';
import { getEnrollmentRequests } from '@/features/operations/api/data';
import { EnrollmentQueue } from '@/features/operations/components/operations-queues';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'درخواست‌های ثبت‌نام | دانوب' };

export default async function EnrollmentRequestsPage() {
  const requests = await getEnrollmentRequests();
  return <PageContainer pageTitle='درخواست‌های ثبت‌نام' pageDescription='بررسی و تأیید امن عضویت دانش‌آموزان در مدرسه و کلاس'><EnrollmentQueue requests={requests} /></PageContainer>;
}
