import PageContainer from '@/components/layout/page-container';
import { getAdminUsers } from '@/features/users/api/neon-data';
import UsersDirectory from '@/features/users/components/users-directory';

export const metadata = { title: 'مدیریت کاربران | دانوب' };
export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const users = await getAdminUsers();
  return <PageContainer pageTitle='مدیریت کاربران' pageDescription='حساب‌های مرکزی و نقش‌های تخصیص‌یافته در سامانه دانوب'><UsersDirectory users={users} /></PageContainer>;
}
