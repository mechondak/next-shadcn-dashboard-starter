import PageContainer from '@/components/layout/page-container';
import { getStudents } from '@/features/students/api/data';
import StudentsView from '@/features/students/components/students-view';

export const metadata = { title: 'دانش‌آموزان | دانوب' };
export const dynamic = 'force-dynamic';

export default async function StudentsPage() {
  const students = await getStudents();
  return (
    <PageContainer pageTitle='مدیریت دانش‌آموزان' pageDescription='پروفایل‌های آموزشی، وضعیت فعالیت و شواهد یادگیری'>
      <StudentsView students={students} />
    </PageContainer>
  );
}
