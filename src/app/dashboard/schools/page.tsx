import PageContainer from '@/components/layout/page-container';
import { getSchools } from '@/features/schools/api/data';
import SchoolsView from '@/features/schools/components/schools-view';

export const metadata = { title: 'مدارس دانوب | مدیریت سازمانی' };
export const dynamic = 'force-dynamic';

export default async function SchoolsPage() {
  const schools = await getSchools();
  return <PageContainer pageTitle='مدارس دانوب' pageDescription='مدیریت مدارس، شعب و ساختار آموزشی سازمانی'><SchoolsView schools={schools} /></PageContainer>;
}
