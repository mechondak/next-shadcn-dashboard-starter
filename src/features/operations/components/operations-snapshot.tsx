import Link from 'next/link';
import type { OperationsSnapshot } from '@/features/operations/api/snapshot';

const fa = new Intl.NumberFormat('fa-IR');

const cards = [
  { key: 'pendingEnrollments', title: 'درخواست ثبت‌نام', detail: 'در انتظار بررسی', href: '/dashboard/enrollment-requests', icon: '＋', tone: 'text-chart-1 bg-chart-1/10' },
  { key: 'openSafetyCases', title: 'پرونده‌های نظارتی', detail: 'نیازمند پیگیری انسانی', href: '/dashboard/safety', icon: '◈', tone: 'text-destructive bg-destructive/10' },
  { key: 'pendingCurriculumReviews', title: 'بازبینی محتوا', detail: 'بخش‌های منتظر تأیید', href: '/dashboard/curriculum/review', icon: '▤', tone: 'text-chart-3 bg-chart-3/10' },
  { key: 'failedProcessingJobs', title: 'خطاهای پردازش کتاب', detail: 'نیازمند بررسی فنی', href: '/dashboard/curriculum/processing', icon: '⚙', tone: 'text-amber-600 bg-amber-500/10' }
] as const;

export function OperationsSnapshot({ snapshot }: { snapshot: OperationsSnapshot | null }) {
  return (
    <section className='space-y-3' dir='rtl'>
      <div className='flex flex-wrap items-end justify-between gap-2'><div><h2 className='text-base font-bold'>میز عملیات دانوب</h2><p className='mt-1 text-xs text-muted-foreground'>کارهای منتظر اقدام در پایگاه توسعه؛ هر عدد از داده واقعی خوانده می‌شود.</p></div><span className='rounded-full border px-3 py-1 text-[10px] text-muted-foreground'>به‌روزرسانی هنگام بارگذاری صفحه</span></div>
      <div className='grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {cards.map((card) => {
          const value = snapshot ? snapshot[card.key] : null;
          return <Link key={card.key} href={card.href} className='group min-w-0 rounded-2xl border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'>
            <div className='flex items-center justify-between gap-3'><span className={'flex size-10 items-center justify-center rounded-xl text-lg '+card.tone}>{card.icon}</span><span className='text-xs text-muted-foreground transition-transform group-hover:-translate-x-1'>←</span></div>
            <p className='mt-4 text-sm font-semibold'>{card.title}</p><p className='mt-1 text-xs text-muted-foreground'>{card.detail}</p>
            <p className='mt-3 text-3xl font-black tabular-nums'>{value===null?'—':fa.format(value)}</p>
            {value===null&&<p className='mt-1 text-[10px] text-muted-foreground'>اتصال داده در دسترس نیست</p>}
          </Link>;
        })}
      </div>
    </section>
  );
}
