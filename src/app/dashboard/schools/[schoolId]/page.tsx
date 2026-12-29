import { notFound } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { getSchoolDetail } from '@/features/schools/api/data';
import SchoolDetailView from '@/features/schools/components/school-detail-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'جزئیات مدرسه | دانوب' };

export default async function SchoolDetailPage({ params }: { params: Promise<{ schoolId: string }> }) {
  const { schoolId } = await params;
  const school = await getSchoolDetail(schoolId);
  if (!school) notFound();
  return <PageContainer pageTitle={school.name} pageDescription='شعب، سال‌های تحصیلی و کلاس‌های این مدرسه'><SchoolDetailView school={school} /></PageContainer>;
}
