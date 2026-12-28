import PageContainer from '@/components/layout/page-container';

export const metadata = { title: 'مدیریت کاربران | دانوب' };

export default function UsersPage() {
  return (
    <PageContainer pageTitle='مدیریت کاربران' pageDescription='حساب‌های مدیریتی و دسترسی‌های سامانه دانوب'>
      <section className='rounded-2xl border bg-card p-6 sm:p-8' dir='rtl'>
        <div className='mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary'><span className='text-lg font-bold'>د</span></div>
        <h2 className='text-lg font-semibold'>مدیریت حساب‌های مرکزی</h2>
        <p className='text-muted-foreground mt-2 max-w-2xl text-sm leading-7'>
          این صفحه به جدول‌های app_users و user_identities و نقش‌های Neon Auth متصل خواهد شد. فهرست نمونه قالب حذف شده تا اطلاعات آزمایشی با کاربران واقعی اشتباه نشود.
        </p>
        <div className='mt-5 rounded-lg border border-dashed p-4 text-sm text-muted-foreground'>وضعیت: در دست توسعه — عملیات ساخت، ویرایش و تعلیق حساب از این صفحه هنوز فعال نیست.</div>
      </section>
    </PageContainer>
  );
}