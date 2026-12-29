import PageContainer from '@/components/layout/page-container';
import SheetFormDemo from '@/features/forms/components/sheet-form-demo';

export const metadata = { title: 'فرم‌های پنجره‌ای | دانوب' };

export default function Page() {
  return <PageContainer pageTitle='فرم‌های پنجره‌ای' pageDescription='الگوهای فرم در پنجره و دیالوگ'><SheetFormDemo /></PageContainer>;
}