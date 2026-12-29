import PageContainer from '@/components/layout/page-container';

export default function ExclusiveView() {
  return (
    <PageContainer pageTitle='قابلیت‌های ویژه' pageDescription='بخش‌های ویژه مدیریتی دانوب'>
      <section className='rounded-2xl border bg-card p-6 sm:p-8' dir='rtl'>
        <h2 className='text-lg font-semibold'>این بخش هنوز تعریف نشده است</h2>
        <p className='text-muted-foreground mt-2 text-sm leading-7'>صفحه اختصاصی پلن Pro مربوط به قالب اولیه بود و تا زمان تعریف سطوح اشتراک دانوب در دسترس نیست.</p>
      </section>
    </PageContainer>
  );
}