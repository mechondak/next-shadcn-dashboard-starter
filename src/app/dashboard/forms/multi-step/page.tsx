import PageContainer from '@/components/layout/page-container';
import FormsShowcasePage from '@/features/forms/components/forms-showcase-page';

export const metadata = { title: 'فرم چندمرحله‌ای | دانوب' };

export default function Page() {
  return <PageContainer pageTitle='فرم چندمرحله‌ای' pageDescription='الگوی فرم چندمرحله‌ای'><FormsShowcasePage /></PageContainer>;
}
