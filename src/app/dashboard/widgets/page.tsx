import PageContainer from '@/components/layout/page-container';
import WidgetsManager from '@/features/widgets/components/widgets-manager';

export const metadata = { title: 'ویجت‌های صفحه اصلی | دانوب' };

export default function WidgetsPage() {
  return <PageContainer pageTitle='ویجت‌های صفحه اصلی' pageDescription='انتخاب و مدیریت شاخص‌هایی که در داشبورد می‌بینی'><WidgetsManager /></PageContainer>;
}
