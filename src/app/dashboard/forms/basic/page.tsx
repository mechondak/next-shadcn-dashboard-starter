import { auth } from '@clerk/nextjs/server';
import PageContainer from '@/components/layout/page-container';
import DemoForm from '@/components/forms/demo-form';

export const metadata = { title: 'فرم پایه | دانوب' };

export default async function Page() {
  return <PageContainer pageTitle='فرم پایه' pageDescription='الگوی جامع فرم‌ها'><DemoForm /></PageContainer>;
}
