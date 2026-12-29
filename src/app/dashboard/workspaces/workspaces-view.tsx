import PageContainer from '@/components/layout/page-container';

export default function WorkspacesView() {
  return (
    <PageContainer pageTitle='مدارس دانوب' pageDescription='مدیریت مدارس، ساختارهای آموزشی و ارتباط اعضا'>
      <section className='rounded-2xl border bg-card p-6 sm:p-8' dir='rtl'>
        <div className='mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary'>
          <span className='text-lg font-bold'>د</span>
        </div>
        <h2 className='text-lg font-semibold'>ساختار مدارس</h2>
        <p className='text-muted-foreground mt-2 max-w-2xl text-sm leading-7'>
          این بخش به جداول مدارس و عضویت‌های سازمانی دانوب متصل می‌شود تا هر مدرسه فضای مدیریتی و دسترسی مستقل داشته باشد.
        </p>
        <div className='mt-5 rounded-lg border border-dashed p-4 text-sm text-muted-foreground'>وضعیت: در دست توسعه — داده‌های مدرسه در این صفحه هنوز بارگذاری یا ویرایش نمی‌شوند.</div>
      </section>
    </PageContainer>
  );
}