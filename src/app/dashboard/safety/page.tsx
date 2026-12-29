import PageContainer from '@/components/layout/page-container';
import { getSafetyCases } from '@/features/operations/api/data';
import { SafetyQueue } from '@/features/operations/components/operations-queues';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'نظارت و پیگیری محرمانه | دانوب' };

export default async function SafetyPage() {
  const cases = await getSafetyCases();
  return <PageContainer pageTitle='نظارت و پیگیری محرمانه' pageDescription='مدیریت هشدارهای نیازمند توجه انسانی و ثبت روند رسیدگی'><SafetyQueue cases={cases} /></PageContainer>;
}
