'use client';

import { useMemo, useState } from 'react';
import type { CurriculumBookRow } from '@/features/curriculum/api/data';
import BookUploadForm from '@/features/curriculum/components/book-upload-form';

const fa = new Intl.NumberFormat('fa-IR');
const processLabels: Record<string, string> = {
  uploaded: 'بارگذاری‌شده', queued: 'در صف پردازش', processing: 'در حال پردازش',
  review_required: 'نیازمند بازبینی', approved: 'تأییدشده', published: 'منتشرشده',
  failed: 'ناموفق', archived: 'بایگانی‌شده'
};
const verifyLabels: Record<string, string> = {
  pending: 'در انتظار بررسی', verified_official: 'منبع رسمی تأییدشده',
  verified_secondary: 'منبع ثانویه تأییدشده', unverified: 'تأییدنشده', rejected: 'ردشده'
};

function StatePill({ value, kind }: { value: string; kind: 'processing' | 'verification' }) {
  const positive = kind === 'processing' && ['approved', 'published'].includes(value)
    || kind === 'verification' && ['verified_official', 'verified_secondary'].includes(value);
  const warning = ['queued', 'processing', 'review_required', 'pending', 'unverified'].includes(value);
  const style = positive ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : warning ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      : 'border-border bg-muted text-muted-foreground';
  const label = kind === 'processing' ? processLabels[value] ?? value : verifyLabels[value] ?? value;
  return <span className={'inline-flex max-w-full rounded-full border px-2.5 py-1 text-[10px] ' + style}>{label}</span>;
}

function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return fa.format(Math.round(bytes / 1024)) + ' کیلوبایت';
  return (bytes / (1024 * 1024)).toLocaleString('fa-IR', { maximumFractionDigits: 1 }) + ' مگابایت';
}

export default function CurriculumBooksView({ books }: { books: CurriculumBookRow[] | null }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const filtered = useMemo(() => (books ?? []).filter((book) => {
    const text = (book.title + ' ' + book.academicYear + ' ' + book.grade).toLocaleLowerCase('fa-IR');
    return text.includes(search.trim().toLocaleLowerCase('fa-IR'))
      && (filter === 'all' || book.processingStatus === filter);
  }), [books, search, filter]);

  const published = (books ?? []).filter((book) => book.processingStatus === 'published').length;
  const review = (books ?? []).filter((book) => book.processingStatus === 'review_required' || book.verificationStatus === 'pending').length;
  const failed = (books ?? []).filter((book) => book.processingStatus === 'failed').length;

  return (
    <div className='min-w-0 space-y-5' dir='rtl'>
      <BookUploadForm />
      <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>کل منابع ثبت‌شده</p><p className='mt-3 text-2xl font-bold tabular-nums'>{books === null ? '—' : fa.format(books.length)}</p></article>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>منتشرشده</p><p className='mt-3 text-2xl font-bold tabular-nums'>{books === null ? '—' : fa.format(published)}</p></article>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>نیازمند بررسی</p><p className='mt-3 text-2xl font-bold tabular-nums'>{books === null ? '—' : fa.format(review)}</p></article>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>پردازش ناموفق</p><p className='mt-3 text-2xl font-bold tabular-nums'>{books === null ? '—' : fa.format(failed)}</p></article>
      </section>

      <section className='rounded-2xl border bg-card p-4 sm:p-5'>
        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
          <div><h2 className='font-semibold'>کتابخانه محتوای رسمی</h2><p className='mt-1 text-xs leading-6 text-muted-foreground'>فهرست منابع آموزشی ثبت‌شده و وضعیت پردازش و اعتبارسنجی آن‌ها.</p></div>
          <div className='flex min-w-0 flex-col gap-2 sm:flex-row'>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='جست‌وجوی عنوان، پایه یا سال تحصیلی...' className='h-10 min-w-0 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary sm:w-72' />
            <select value={filter} onChange={(event) => setFilter(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary'>
              <option value='all'>همه وضعیت‌ها</option>
              {Object.entries(processLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>

        {books === null ? <div className='mt-5 rounded-xl border border-dashed p-6 text-center'><p className='font-medium'>اتصال پایگاه داده برقرار نیست</p><p className='mt-2 text-xs text-muted-foreground'>اطلاعات کتابخانه پس از برقراری اتصال امن در دسترس قرار می‌گیرد.</p></div>
          : filtered.length === 0 ? <div className='mt-5 rounded-xl border border-dashed p-7 text-center'><span className='mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-xl text-primary'>▤</span><p className='mt-3 font-semibold'>{books.length === 0 ? 'هنوز کتابی در مخزن ثبت نشده است' : 'نتیجه‌ای پیدا نشد'}</p><p className='mx-auto mt-2 max-w-lg text-xs leading-6 text-muted-foreground'>{books.length === 0 ? 'مخزن خصوصی و ساختار پردازش آماده‌اند؛ رابط بارگذاری امن و اتصال پردازش اسناد در گام بعدی تکمیل می‌شوند.' : 'عبارت جست‌وجو یا فیلتر وضعیت را تغییر بده.'}</p></div>
          : <>
            <div className='mt-5 hidden overflow-x-auto md:block'><table className='w-full min-w-[760px] text-right text-sm'>
              <thead className='border-y bg-muted/35 text-xs text-muted-foreground'><tr><th className='px-3 py-3 font-medium'>عنوان کتاب</th><th className='px-3 py-3 font-medium'>پایه</th><th className='px-3 py-3 font-medium'>سال تحصیلی</th><th className='px-3 py-3 font-medium'>پردازش</th><th className='px-3 py-3 font-medium'>اعتبار منبع</th><th className='px-3 py-3 font-medium'>حجم</th></tr></thead>
              <tbody className='divide-y'>{filtered.map((book) => <tr key={book.id} className='hover:bg-muted/25'><td className='px-3 py-4 font-medium'>{book.title}</td><td className='px-3 py-4'>پایه {fa.format(book.grade)}</td><td className='px-3 py-4 tabular-nums'>{book.academicYear}</td><td className='px-3 py-4'><StatePill value={book.processingStatus} kind='processing' /></td><td className='px-3 py-4'><StatePill value={book.verificationStatus} kind='verification' /></td><td className='px-3 py-4 text-xs text-muted-foreground'>{fileSize(book.fileSizeBytes)}</td></tr>)}</tbody>
            </table></div>
            <div className='mt-4 grid gap-3 md:hidden'>{filtered.map((book) => <article key={book.id} className='rounded-xl border bg-background p-4'><div className='flex items-start justify-between gap-3'><div className='min-w-0'><h3 className='font-semibold'>{book.title}</h3><p className='mt-1 text-xs text-muted-foreground'>پایه {fa.format(book.grade)} · {book.academicYear}</p></div><span className='shrink-0 text-xs text-muted-foreground'>{fileSize(book.fileSizeBytes)}</span></div><div className='mt-3 flex flex-wrap gap-2'><StatePill value={book.processingStatus} kind='processing' /><StatePill value={book.verificationStatus} kind='verification' /></div></article>)}</div>
          </>}
      </section>
      <aside className='rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground'>اعتبارسنجی منبع و بازبینی محتوای کتاب پیش از انتشار الزامی است. هیچ مهارتی صرفاً با بارگذاری فایل فعال نمی‌شود.</aside>
    </div>
  );
}
