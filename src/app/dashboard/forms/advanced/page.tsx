import PageContainer from '@/components/layout/page-container';
import AdvancedFormPatterns from '@/features/forms/components/advanced-form-patterns';
export const metadata = { title: 'الگوهای پیشرفته فرم | دانوب' };
export default function Page() {
  return <PageContainer pageTitle='الگوهای پیشرفته فرم' pageDescription='اعتبارسنجی، ردیف‌های پویا و فیلدهای مرتبط'><AdvancedFormPatterns /></PageContainer>;
}