import PageContainer from '@/components/layout/page-container';

export default function BillingView() {
  return (
    <PageContainer pageTitle='اشتراک و صورتحساب' pageDescription='مدیریت پلن‌ها و پرداخت‌های سامانه دانوب'>
      <section className='rounded-2xl border bg-card p-6 sm:p-8' dir='rtl'>
        <h2 className='text-lg font-semibold'>صورتحساب دانوب</h2>
        <p className='text-muted-foreground mt-2 max-w-2xl text-sm leading-7'>سامانه پرداخت و اشتراک هنوز برای محیط توسعه تعریف نشده است. اجزای نمایشی Billing قالب حذف شده‌اند تا هیچ پلن یا مبلغ ساختگی نمایش داده نشود.</p>
        <div className='mt-5 rounded-lg border border-dashed p-4 text-sm text-muted-foreground'>وضعیت: غیرفعال تا زمان تصمیم‌گیری درباره مدل تجاری و پرداخت.</div>
      </section>
    </PageContainer>
  );
}