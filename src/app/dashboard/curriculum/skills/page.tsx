import PageContainer from '@/components/layout/page-container';
import { getSkills } from '@/features/curriculum/api/skills-data';
import SkillsView from '@/features/curriculum/components/skills-view';

export const metadata = { title: 'بانک مهارت‌ها | دانوب' };
export const dynamic = 'force-dynamic';

export default async function SkillsPage() {
  const skills = await getSkills();
  return <PageContainer pageTitle='بانک مهارت‌ها' pageDescription='مدیریت مهارت‌ها، سرفصل‌ها و وضعیت بازبینی آموزشی'><SkillsView skills={skills} /></PageContainer>;
}
