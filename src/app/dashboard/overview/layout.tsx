import PageContainer from '@/components/layout/page-container';
import { getOverviewMetrics } from '@/features/overview/api/data';
import { OverviewMetricsSummary, OverviewModuleCards, OverviewVisuals } from '@/features/overview/components/overview-visuals';
import { getOperationsSnapshot } from '@/features/operations/api/snapshot';
import { OperationsSnapshot } from '@/features/operations/components/operations-snapshot';

export const dynamic = 'force-dynamic';

export default async function OverViewLayout() {
  const [metrics, operations] = await Promise.all([getOverviewMetrics(), getOperationsSnapshot()]);

  return (
    <PageContainer>
      <div className='flex min-w-0 flex-1 flex-col gap-5 sm:gap-6' dir='rtl'>
        <header className='relative isolate overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/[0.12] via-card to-card p-5 sm:p-7 lg:p-8'>
          <div className='pointer-events-none absolute -end-12 -top-24 -z-10 size-64 rounded-full bg-primary/15 blur-3xl' />
          <div className='pointer-events-none absolute -bottom-28 start-1/3 -z-10 size-64 rounded-full bg-chart-2/10 blur-3xl' />
          <div className='relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between'>
            <div className='max-w-3xl space-y-3'>
              <div className='inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-primary'>
                <span className='size-1.5 animate-pulse rounded-full bg-emerald-500' />
                DANOO B · LEARNING INTELLIGENCE
              </div>
              <h1 className='text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl'>مرکز کنترل دانوب</h1>
              <p className='max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base'>
                نمای یکپارچه زیرساخت یادگیری شخصی‌سازی‌شده؛ از محتوای رسمی و مهارت‌ها تا شناخت دانش‌آموز، ارزیابی و پایش پیشرفت.
              </p>
            </div>
            <div className='flex shrink-0 items-center gap-3 rounded-xl border bg-background/75 px-4 py-3 shadow-sm backdrop-blur'>
              <span className='flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><path d='M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7z'/><path d='m8.5 12 2.2 2.2 4.8-5'/></svg>
              </span>
              <div>
                <p className='text-xs text-muted-foreground'>محیط فعال</p>
                <p className='text-sm font-bold'>توسعه · غیرعملیاتی</p>
              </div>
            </div>
          </div>
        </header>

        <OperationsSnapshot snapshot={operations} />
        <OverviewMetricsSummary metrics={metrics} />
        <OverviewModuleCards metrics={metrics} />
        <OverviewVisuals metrics={metrics} />

        <section className='grid min-w-0 gap-3 md:grid-cols-2'>
          <article className='flex min-w-0 items-start gap-3 rounded-2xl border bg-card p-4 sm:p-5'>
            <span className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
              <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><rect x='4' y='10' width='16' height='11' rx='2'/><path d='M8 10V7a4 4 0 0 1 8 0v3'/></svg>
            </span>
            <div className='min-w-0'>
              <h2 className='text-sm font-semibold'>امنیت و دسترسی</h2>
              <p className='mt-1 text-xs leading-6 text-muted-foreground'>ورود مدیریت با Neon Auth و کنترل نقش مدیر در سمت سرور انجام می‌شود؛ ثبت‌نام عمومی در محیط توسعه غیرفعال است.</p>
            </div>
          </article>
          <article className='flex min-w-0 items-start gap-3 rounded-2xl border bg-card p-4 sm:p-5'>
            <span className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-chart-2/10 text-chart-2'>
              <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><ellipse cx='12' cy='5' rx='8' ry='3'/><path d='M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7'/></svg>
            </span>
            <div className='min-w-0'>
              <h2 className='text-sm font-semibold'>اتصال داده‌های عملیاتی</h2>
              <p className='mt-1 text-xs leading-6 text-muted-foreground'>شاخص‌های این صفحه از پایگاه توسعه خوانده می‌شوند. داده‌های دانش‌آموزی به‌صورت تجمیعی نمایش داده می‌شوند و اطلاعات هویتی در نمودارها افشا نمی‌شود.</p>
            </div>
          </article>
        </section>
      </div>
    </PageContainer>
  );
}
