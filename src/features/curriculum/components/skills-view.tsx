'use client';

import { useMemo, useState } from 'react';
import type { SkillAdminRow } from '@/features/curriculum/api/skills-data';

const fa = new Intl.NumberFormat('fa-IR');
const labels: Record<SkillAdminRow['status'], string> = { draft: 'پیش‌نویس', active: 'فعال', retired: 'بازنشسته' };

function Status({ value }: { value: SkillAdminRow['status'] }) {
  const style = value === 'active' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : value === 'draft' ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      : 'border-border bg-muted text-muted-foreground';
  return <span className={'inline-flex rounded-full border px-2.5 py-1 text-[10px] ' + style}>{labels[value]}</span>;
}

export default function SkillsView({ skills }: { skills: SkillAdminRow[] | null }) {
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState('all');
  const [status, setStatus] = useState('all');
  const filtered = useMemo(() => (skills ?? []).filter((skill) => {
    const query = (skill.title + ' ' + skill.code + ' ' + skill.description).toLocaleLowerCase('fa-IR');
    return query.includes(search.trim().toLocaleLowerCase('fa-IR'))
      && (grade === 'all' || skill.grade === Number(grade))
      && (status === 'all' || skill.status === status);
  }), [skills, search, grade, status]);

  const active = (skills ?? []).filter((skill) => skill.status === 'active').length;
  const draft = (skills ?? []).filter((skill) => skill.status === 'draft').length;
  const retired = (skills ?? []).filter((skill) => skill.status === 'retired').length;

  return (
    <div className='min-w-0 space-y-5' dir='rtl'>
      <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>کل مهارت‌ها</p><p className='mt-3 text-2xl font-bold tabular-nums'>{skills === null ? '—' : fa.format(skills.length)}</p></article>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>پیش‌نویس</p><p className='mt-3 text-2xl font-bold tabular-nums'>{skills === null ? '—' : fa.format(draft)}</p></article>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>فعال و قابل استفاده</p><p className='mt-3 text-2xl font-bold tabular-nums'>{skills === null ? '—' : fa.format(active)}</p></article>
        <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>بازنشسته</p><p className='mt-3 text-2xl font-bold tabular-nums'>{skills === null ? '—' : fa.format(retired)}</p></article>
      </section>

      <section className='rounded-2xl border bg-card p-4 sm:p-5'>
        <div className='flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between'>
          <div><h2 className='font-semibold'>بانک مهارت‌های آموزشی</h2><p className='mt-1 text-xs leading-6 text-muted-foreground'>مهارت‌ها باید با محتوای کتاب رسمی تطبیق داده شوند و پیش از انتشار بازبینی آموزشی شوند.</p></div>
          <div className='grid grid-cols-1 gap-2 sm:grid-cols-3'>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='جست‌وجوی مهارت...' className='h-10 min-w-0 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary' />
            <select value={grade} onChange={(event) => setGrade(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary'><option value='all'>همه پایه‌ها</option>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={String(i + 1)}>پایه {fa.format(i + 1)}</option>)}</select>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary'><option value='all'>همه وضعیت‌ها</option><option value='draft'>پیش‌نویس</option><option value='active'>فعال</option><option value='retired'>بازنشسته</option></select>
          </div>
        </div>

        {skills === null ? <div className='mt-5 rounded-xl border border-dashed p-6 text-center'><p className='font-medium'>اتصال پایگاه داده برقرار نیست</p><p className='mt-2 text-xs text-muted-foreground'>بانک مهارت‌ها پس از برقراری اتصال امن نمایش داده می‌شود.</p></div>
          : filtered.length === 0 ? <div className='mt-5 rounded-xl border border-dashed p-7 text-center'><p className='font-semibold'>{skills.length === 0 ? 'هنوز مهارتی ثبت نشده است' : 'نتیجه‌ای پیدا نشد'}</p><p className='mt-2 text-xs text-muted-foreground'>فیلترها را تغییر بده یا پس از ورود محتوای رسمی، مهارت‌ها را استخراج کن.</p></div>
          : <>
            <div className='mt-5 hidden overflow-x-auto md:block'><table className='w-full min-w-[760px] text-right text-sm'>
              <thead className='border-y bg-muted/35 text-xs text-muted-foreground'><tr><th className='px-3 py-3 font-medium'>کد</th><th className='px-3 py-3 font-medium'>عنوان مهارت</th><th className='px-3 py-3 font-medium'>پایه</th><th className='px-3 py-3 font-medium'>سطح دشواری</th><th className='px-3 py-3 font-medium'>زمان تخمینی</th><th className='px-3 py-3 font-medium'>وضعیت</th></tr></thead>
              <tbody className='divide-y'>{filtered.map((skill) => <tr key={skill.id} className='hover:bg-muted/25'><td className='px-3 py-4 font-mono text-xs text-muted-foreground' dir='ltr'>{skill.code}</td><td className='max-w-sm px-3 py-4'><p className='font-medium'>{skill.title}</p>{skill.description && <p className='mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground'>{skill.description}</p>}</td><td className='px-3 py-4'>پایه {fa.format(skill.grade)}</td><td className='px-3 py-4 tabular-nums'>{fa.format(skill.difficulty)} از ۵</td><td className='px-3 py-4'>{skill.estimatedMinutes ? fa.format(skill.estimatedMinutes) + ' دقیقه' : '—'}</td><td className='px-3 py-4'><Status value={skill.status} /></td></tr>)}</tbody>
            </table></div>
            <div className='mt-4 grid gap-3 md:hidden'>{filtered.map((skill) => <article key={skill.id} className='rounded-xl border bg-background p-4'><div className='flex items-start justify-between gap-3'><div className='min-w-0'><p className='font-semibold'>{skill.title}</p><p className='mt-1 font-mono text-[10px] text-muted-foreground' dir='ltr'>{skill.code}</p></div><Status value={skill.status} /></div><p className='mt-3 text-xs text-muted-foreground'>پایه {fa.format(skill.grade)} · دشواری {fa.format(skill.difficulty)} از ۵ · {skill.estimatedMinutes ? fa.format(skill.estimatedMinutes) + ' دقیقه' : 'زمان نامشخص'}</p>{skill.description && <p className='mt-2 text-xs leading-6 text-muted-foreground'>{skill.description}</p>}</article>)}</div>
          </>}
      </section>
      <aside className='rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground'>فعال‌سازی مهارت‌ها از این صفحه انجام نمی‌شود. هر مهارت باید با نسخه کتاب، پایه و رشته تحصیلی تطبیق داده شود و تأیید آموزشی داشته باشد.</aside>
    </div>
  );
}
