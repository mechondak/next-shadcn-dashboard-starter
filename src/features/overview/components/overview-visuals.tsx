'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { OverviewMetrics } from '@/features/overview/api/data';

const number = new Intl.NumberFormat('fa-IR');

const flow = [
  { title: 'محتوای رسمی', caption: 'کتاب و منبع', status: 'مدیریت مخزن' },
  { title: 'مهارت‌ها', caption: 'استخراج و بازبینی', status: 'تأیید آموزشی' },
  { title: 'شناخت دانش‌آموز', caption: 'پروفایل و سطح', status: 'هویت مرکزی' },
  { title: 'مسیر یادگیری', caption: 'برنامه شخصی', status: 'توسعه بعدی' },
  { title: 'شواهد یادگیری', caption: 'تمرین و ارزیابی', status: 'ثبت شواهد' },
  { title: 'گزارش پیشرفت', caption: 'معلم و خانواده', status: 'توسعه بعدی' }
] as const;

function MetricCard({ label, value, hint, icon, accent }: { label: string; value: number | null; hint: string; icon: string; accent: string }) {
  return (
    <article className='relative min-w-0 overflow-hidden rounded-2xl border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg'>
      <div className={'absolute inset-x-0 top-0 h-1 bg-gradient-to-l ' + accent} />
      <div className='flex items-center justify-between gap-3'>
        <span className='text-xs font-medium text-muted-foreground'>{label}</span>
        <span className='flex size-9 items-center justify-center rounded-xl bg-muted text-base'>{icon}</span>
      </div>
      <p className='mt-3 text-2xl font-black tabular-nums tracking-tight sm:text-3xl'>{value === null ? '—' : number.format(value)}</p>
      <p className='mt-1 text-[11px] leading-5 text-muted-foreground'>{hint}</p>
    </article>
  );
}

function MetricsSummary({ metrics }: { metrics: OverviewMetrics | null }) {
  const cards = [
    { label: 'مدارس فعال', value: metrics ? metrics.totalSchools : null, hint: 'مدارس ثبت‌شده در ساختار سازمانی', icon: '⌂', accent: 'from-chart-1/70 to-transparent' },
    { label: 'شعب فعال', value: metrics ? metrics.totalBranches : null, hint: 'شعب زیرمجموعه مدارس', icon: '⌘', accent: 'from-chart-2/70 to-transparent' },
    { label: 'کلاس‌های فعال', value: metrics ? metrics.totalClassrooms : null, hint: 'کلاس‌های دارای وضعیت فعال', icon: '▦', accent: 'from-chart-3/70 to-transparent' },
    { label: 'معلمان فعال', value: metrics ? metrics.totalTeachers : null, hint: 'عضویت فعال در مدارس', icon: '♙', accent: 'from-chart-4/70 to-transparent' },
    { label: 'دانش‌آموزان فعال', value: metrics ? metrics.totalStudents : null, hint: 'پروفایل فعال در پایگاه دانوب', icon: '◉', accent: 'from-chart-1/70 to-transparent' },
    { label: 'کتاب‌های درسی', value: metrics ? metrics.totalBooks : null, hint: 'منابع ثبت‌شده در مخزن', icon: '▤', accent: 'from-chart-2/70 to-transparent' },
    { label: 'مهارت‌های آموزشی', value: metrics ? metrics.totalSkills : null, hint: metrics ? metrics.activeSkills + ' مهارت فعال · ' + metrics.draftSkills + ' پیش‌نویس' : 'اتصال داده برقرار نیست', icon: '⌘', accent: 'from-chart-3/70 to-transparent' },
    { label: 'شواهد یادگیری', value: metrics ? metrics.evidenceCount : null, hint: 'ثبت‌شده از تمرین و ارزیابی', icon: '↗', accent: 'from-chart-4/70 to-transparent' }
  ];
  return (
    <section className='grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4'>
      {cards.map((card) => <MetricCard key={card.label} {...card} />)}
    </section>
  );
}

function TrendChart({ metrics }: { metrics: OverviewMetrics | null }) {
  const data = metrics?.evidenceTrend ?? [];
  const hasEvidence = (metrics?.evidenceCount ?? 0) > 0 && data.some((item) => item.count > 0);
  const max = Math.max(1, ...data.map((item) => item.count));
  const points = data.map((item, index) => {
    const x = data.length <= 1 ? 360 : 28 + (index * 664) / (data.length - 1);
    const y = 178 - (item.count / max) * 138;
    return { ...item, x, y };
  });
  const line = points.map((point) => point.x + ',' + point.y).join(' ');

  return (
    <section className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h2 className='font-semibold'>روند شواهد یادگیری</h2>
          <p className='mt-1 text-xs leading-6 text-muted-foreground'>تعداد شواهد ثبت‌شده در شش ماه اخیر؛ بر اساس داده مستقیم پایگاه.</p>
        </div>
        <span className='rounded-full border border-dashed px-3 py-1 text-[11px] text-muted-foreground'>{!metrics ? 'اتصال داده برقرار نیست' : hasEvidence ? 'داده واقعی' : 'در انتظار ثبت شواهد'}</span>
      </div>
      <div className='relative mt-5 h-44 w-full overflow-hidden rounded-xl bg-muted/20 sm:h-52' role='img' aria-label='نمودار تعداد شواهد یادگیری در شش ماه اخیر'>
        <svg viewBox='0 0 720 210' preserveAspectRatio='none' className='h-full w-full'>
          {[0, 1, 2, 3, 4].map((lineIndex) => <line key={lineIndex} x1='0' x2='720' y1={20 + lineIndex * 42} y2={20 + lineIndex * 42} stroke='currentColor' opacity='.12' strokeDasharray='4 6' />)}
          {hasEvidence && <><polygon points={'28,194 ' + line + ' 692,194'} fill='var(--chart-1)' opacity='.12' /><polyline points={line} fill='none' stroke='var(--chart-1)' strokeWidth='3.5' strokeLinecap='round' strokeLinejoin='round' />{points.map((point) => <circle key={point.month} cx={point.x} cy={point.y} r='4.5' fill='var(--chart-1)' stroke='var(--card)' strokeWidth='2' />)}</>}
        </svg>
        {!hasEvidence && (
          <div className='absolute inset-0 flex flex-col items-center justify-center bg-background/65 px-4 text-center backdrop-blur-[2px]'>
            <span className='flex size-10 items-center justify-center rounded-full border bg-card text-primary'>
              <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><path d='M3 3v18h18'/><path d='m7 14 4-4 3 3 6-7'/></svg>
            </span>
            <p className='mt-2 text-sm font-semibold'>{metrics ? 'هنوز شواهدی ثبت نشده است' : 'داده‌ها در دسترس نیستند'}</p>
            <p className='mt-1 max-w-xs text-xs leading-5 text-muted-foreground'>{metrics ? 'پس از شروع فعالیت آموزشی، روند واقعی اینجا به‌روزرسانی می‌شود.' : 'پس از برقراری اتصال امن به پایگاه، نمودار فعال می‌شود.'}</p>
          </div>
        )}
      </div>
      <div className='mt-3 flex flex-wrap justify-between gap-2 text-[10px] text-muted-foreground'>
        {data.map((item) => <span key={item.month}>{item.month.slice(5)}</span>)}
      </div>
    </section>
  );
}

function SkillStatusChart({ metrics }: { metrics: OverviewMetrics | null }) {
  const statuses = [
    { key: 'active', label: 'فعال', color: 'bg-chart-2', count: metrics?.activeSkills ?? 0 },
    { key: 'draft', label: 'پیش‌نویس', color: 'bg-chart-3', count: metrics?.draftSkills ?? 0 },
    { key: 'retired', label: 'بایگانی', color: 'bg-chart-4', count: metrics?.retiredSkills ?? 0 }
  ];
  const max = Math.max(1, ...statuses.map((item) => item.count));
  return (
    <section className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'>
      <h2 className='font-semibold'>وضعیت بانک مهارت‌ها</h2>
      <p className='mt-1 text-xs leading-6 text-muted-foreground'>توزیع مهارت‌های آموزشی بر اساس وضعیت انتشار.</p>
      <div className='mt-6 space-y-5'>
        {statuses.map((item) => (
          <div key={item.key}>
            <div className='mb-2 flex items-center justify-between gap-3 text-xs'>
              <span className='flex items-center gap-2'><i className={'size-2.5 rounded-full ' + item.color} />{item.label}</span>
              <strong className='tabular-nums'>{number.format(item.count)}</strong>
            </div>
            <div className='h-2.5 overflow-hidden rounded-full bg-muted'>
              <div className={'h-full rounded-full transition-all duration-700 ' + item.color} style={{ width: (item.count / max * 100) + '%' }} />
            </div>
          </div>
        ))}
      </div>
      <div className='mt-6 rounded-xl bg-muted/35 p-3 text-xs leading-6 text-muted-foreground'>
        انتشار مهارت‌ها فقط پس از تطبیق با منبع رسمی و تأیید آموزشی انجام می‌شود.
      </div>
    </section>
  );
}

function GradeDistributionChart({ metrics }: { metrics: OverviewMetrics | null }) {
  const byGrade = new Map((metrics?.studentsByGrade ?? []).map((item) => [item.grade, item.count]));
  const values = Array.from({ length: 11 }, (_, index) => ({ grade: index + 2, count: byGrade.get(index + 2) ?? 0 }));
  const max = Math.max(1, ...values.map((item) => item.count));
  return (
    <section className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'>
      <h2 className='font-semibold'>توزیع دانش‌آموزان بر اساس پایه</h2>
      <p className='mt-1 text-xs leading-6 text-muted-foreground'>نمای تجمیعی تعداد پروفایل‌های فعال؛ بدون نمایش اطلاعات هویتی.</p>
      <div className='mt-6 flex h-36 items-end justify-between gap-1.5' role='img' aria-label='نمودار تعداد دانش‌آموزان در پایه‌های تحصیلی یک تا دوازده'>
        {values.map((item) => (
          <div key={item.grade} className='flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2'>
            <span className='text-[9px] tabular-nums text-muted-foreground'>{item.count ? number.format(item.count) : ''}</span>
            <div className='flex h-24 w-full items-end rounded-t-md bg-muted/60'>
              <div className='w-full rounded-t-md bg-primary/75 transition-all duration-700' style={{ height: item.count ? Math.max(8, item.count / max * 100) + '%' : '3px' }} />
            </div>
            <span className='text-[9px] text-muted-foreground'>{number.format(item.grade)}</span>
          </div>
        ))}
      </div>
      {(metrics?.totalStudents ?? 0) === 0 && <p className='mt-3 text-center text-xs text-muted-foreground'>{metrics ? 'هنوز دانش‌آموز فعالی ثبت نشده است.' : 'اتصال پایگاه داده برقرار نیست.'}</p>}
    </section>
  );
}

function MasteryStatusChart({ metrics }: { metrics: OverviewMetrics | null }) {
  const labels: Record<string, string> = { not_assessed: 'ارزیابی‌نشده', learning: 'در حال یادگیری', developing: 'در حال پیشرفت', mastered: 'تسلط‌یافته', needs_review: 'نیازمند مرور' };
  const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
  const items = (metrics?.masteryByStatus ?? []).map((item, index) => ({ ...item, label: labels[item.status] ?? item.status, color: colors[index % colors.length] }));
  const total = metrics?.masteryCount ?? 0;
  let cursor = 0;
  const gradient = total ? items.map((item) => {
    const start = cursor;
    cursor += item.count / total * 100;
    return item.color + ' ' + start + '% ' + cursor + '%';
  }).join(', ') : 'var(--muted) 0% 100%';

  return (
    <section className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'>
      <h2 className='font-semibold'>وضعیت تسلط بر مهارت‌ها</h2>
      <p className='mt-1 text-xs leading-6 text-muted-foreground'>خلاصه وضعیت تسلط محاسبه‌شده از شواهد یادگیری.</p>
      <div className='mt-5 flex flex-col items-center gap-5 sm:flex-row sm:justify-around'>
        <div className='relative size-36 shrink-0 rounded-full' style={{ background: 'conic-gradient(' + gradient + ')' } as CSSProperties}>
          <div className='absolute inset-3 flex flex-col items-center justify-center rounded-full bg-card'>
            <strong className='text-2xl tabular-nums'>{number.format(total)}</strong>
            <span className='text-[10px] text-muted-foreground'>رکورد تسلط</span>
          </div>
        </div>
        <ul className='grid w-full grid-cols-2 gap-3 text-[11px] sm:w-auto sm:grid-cols-1'>
          {items.length ? items.map((item) => <li key={item.status} className='flex items-center gap-2'><i className='size-2.5 rounded-full' style={{ background: item.color }} /><span className='text-muted-foreground'>{item.label}</span><strong className='ms-auto tabular-nums'>{number.format(item.count)}</strong></li>) : <li className='col-span-2 text-center leading-6 text-muted-foreground sm:col-span-1'>{metrics ? 'پس از ثبت اولین شواهد، وضعیت تسلط نمایش داده می‌شود.' : 'اتصال پایگاه داده برقرار نیست.'}</li>}
        </ul>
      </div>
    </section>
  );
}

function LearningFlow({ metrics }: { metrics: OverviewMetrics | null }) {
  const steps = flow.map((step, index) => ({
    ...step,
    status: index === 0 ? (metrics ? number.format(metrics.totalBooks) + ' کتاب ثبت‌شده' : 'در انتظار اتصال پایگاه') :
      index === 1 ? (metrics ? number.format(metrics.draftSkills) + ' مهارت پیش‌نویس' : 'در انتظار اتصال پایگاه') :
      index === 2 ? (metrics ? number.format(metrics.totalStudents) + ' پروفایل فعال' : 'در انتظار اتصال پایگاه') :
      index === 4 ? (metrics ? number.format(metrics.evidenceCount) + ' شاهد ثبت‌شده' : 'در انتظار اتصال پایگاه') : step.status
  }));
  return (
    <section className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'>
      <div>
        <h2 className='font-semibold'>چرخه هوشمند یادگیری دانوب</h2>
        <p className='mt-1 text-xs leading-6 text-muted-foreground'>نمای کلی اجزای مسیر آموزشی و وضعیت فعلی هر مرحله.</p>
      </div>
      <div className='mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3'>
        {steps.map((step, index) => (
          <article key={step.title} className='flex min-w-0 items-start gap-3 rounded-xl bg-muted/35 p-3 transition-colors hover:bg-muted/60'>
            <span className='flex size-9 shrink-0 items-center justify-center rounded-xl border bg-background text-sm font-bold tabular-nums text-primary'>{String(index + 1).padStart(2, '0')}</span>
            <div className='min-w-0 flex-1'>
              <h3 className='text-sm font-semibold'>{step.title}</h3>
              <p className='mt-0.5 text-xs text-muted-foreground'>{step.caption}</p>
              <span className='mt-2 inline-flex max-w-full rounded-full border bg-background px-2 py-1 text-[10px] text-muted-foreground'>{step.status}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function OverviewVisuals({ metrics }: { metrics: OverviewMetrics | null }) {
  return (
    <div className='grid min-w-0 gap-4 xl:grid-cols-5'>
      <div className='xl:col-span-3'><TrendChart metrics={metrics} /></div>
      <div className='xl:col-span-2'><SkillStatusChart metrics={metrics} /></div>
      <div className='xl:col-span-3'><GradeDistributionChart metrics={metrics} /></div>
      <div className='xl:col-span-2'><MasteryStatusChart metrics={metrics} /></div>
      <div className='xl:col-span-5'><LearningFlow metrics={metrics} /></div>
    </div>
  );
}

export function OverviewModuleCards({ metrics }: { metrics: OverviewMetrics | null }) {
  const modules = [
    { title: 'محتوای درسی', href: '/dashboard/curriculum/books', detail: metrics ? number.format(metrics.totalBooks) + ' کتاب ثبت شده؛ مخزن خصوصی آماده است و اتصال پردازش به پنل در ادامه انجام می‌شود.' : 'اتصال پایگاه برقرار نیست؛ وضعیت منابع پس از اتصال نمایش داده می‌شود.', state: 'زیرساخت آماده', tone: 'info' },
    { title: 'نقشه مهارت‌ها', href: '/dashboard/curriculum/skills', detail: metrics ? number.format(metrics.draftSkills) + ' مهارت پیش‌نویس و ' + number.format(metrics.activeSkills) + ' مهارت فعال؛ انتشار منوط به بازبینی منبع رسمی است.' : 'اتصال پایگاه برقرار نیست؛ وضعیت مهارت‌ها قابل خواندن نیست.', state: 'نیازمند بازبینی', tone: 'warning' },
    { title: 'هویت دانش‌آموز', href: '/dashboard/students', detail: metrics ? number.format(metrics.totalStudents) + ' پروفایل فعال در پایگاه؛ اتصال مدیریت و جزئیات دانش‌آموز در حال توسعه است.' : 'اتصال پایگاه برقرار نیست؛ وضعیت پروفایل‌ها قابل خواندن نیست.', state: 'API توسعه آماده', tone: 'success' },
    { title: 'شواهد و تسلط', href: '/dashboard/coach', detail: metrics ? number.format(metrics.evidenceCount) + ' شاهد و ' + number.format(metrics.masteryCount) + ' رکورد تسلط؛ رابط ثبت و پایش در حال اتصال است.' : 'اتصال پایگاه برقرار نیست؛ داده‌های یادگیری در دسترس نیستند.', state: 'API توسعه آماده', tone: 'success' }
  ];
  return (
    <section className='space-y-3'>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div>
          <h2 className='text-base font-semibold'>وضعیت زیرساخت‌های آموزشی</h2>
          <p className='mt-1 text-xs text-muted-foreground'>وضعیت واقعی قابلیت‌ها؛ موارد متصل‌نشده به‌عنوان آماده نمایش داده نمی‌شوند.</p>
        </div>
        <span className='rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground'>محیط توسعه</span>
      </div>
      <div className='grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {modules.map((module, index) => (
          <Link key={module.title} href={module.href} className='group block min-w-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'>
            <article className='relative h-full min-w-0 overflow-hidden rounded-2xl border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg'>
              <div className='absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/70 via-primary/25 to-transparent' />
              <div className='flex items-center justify-between gap-2'>
                <span className='flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                  {index === 0 ? <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><path d='M5 3h10l4 4v14H5z'/><path d='M14 3v5h5M8 13h8M8 17h8'/></svg> : index === 1 ? <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><circle cx='12' cy='5' r='2'/><circle cx='5' cy='18' r='2'/><circle cx='19' cy='18' r='2'/><path d='M12 7v5M12 12 5 16M12 12l7 4'/></svg> : index === 2 ? <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><circle cx='12' cy='8' r='4'/><path d='M4 21a8 8 0 0 1 16 0'/></svg> : <svg viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.8'><path d='M4 19V5M4 19h17'/><path d='m7 15 4-4 3 3 6-7'/></svg>}
                </span>
                <span className={'rounded-full border px-2.5 py-1 text-[10px] ' + (module.tone === 'success' ? 'border-chart-2/20 bg-chart-2/10 text-chart-2' : module.tone === 'warning' ? 'border-chart-3/20 bg-chart-3/10 text-chart-3' : 'border-chart-1/20 bg-chart-1/10 text-chart-1')}>{module.state}</span>
              </div>
              <h3 className='mt-4 font-semibold'>{module.title}</h3>
              <p className='mt-2 text-xs leading-6 text-muted-foreground'>{module.detail}</p>
              <span className='mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100'>ورود به بخش <span aria-hidden='true'>←</span></span>
            </article>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function OverviewMetricsSummary({ metrics }: { metrics: OverviewMetrics | null }) {
  return <MetricsSummary metrics={metrics} />;
}


export function OverviewWidget({ id, metrics }: { id: string; metrics: OverviewMetrics | null }) {
  switch (id) {
    case 'active-students':
      return <MetricsSummary metrics={metrics} />;
    case 'grade-distribution':
      return <GradeDistributionChart metrics={metrics} />;
    case 'learning-trend':
      return <TrendChart metrics={metrics} />;
    case 'mastery-status':
      return <MasteryStatusChart metrics={metrics} />;
    case 'skill-status':
      return <SkillStatusChart metrics={metrics} />;
    case 'learning-flow':
      return <LearningFlow metrics={metrics} />;
    case 'module-cards':
      return <OverviewModuleCards metrics={metrics} />;
    default:
      return null;
  }
}
