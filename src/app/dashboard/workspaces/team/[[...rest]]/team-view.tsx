import PageContainer from '@/components/layout/page-container';

export default function TeamView() {
  return (
    <PageContainer pageTitle='اعضا و نقش‌ها' pageDescription='مدیریت دسترسی مدیران مدرسه، معلمان و پشتیبان‌های آموزشی'>
      <section className='rounded-2xl border bg-card p-6 sm:p-8' dir='rtl'>
        <div className='mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary'>
          <span className='text-lg font-bold'>د</span>
        </div>
        <h2 className='text-lg font-semibold'>مدیریت اعضای مدرسه</h2>
        <p className='text-muted-foreground mt-2 max-w-2xl text-sm leading-7'>
          این بخش به سامانه عضویت و نقش‌های مرکزی دانوب متصل خواهد شد. تا زمان تکمیل کنترل دسترسی مبتنی بر مدرسه، مدیریت اعضا از این صفحه فعال نیست.
        </p>
        <div className='mt-5 rounded-lg border border-dashed p-4 text-sm text-muted-foreground'>وضعیت: در دست توسعه — هیچ عضویت یا نقشی از این صفحه تغییر نمی‌کند.</div>
      </section>
    </PageContainer>
  );
}