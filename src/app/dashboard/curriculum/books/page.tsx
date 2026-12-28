import PageContainer from '@/components/layout/page-container';
import { getCurriculumBooks } from '@/features/curriculum/api/data';
import CurriculumBooksView from '@/features/curriculum/components/curriculum-books-view';

export const metadata = { title: 'کتاب‌های درسی | دانوب' };
export const dynamic = 'force-dynamic';

export default async function CurriculumBooksPage() {
  const books = await getCurriculumBooks();
  return <PageContainer pageTitle='کتاب‌های درسی' pageDescription='مدیریت منابع رسمی، پردازش اسناد و اعتبارسنجی محتوای آموزشی'><CurriculumBooksView books={books} /></PageContainer>;
}
