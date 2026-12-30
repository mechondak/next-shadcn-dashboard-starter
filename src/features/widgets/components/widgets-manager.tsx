'use client';

import { useEffect, useMemo, useState } from 'react';

type Widget = {
  id: string;
  title: string;
  description: string;
  category: 'students' | 'learning' | 'engagement';
  status: 'available' | 'planned';
  preview: string;
};

const catalog: Widget[] = [
  { id: 'active-students', title: 'دانش‌آموزان فعال', description: 'تعداد پروفایل‌های فعال در کل سامانه یا مدرسه انتخاب‌شده.', category: 'students', status: 'available', preview: '۱۲۸ دانش‌آموز' },
  { id: 'grade-distribution', title: 'توزیع دانش‌آموزان در پایه‌ها', description: 'مقایسه تعداد دانش‌آموزان پایه‌های مختلف در یک نمودار.', category: 'students', status: 'available', preview: 'نمودار پایه‌های ۱ تا ۱۲' },
  { id: 'top-five-grade', title: '۵ دانش‌آموز برتر یک پایه', description: 'رتبه‌بندی دانش‌آموزان بر اساس امتیاز در بازه زمانی انتخابی؛ با فیلتر پایه و مدرسه.', category: 'students', status: 'planned', preview: 'نیازمند اتصال سامانه امتیازدهی' },
  { id: 'learning-trend', title: 'روند فعالیت یادگیری', description: 'تعداد تمرین‌ها، ارزیابی‌ها و شواهد یادگیری در طول زمان.', category: 'learning', status: 'available', preview: 'نمودار روند ماهانه' },
  { id: 'mastery-status', title: 'وضعیت تسلط مهارت‌ها', description: 'نمایش مهارت‌های در حال یادگیری، در حال پیشرفت و تسلط‌یافته.', category: 'learning', status: 'available', preview: 'نمودار وضعیت تسلط' },\n  { id: 'skill-status', title: 'وضعیت بانک مهارت‌ها', description: 'نمایش تعداد مهارت‌های فعال، پیش‌نویس و بایگانی‌شده.', category: 'learning', status: 'available', preview: 'خلاصه بانک مهارت‌ها' },\n  { id: 'learning-flow', title: 'چرخه یادگیری دانوب', description: 'نمای کلی مراحل محتوا، مهارت، دانش‌آموز، برنامه و شواهد.', category: 'learning', status: 'available', preview: 'نمایش مراحل چرخه یادگیری' },\n  { id: 'module-cards', title: 'میان‌برهای آموزشی', description: 'دسترسی سریع به بخش کتاب‌ها، مهارت‌ها، دانش‌آموزان و مربی.', category: 'learning', status: 'available', preview: 'کارت‌های دسترسی سریع' },
  { id: 'review-queue', title: 'موارد نیازمند پیگیری', description: 'دانش‌آموزان یا محتواهایی که به بررسی معلم یا پشتیبان نیاز دارند.', category: 'learning', status: 'planned', preview: 'نیازمند تعریف گردش‌کار پیگیری' },
  { id: 'game-leaderboard', title: 'برترین امتیازها در هر بازی', description: 'رتبه‌بندی امتیازهای هر بازی، با انتخاب بازی، پایه و بازه زمانی.', category: 'engagement', status: 'planned', preview: 'نیازمند مدل امتیاز و رویدادهای بازی' },
  { id: 'game-participation', title: 'میزان مشارکت در بازی‌ها', description: 'تعداد شرکت‌کنندگان، دفعات بازی و روند مشارکت در هر بازی.', category: 'engagement', status: 'planned', preview: 'نیازمند ثبت رویدادهای بازی' }
];

const categoryLabels = { students: 'دانش‌آموزان', learning: 'یادگیری', engagement: 'بازی و انگیزه' } as const;
const defaultEnabled = ['active-students', 'grade-distribution', 'learning-trend', 'mastery-status'];

export default function WidgetsManager() {
  const [enabled, setEnabled] = useState<string[]>(defaultEnabled);
  const [category, setCategory] = useState<'all' | Widget['category']>('all');
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem('danoob.dashboard.widgets.v1');
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) setEnabled(parsed.filter((id): id is string => typeof id === 'string' && catalog.some((widget) => widget.id === id && widget.status === 'available')));
      }
    } catch { /* Keep safe defaults when browser storage is unavailable. */ }
    setReady(true);
  }, []);

  const visible = useMemo(() => catalog.filter((widget) => category === 'all' || widget.category === category), [category]);
  const selected = catalog.filter((widget) => enabled.includes(widget.id));

  function toggle(widget: Widget) {
    if (widget.status !== 'available') return;
    setSaved(false);
    setEnabled((current) => current.includes(widget.id) ? current.filter((id) => id !== widget.id) : [...current, widget.id]);
  }

  function move(id: string, direction: -1 | 1) {
    setSaved(false);
    setEnabled((current) => {
      const index = current.indexOf(id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function save() {
    try {
      window.localStorage.setItem('danoob.dashboard.widgets.v1', JSON.stringify(enabled));
      setSaved(true);
    } catch { setSaved(false); }
  }

  return (
    <div className='min-w-0 space-y-5' dir='rtl'>
      <section className='relative overflow-hidden rounded-2xl border bg-card p-5 sm:p-7'>
        <div className='pointer-events-none absolute -left-10 -top-16 size-48 rounded-full bg-primary/10 blur-3xl' />
        <div className='relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div className='max-w-2xl'><span className='text-xs font-semibold text-primary'>داشبورد شخصی‌سازی‌شده</span><h2 className='mt-2 text-xl font-bold sm:text-2xl'>صفحه اصلی را مطابق نیازت بچین</h2><p className='mt-2 text-sm leading-7 text-muted-foreground'>ویجت‌هایی را انتخاب کن که برای پایش وضعیت آموزشی، عملکرد دانش‌آموزان و میزان مشارکت لازم داری. ویجت‌های وابسته به داده‌های هنوز پیاده‌سازی‌نشده، فعلاً در پیش‌نمایش مشخص شده‌اند.</p></div>
          <div className='flex shrink-0 items-center gap-2 rounded-xl border bg-background/80 px-3 py-2'><span className='text-xs text-muted-foreground'>انتخاب‌شده</span><strong className='text-xl tabular-nums'>{new Intl.NumberFormat('fa-IR').format(selected.length)}</strong><span className='text-xs text-muted-foreground'>ویجت</span></div>
        </div>
      </section>

      <section className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]'>
        <div className='min-w-0 space-y-4'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div><h3 className='font-semibold'>کتابخانه ویجت‌ها</h3><p className='mt-1 text-xs text-muted-foreground'>موارد قابل استفاده و قابلیت‌های در نقشه راه</p></div>
            <div className='flex flex-wrap gap-2'>
              {(['all', 'students', 'learning', 'engagement'] as const).map((value) => <button key={value} onClick={() => setCategory(value)} className={'rounded-full border px-3 py-2 text-xs transition ' + (category === value ? 'border-primary bg-primary/10 text-primary' : 'bg-background text-muted-foreground hover:bg-muted')}>{value === 'all' ? 'همه' : categoryLabels[value]}</button>)}
            </div>
          </div>
          <div className='grid min-w-0 gap-3 md:grid-cols-2'>
            {visible.map((widget) => {
              const active = enabled.includes(widget.id);
              const available = widget.status === 'available';
              return <article key={widget.id} className={'min-w-0 rounded-2xl border bg-card p-4 transition-all ' + (active ? 'border-primary/50 shadow-sm shadow-primary/5' : 'hover:border-muted-foreground/40')}>
                <div className='flex items-start justify-between gap-3'>
                  <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-lg'>{widget.category === 'students' ? '♙' : widget.category === 'learning' ? '⌁' : '✧'}</div>
                  <span className={'rounded-full px-2.5 py-1 text-[10px] ' + (available ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/10 text-amber-700 dark:text-amber-300')}>{available ? 'آماده استفاده' : 'در نقشه راه'}</span>
                </div>
                <h4 className='mt-4 font-semibold'>{widget.title}</h4>
                <p className='mt-1 min-h-12 text-xs leading-6 text-muted-foreground'>{widget.description}</p>
                <div className='mt-3 rounded-xl bg-muted/50 px-3 py-3 text-xs text-muted-foreground'>{widget.preview}</div>
                <button disabled={!available} onClick={() => toggle(widget)} className={'mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ' + (active ? 'border-primary/30 bg-primary/10 text-primary' : 'bg-background hover:bg-muted')}>{!available ? 'پس از تکمیل زیرساخت فعال می‌شود' : active ? '✓ در صفحه اصلی نمایش داده شود' : '+ افزودن به صفحه اصلی'}</button>
              </article>;
            })}
          </div>
        </div>

        <aside className='h-fit rounded-2xl border bg-card p-4'>
          <div className='flex items-center justify-between'><h3 className='font-semibold'>چیدمان انتخابی</h3><span className='text-xs text-muted-foreground'>{new Intl.NumberFormat('fa-IR').format(selected.length)} مورد</span></div>
          <p className='mt-1 text-xs leading-6 text-muted-foreground'>این فهرست، ویجت‌هایی را نشان می‌دهد که در تنظیمات این مرورگر انتخاب کرده‌ای.</p>
          <div className='mt-4 space-y-2'>
            {selected.length ? selected.map((widget, index) => <div key={widget.id} className='flex items-center gap-2 rounded-xl border bg-background p-3'><span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-xs tabular-nums'>{new Intl.NumberFormat('fa-IR').format(index + 1)}</span><span className='min-w-0 flex-1 text-xs font-medium'>{widget.title}</span><div className='flex shrink-0 items-center gap-1'><button aria-label={'انتقال ' + widget.title + ' به بالا'} disabled={index === 0} onClick={() => move(widget.id, -1)} className='rounded-md px-1.5 py-1 text-muted-foreground hover:bg-muted disabled:opacity-30'>↑</button><button aria-label={'انتقال ' + widget.title + ' به پایین'} disabled={index === selected.length - 1} onClick={() => move(widget.id, 1)} className='rounded-md px-1.5 py-1 text-muted-foreground hover:bg-muted disabled:opacity-30'>↓</button><button aria-label={'حذف ' + widget.title} onClick={() => toggle(widget)} className='rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground'>×</button></div></div>) : <div className='rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground'>هنوز ویجتی انتخاب نشده است.</div>}
          </div>
          <button onClick={save} disabled={!ready} className='mt-4 h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50'>ذخیره تنظیمات</button>
          {saved && <p role='status' className='mt-2 text-center text-xs text-emerald-600'>تنظیمات این مرورگر ذخیره شد.</p>}
          <p className='mt-3 text-[10px] leading-5 text-muted-foreground'>در این مرحله تنظیمات به‌صورت محلی در همین مرورگر ذخیره می‌شوند. اتصال تنظیمات به حساب کاربری و نقش پشتیبان در مرحله بک‌اند شخصی‌سازی اضافه خواهد شد.</p>
        </aside>
      </section>
    </div>
  );
}
