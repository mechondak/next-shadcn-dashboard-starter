'use client';

import { useMemo } from 'react';

const modules = [
  { title: 'محتوای درسی', detail: 'فضای ذخیره‌سازی خصوصی ایجاد شده؛ پردازش و ورود محتوا هنوز به پنل متصل نیست.', state: 'زیرساخت آماده', tone: 'info' },
  { title: 'نقشه مهارت‌ها', detail: 'ساختار مهارت‌ها وجود دارد؛ فعال‌سازی پس از تطبیق با کتاب رسمی و بازبینی انجام می‌شود.', state: 'نیازمند بازبینی', tone: 'warning' },
  { title: 'هویت دانش‌آموز', detail: 'هسته هویت مرکزی و مسیرهای دریافت زمینه دانش‌آموز در API توسعه موجود است.', state: 'API توسعه آماده', tone: 'success' },
  { title: 'شواهد و تسلط', detail: 'ثبت شواهد و به‌روزرسانی اولیه تسلط در API پیاده‌سازی شده؛ اتصال رابط مدیریت باقی مانده است.', state: 'API توسعه آماده', tone: 'success' }
] as const;

const flow = [
  { title: 'محتوای رسمی', caption: 'کتاب و منبع', status: 'در انتظار اتصال' },
  { title: 'مهارت‌ها', caption: 'استخراج و بازبینی', status: 'پیش‌نویس' },
  { title: 'شناخت دانش‌آموز', caption: 'پروفایل و سطح', status: 'هسته API' },
  { title: 'مسیر یادگیری', caption: 'برنامه شخصی', status: 'مرحله بعد' },
  { title: 'شواهد یادگیری', caption: 'تمرین و ارزیابی', status: 'هسته API' },
  { title: 'گزارش پیشرفت', caption: 'معلم و خانواده', status: 'مرحله بعد' }
] as const;

function TrendPlaceholder() {
  const grid = useMemo(() => Array.from({ length: 5 }, (_, index) => index), []);
  return (
    <section className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h2 className='font-semibold'>روند یادگیری دانش‌آموزان</h2>
          <p className='mt-1 text-xs leading-6 text-muted-foreground'>نمودار واقعی پس از اتصال داده‌های ارزیابی و شواهد یادگیری فعال می‌شود.</p>
        </div>
        <span className='rounded-full border border-dashed px-3 py-1 text-[11px] text-muted-foreground'>در انتظار داده واقعی</span>
      </div>
      <div className='relative mt-5 h-44 w-full overflow-hidden rounded-xl bg-muted/20 sm:h-52' role='img' aria-label='نمودار روند یادگیری؛ هنوز داده عملیاتی برای نمایش وجود ندارد'>
        <svg viewBox='0 0 720 210' preserveAspectRatio='none' className='h-full w-full'>
          {grid.map((line) => <line key={line} x1='0' x2='720' y1={18 + line * 42} y2={18 + line * 42} stroke='currentColor' opacity='.12' strokeDasharray='4 6' />)}
          <line x1='0' x2='720' y1='194' y2='194' stroke='currentColor' opacity='.2' />
          <path d='M0 154 C70 145 95 164 150 136 S245 132 300 112 S390 128 445 91 S545 101 600 66 S670 78 720 40' fill='none' stroke='currentColor' opacity='.12' strokeWidth='3' strokeDasharray='7 9' />
        </svg>
        <div className='absolute inset-0 flex flex-col items-center justify-center bg-background/65 text-center backdrop-blur-[2px]'>
          <span className='flex size-10 items-center justify-center rounded-full border bg-card text-primary'>
            <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><path d='M3 3v18h18'/><path d='m7 14 4-4 3 3 6-7'/></svg>
          </span>
          <p className='mt-2 text-sm font-semibold'>هنوز داده‌ای برای ترسیم وجود ندارد</p>
          <p className='mt-1 max-w-xs text-xs leading-5 text-muted-foreground'>به‌محض اتصال ارزیابی‌ها، روند تسلط و پیشرفت به‌صورت خودکار نمایش داده می‌شود.</p>
        </div>
      </div>
      <div className='mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-muted-foreground'>
        <span className='flex items-center gap-2'><i className='size-2 rounded-full bg-primary' /> تسلط بر مهارت‌ها</span>
        <span className='flex items-center gap-2'><i className='size-2 rounded-full bg-chart-2' /> شواهد ارزیابی</span>
        <span className='flex items-center gap-2'><i className='size-2 rounded-full bg-chart-3' /> مرورهای دوره‌ای</span>
      </div>
    </section>
  );
}

function LearningFlow() {
  return (
    <section className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'>
      <div>
        <h2 className='font-semibold'>چرخه هوشمند یادگیری دانوب</h2>
        <p className='mt-1 text-xs leading-6 text-muted-foreground'>نمای کلی از اجزای مسیر آموزشی؛ وضعیت هر مرحله شفاف و قابل پیگیری است.</p>
      </div>
      <div className='mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3'>
        {flow.map((step, index) => (
          <article key={step.title} className='relative flex min-w-0 items-start gap-3 rounded-xl bg-muted/35 p-3 transition-colors hover:bg-muted/60'>
            <span className='flex size-9 shrink-0 items-center justify-center rounded-xl border bg-background text-sm font-bold tabular-nums text-primary'>{String(index + 1).padStart(2, '0')}</span>
            <div className='min-w-0 flex-1'>
              <h3 className='text-sm font-semibold'>{step.title}</h3>
              <p className='mt-0.5 text-xs text-muted-foreground'>{step.caption}</p>
              <span className='mt-2 inline-flex rounded-full border bg-background px-2 py-1 text-[10px] text-muted-foreground'>{step.status}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function OverviewVisuals() {
  return (
    <div className='grid min-w-0 gap-4 xl:grid-cols-5'>
      <div className='xl:col-span-3'><TrendPlaceholder /></div>
      <div className='xl:col-span-2'><LearningFlow /></div>
    </div>
  );
}

export function OverviewModuleCards() {
  return (
    <section className='space-y-3'>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div>
          <h2 className='text-base font-semibold'>وضعیت زیرساخت‌های آموزشی</h2>
          <p className='mt-1 text-xs text-muted-foreground'>وضعیت واقعی قابلیت‌ها؛ موارد متصل‌نشده به‌عنوان آماده نمایش داده نمی‌شوند.</p>
        </div>
        <span className='rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground'>محیط توسعه</span>
      </div>
      <div className='grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4'>
        {modules.map((module, index) => (
          <article key={module.title} className='group relative min-w-0 overflow-hidden rounded-2xl border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg'>
            <div className='absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/70 via-primary/25 to-transparent' />
            <div className='flex items-center justify-between gap-2'>
              <span className='flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                {index === 0 ? <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><path d='M5 3h10l4 4v14H5z'/><path d='M14 3v5h5M8 13h8M8 17h8'/></svg> : index === 1 ? <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><circle cx='12' cy='5' r='2'/><circle cx='5' cy='18' r='2'/><circle cx='19' cy='18' r='2'/><path d='M12 7v5M12 12 5 16M12 12l7 4'/></svg> : index === 2 ? <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><circle cx='12' cy='8' r='4'/><path d='M4 21a8 8 0 0 1 16 0'/></svg> : <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><path d='M4 19V5M4 19h17'/><path d='m7 15 4-4 3 3 6-7'/></svg>}
              </span>
              <span className={'rounded-full border px-2.5 py-1 text-[10px] ' + (module.tone === 'success' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : module.tone === 'warning' ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300' : 'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300')}>{module.state}</span>
            </div>
            <h3 className='mt-4 font-semibold'>{module.title}</h3>
            <p className='mt-2 text-xs leading-6 text-muted-foreground'>{module.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
