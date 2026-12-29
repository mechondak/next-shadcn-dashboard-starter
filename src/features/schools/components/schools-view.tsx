'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { SchoolAdminRow } from '@/features/schools/api/data';

const fa = new Intl.NumberFormat('fa-IR');

function Metric({ label, value }: { label: string; value: number | null }) {
  return <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>{label}</p><p className='mt-3 text-2xl font-bold tabular-nums'>{value === null ? '—' : fa.format(value)}</p></article>;
}

export default function SchoolsView({ schools }: { schools: SchoolAdminRow[] | null }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [timezone, setTimezone] = useState('Asia/Tehran');
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const filtered = useMemo(() => (schools ?? []).filter((school) => (school.name + ' ' + school.timezone).toLocaleLowerCase('fa-IR').includes(search.trim().toLocaleLowerCase('fa-IR'))), [schools, search]);
  const active = (schools ?? []).filter((school) => school.status === 'active').length;
  const students = (schools ?? []).reduce((sum, school) => sum + school.studentCount, 0);
  const classrooms = (schools ?? []).reduce((sum, school) => sum + school.classroomCount, 0);

  async function createSchool(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/schools', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, timezone })
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'ایجاد مدرسه انجام نشد.');
      setName('');
      setShowForm(false);
      setNotice('مدرسه با موفقیت ایجاد شد.');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'خطای غیرمنتظره در ایجاد مدرسه.');
    } finally {
      setCreating(false);
    }
  }

  return <div className='min-w-0 space-y-5' dir='rtl'>
    <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
      <Metric label='مدارس ثبت‌شده' value={schools?.length ?? null} />
      <Metric label='مدارس فعال' value={schools === null ? null : active} />
      <Metric label='کلاس‌های فعال' value={schools === null ? null : classrooms} />
      <Metric label='دانش‌آموزان فعال' value={schools === null ? null : students} />
    </section>

    <section className='rounded-2xl border bg-card p-4 sm:p-5'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div><h2 className='font-semibold'>مدارس دانوب</h2><p className='mt-1 text-xs leading-6 text-muted-foreground'>مدیریت مدارس مستقل، شعب و ساختار آموزشی هر مدرسه.</p></div>
        <button onClick={() => { setShowForm((value) => !value); setError(''); }} className='inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90'>{showForm ? 'بستن فرم' : '+ ایجاد مدرسه جدید'}</button>
      </div>

      {showForm && <form onSubmit={createSchool} className='mt-5 grid gap-3 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2'>
        <label className='grid gap-1.5 text-xs font-medium'>نام مدرسه<input required minLength={2} maxLength={160} value={name} onChange={(event) => setName(event.target.value)} placeholder='مثلاً مدرسه دانایی' className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'/></label>
        <label className='grid gap-1.5 text-xs font-medium'>منطقه زمانی<select value={timezone} onChange={(event) => setTimezone(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'><option value='Asia/Tehran'>تهران</option><option value='Europe/Istanbul'>استانبول</option><option value='Asia/Dubai'>دبی</option><option value='UTC'>UTC</option></select></label>
        <div className='flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between'><p className='text-[11px] leading-5 text-muted-foreground'>ایجاد مدرسه فقط برای مدیر کل مجاز است و در گزارش ممیزی ثبت می‌شود.</p><button disabled={creating || name.trim().length < 2} className='h-10 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground disabled:opacity-50'>{creating ? 'در حال ایجاد...' : 'ثبت مدرسه'}</button></div>
        {error && <p role='alert' className='text-xs text-destructive sm:col-span-2'>{error}</p>}
      </form>}
      {notice && <p role='status' className='mt-3 text-xs text-emerald-600'>{notice}</p>}

      <div className='mt-5'><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='جست‌وجوی نام مدرسه یا منطقه زمانی...' className='h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary sm:max-w-sm'/></div>

      {schools === null ? <div className='mt-5 rounded-xl border border-dashed p-7 text-center text-sm text-muted-foreground'>اطلاعات مدارس از پایگاه داده دریافت نشد. اتصال سرور را بررسی کن.</div>
        : filtered.length === 0 ? <div className='mt-5 rounded-xl border border-dashed p-8 text-center'><p className='font-medium'>{schools.length === 0 ? 'هنوز مدرسه‌ای ثبت نشده است' : 'نتیجه‌ای پیدا نشد'}</p><p className='mt-2 text-xs leading-6 text-muted-foreground'>{schools.length === 0 ? 'با ایجاد نخستین مدرسه، ساختار شعب، سال تحصیلی و کلاس‌ها را تکمیل می‌کنیم.' : 'عبارت جست‌وجو را تغییر بده.'}</p></div>
        : <div className='mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3'>{filtered.map((school) => <article key={school.id} className='min-w-0 rounded-xl border bg-background p-4 transition-colors hover:border-primary/40'>
          <div className='flex items-start justify-between gap-3'><div className='min-w-0'><Link href={'/dashboard/schools/' + school.id} className='truncate font-semibold hover:text-primary'>{school.name}</Link><p className='mt-1 text-[11px] text-muted-foreground' dir='ltr'>{school.timezone}</p></div><span className={'shrink-0 rounded-full border px-2.5 py-1 text-[10px] ' + (school.status === 'active' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-muted text-muted-foreground')}>{school.status === 'active' ? 'فعال' : 'غیرفعال'}</span></div>
          <div className='mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-xs sm:grid-cols-4'><div><p className='text-muted-foreground'>شعب فعال</p><p className='mt-1 font-semibold tabular-nums'>{fa.format(school.branchCount)}</p></div><div><p className='text-muted-foreground'>سال تحصیلی فعال</p><p className='mt-1 font-semibold tabular-nums'>{fa.format(school.activeYearCount)}</p></div><div><p className='text-muted-foreground'>کلاس‌ها</p><p className='mt-1 font-semibold tabular-nums'>{fa.format(school.classroomCount)}</p></div><div><p className='text-muted-foreground'>دانش‌آموزان</p><p className='mt-1 font-semibold tabular-nums'>{fa.format(school.studentCount)}</p></div></div>
          <p className='mt-3 text-[10px] text-muted-foreground'>ایجادشده در {new Date(school.createdAt).toLocaleDateString('fa-IR')}</p>
        </article>)}</div>}
    </section>
    <aside className='rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground'>ساختار شعب، سال تحصیلی و کلاس‌ها در گام بعدی همین ماژول تکمیل می‌شود. تمام شمارنده‌ها از داده واقعی می‌آیند؛ در نبود داده، مقدار صفر یا وضعیت خالی نمایش داده می‌شود.</aside>
  </div>;
}
