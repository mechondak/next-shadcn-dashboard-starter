import PageContainer from '@/components/layout/page-container';
import { getOverviewMetrics } from '@/features/overview/api/data';
import CustomizableDashboard from '@/features/overview/components/customizable-dashboard';

export const dynamic = 'force-dynamic';

export default async function OverViewLayout() {
  const metrics = await getOverviewMetrics();

  return (
    <PageContainer>
      <div className='flex min-w-0 flex-1 flex-col gap-5 sm:gap-6' dir='rtl'>
        <header className='flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-6'>
          <div className='min-w-0'>
            <span className='text-[10px] font-bold tracking-[0.14em] text-primary'>DANOOB · LEARNING INTELLIGENCE</span>
            <h1 className='mt-2 text-2xl font-black tracking-tight sm:text-3xl'>مرکز کنترل دانوب</h1>
            <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground'>نمایی خلوت از مهم‌ترین شاخص‌ها؛ چیدمان را مطابق نقش و نیازت تنظیم کن.</p>
          </div>
          <span className='rounded-xl border bg-muted/40 px-3 py-2 text-xs text-muted-foreground'>محیط توسعه · داده‌های آزمایشی</span>
        </header>
        <CustomizableDashboard metrics={metrics} />
      </div>
    </PageContainer>
  );
}
