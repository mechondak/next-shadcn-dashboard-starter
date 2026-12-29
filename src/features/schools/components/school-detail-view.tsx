'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import type { SchoolDetail } from '@/features/schools/api/data';

const fa = new Intl.NumberFormat('fa-IR');

export default function SchoolDetailView({ school }: { school: SchoolDetail }) {
  const router = useRouter();
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [yearLabel, setYearLabel] = useState('۱۴۰۵–۱۴۰۶');
  const [startsOn, setStartsOn] = useState('2026-09-23');
  const [endsOn, setEndsOn] = useState('2027-09-22');
  const [branchId, setBranchId] = useState('');
  const [classYearId, setClassYearId] = useState('');
  const [classGrade, setClassGrade] = useState('7');
  const [classSection, setClassSection] = useState('الف');
  const [teacherUserId, setTeacherUserId] = useState('');
  const [busy, setBusy] = useState<'branch' | 'year' | 'classroom' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(path: string, body: Record<string, string | null>, kind: 'branch' | 'year' | 'classroom') {
    setBusy(kind); setError(''); setNotice('');
    try {
      const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'ذخیره اطلاعات انجام نشد.');
      setNotice(kind === 'branch' ? 'شعبه ایجاد شد.' : kind === 'year' ? 'سال تحصیلی ثبت شد.' : 'کلاس ایجاد شد.');
      if (kind === 'branch') { setBranchName(''); setBranchCode(''); }
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'خطای غیرمنتظره.');
    } finally { setBusy(null); }
  }

  return <div className='min-w-0 space-y-5' dir='rtl'>
    <div className='flex flex-wrap items-center justify-between gap-3'><Link href='/dashboard/schools' className='text-xs text-muted-foreground hover:text-primary'>← بازگشت به فهرست مدارس</Link><span className='rounded-full border bg-muted px-3 py-1 text-xs'>{school.status === 'active' ? 'مدرسه فعال' : 'مدرسه غیرفعال'}</span></div>
    <section className='grid gap-4 xl:grid-cols-2'>
      <article className='rounded-2xl border bg-card p-4 sm:p-5'>
        <h2 className='font-semibold'>افزودن شعبه</h2><p className='mt-1 text-xs leading-6 text-muted-foreground'>هر شعبه زیرمجموعه همین مدرسه است و کد یکتای داخلی دارد.</p>
        <form className='mt-4 grid gap-3' onSubmit={(event) => { event.preventDefault(); void submit('/api/schools/' + school.id + '/branches', { name: branchName, code: branchCode.toUpperCase() }, 'branch'); }}>
          <label className='grid gap-1.5 text-xs font-medium'>نام شعبه<input required minLength={2} maxLength={120} value={branchName} onChange={(event) => setBranchName(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal'/></label>
          <label className='grid gap-1.5 text-xs font-medium'>کد شعبه<input required minLength={2} maxLength={24} pattern='[A-Za-z0-9_-]{2,24}' value={branchCode} onChange={(event) => setBranchCode(event.target.value.toUpperCase())} placeholder='مثلاً NORTH01' dir='ltr' className='h-10 rounded-lg border bg-background px-3 text-sm font-normal uppercase'/></label>
          <button disabled={busy !== null} className='h-10 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50'>{busy === 'branch' ? 'در حال ثبت...' : 'ثبت شعبه'}</button>
        </form>
      </article>
      <article className='rounded-2xl border bg-card p-4 sm:p-5'>
        <h2 className='font-semibold'>تعریف سال تحصیلی</h2><p className='mt-1 text-xs leading-6 text-muted-foreground'>سال می‌تواند در سطح کل مدرسه یا یک شعبه تعریف شود. فعال‌سازی سال تحصیلی جداگانه و کنترل‌شده خواهد بود.</p>
        <form className='mt-4 grid gap-3' onSubmit={(event) => { event.preventDefault(); void submit('/api/schools/' + school.id + '/academic-years', { label: yearLabel, startsOn, endsOn, branchId: branchId || null }, 'year'); }}>
          <label className='grid gap-1.5 text-xs font-medium'>عنوان سال<input required minLength={4} maxLength={32} value={yearLabel} onChange={(event) => setYearLabel(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal'/></label>
          <label className='grid gap-1.5 text-xs font-medium'>شعبه<select value={branchId} onChange={(event) => setBranchId(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal'><option value=''>کل مدرسه</option>{school.branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
          <div className='grid grid-cols-2 gap-2'><label className='grid gap-1.5 text-xs font-medium'>شروع<input required type='date' value={startsOn} onChange={(event) => setStartsOn(event.target.value)} className='h-10 min-w-0 rounded-lg border bg-background px-2 text-xs font-normal' dir='ltr'/></label><label className='grid gap-1.5 text-xs font-medium'>پایان<input required type='date' value={endsOn} onChange={(event) => setEndsOn(event.target.value)} className='h-10 min-w-0 rounded-lg border bg-background px-2 text-xs font-normal' dir='ltr'/></label></div>
          <button disabled={busy !== null} className='h-10 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50'>{busy === 'year' ? 'در حال ثبت...' : 'ثبت سال تحصیلی'}</button>
        </form>
      </article>
    </section>
    {(error || notice) && <p role={error ? 'alert' : 'status'} className={'text-xs ' + (error ? 'text-destructive' : 'text-emerald-600')}>{error || notice}</p>}

    <section className='grid gap-4 xl:grid-cols-2'>
      <article className='rounded-2xl border bg-card p-4 sm:p-5'><div className='flex items-center justify-between'><h2 className='font-semibold'>شعبه‌ها</h2><span className='text-xs text-muted-foreground'>{fa.format(school.branches.length)}</span></div>{school.branches.length ? <div className='mt-4 space-y-2'>{school.branches.map((branch) => <div key={branch.id} className='flex items-center justify-between gap-3 rounded-xl border bg-background p-3'><div className='min-w-0'><p className='truncate text-sm font-medium'>{branch.name}</p><p className='mt-1 text-[10px] text-muted-foreground' dir='ltr'>{branch.code}</p></div><span className='text-[10px] text-muted-foreground'>{branch.status === 'active' ? 'فعال' : 'غیرفعال'}</span></div>)}</div> : <p className='mt-4 rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground'>هنوز شعبه‌ای تعریف نشده است.</p>}</article>
      <article className='rounded-2xl border bg-card p-4 sm:p-5'><div className='flex items-center justify-between'><h2 className='font-semibold'>سال‌های تحصیلی</h2><span className='text-xs text-muted-foreground'>{fa.format(school.academicYears.length)}</span></div>{school.academicYears.length ? <div className='mt-4 space-y-2'>{school.academicYears.map((year) => <div key={year.id} className='rounded-xl border bg-background p-3'><div className='flex items-center justify-between gap-3'><p className='font-medium text-sm'>{year.label}</p><span className='text-[10px] text-muted-foreground'>{year.status === 'active' ? 'فعال' : year.status === 'planned' ? 'برنامه‌ریزی‌شده' : 'بسته'}</span></div><p className='mt-1 text-[10px] text-muted-foreground'>{year.branchName ?? 'کل مدرسه'} · {year.startsOn} تا {year.endsOn}</p></div>)}</div> : <p className='mt-4 rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground'>هنوز سال تحصیلی تعریف نشده است.</p>}</article>
    </section>
    <section className='rounded-2xl border bg-card p-4 sm:p-5'>
      <h2 className='font-semibold'>ایجاد کلاس</h2>
      <p className='mt-1 text-xs leading-6 text-muted-foreground'>کلاس به یک سال تحصیلی و پایه مشخص متصل می‌شود. شعبه از سال تحصیلی به‌صورت خودکار تعیین می‌شود.</p>
      {school.academicYears.length === 0 ? <p className='mt-3 rounded-lg border border-dashed p-4 text-xs text-muted-foreground'>برای ایجاد کلاس، ابتدا یک سال تحصیلی تعریف کن.</p> : <form className='mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4' onSubmit={(event) => { event.preventDefault(); void submit('/api/schools/' + school.id + '/classrooms', { academicYearId: classYearId || school.academicYears[0].id, gradeLevel: classGrade, sectionName: classSection, homeroomTeacherUserId: teacherUserId || null }, 'classroom'); }}>
        <label className='grid gap-1.5 text-xs font-medium'>سال تحصیلی<select value={classYearId || school.academicYears[0].id} onChange={(event) => setClassYearId(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal'>{school.academicYears.map((year) => <option key={year.id} value={year.id}>{year.label} · {year.branchName ?? 'کل مدرسه'}</option>)}</select></label>
        <label className='grid gap-1.5 text-xs font-medium'>پایه<select value={classGrade} onChange={(event) => setClassGrade(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal'>{Array.from({length:12},(_,i)=>i+1).map((grade)=><option key={grade} value={String(grade)}>پایه {fa.format(grade)}</option>)}</select></label>
        <label className='grid gap-1.5 text-xs font-medium'>نام کلاس / بخش<input required minLength={1} maxLength={40} value={classSection} onChange={(event) => setClassSection(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal'/></label>
        <label className='grid gap-1.5 text-xs font-medium'>معلم مسئول (اختیاری)<select value={teacherUserId} onChange={(event) => setTeacherUserId(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal'><option value=''>بدون معلم مسئول</option>{school.teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.displayName}{teacher.email ? ' · ' + teacher.email : ''}</option>)}</select></label>
        <div className='sm:col-span-2 xl:col-span-4'><button disabled={busy !== null} className='h-10 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground disabled:opacity-50'>{busy === 'classroom' ? 'در حال ثبت...' : 'ایجاد کلاس'}</button></div>
      </form>}
    </section>
    <section className='rounded-2xl border bg-card p-4 sm:p-5'><div className='flex items-center justify-between'><h2 className='font-semibold'>کلاس‌ها</h2><span className='text-xs text-muted-foreground'>{fa.format(school.classrooms.length)}</span></div>{school.classrooms.length ? <div className='mt-4 grid gap-2 md:grid-cols-2 2xl:grid-cols-3'>{school.classrooms.map((room) => <article key={room.id} className='rounded-xl border bg-background p-3'><div className='flex items-center justify-between gap-3'><p className='font-medium text-sm'>پایه {fa.format(room.grade)} · {room.section}</p><span className='text-xs tabular-nums'>{fa.format(room.studentCount)} دانش‌آموز</span></div><p className='mt-1 text-[10px] text-muted-foreground'>{room.yearLabel} · {room.branchName ?? 'کل مدرسه'}</p></article>)}</div> : <p className='mt-4 rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground'>پس از تعریف سال تحصیلی، کلاس‌ها در گام بعدی ایجاد می‌شوند.</p>}</section>
    <aside className='rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground'>ایجاد شعبه و سال تحصیلی در این مرحله برای مدیر کل فعال است. تخصیص مدیر مدرسه، معلم، پشتیبان و عملیات تأیید ثبت‌نام بعد از تکمیل مجوزهای مدرسه‌ای فعال می‌شود.</aside>
  </div>;
}
