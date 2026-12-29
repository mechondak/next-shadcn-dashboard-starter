'use client';

import { useMemo, useState } from 'react';
import type { StudentAdminRow } from '@/features/students/api/data';

const fa = new Intl.NumberFormat('fa-IR');
const statusLabel: Record<StudentAdminRow['status'], string> = {
  active: 'فعال',
  inactive: 'غیرفعال',
  archived: 'بایگانی‌شده'
};

function Metric({ label, value, icon }: { label: string; value: number | null; icon: string }) {
  return (
    <article className='rounded-2xl border bg-card p-4'>
      <div className='flex items-center justify-between gap-3'>
        <span className='text-xs text-muted-foreground'>{label}</span>
        <span className='flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary'>{icon}</span>
      </div>
      <p className='mt-3 text-2xl font-bold tabular-nums'>{value === null ? '—' : fa.format(value)}</p>
    </article>
  );
}

function StudentStatus({ status }: { status: StudentAdminRow['status'] }) {
  const styles = status === 'active'
    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : status === 'inactive'
      ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      : 'border-border bg-muted text-muted-foreground';
  return <span className={'inline-flex rounded-full border px-2.5 py-1 text-[11px] ' + styles}>{statusLabel[status]}</span>;
}

export default function StudentsView({ students }: { students: StudentAdminRow[] | null }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | StudentAdminRow['status']>('all');
  const filtered = useMemo(() => (students ?? []).filter((student) => {
    const matchesSearch = student.displayName.toLocaleLowerCase('fa-IR').includes(search.trim().toLocaleLowerCase('fa-IR'))
      || String(student.grade).includes(search.trim());
    return matchesSearch && (status === 'all' || student.status === status);
  }), [students, search, status]);

  const activeCount = (students ?? []).filter((student) => student.status === 'active').length;
  const evidenceTotal = (students ?? []).reduce((sum, student) => sum + student.evidenceCount, 0);
  const masteryTotal = (students ?? []).reduce((sum, student) => sum + student.masteryCount, 0);

  return (
    <div className='min-w-0 space-y-5' dir='rtl'>
      <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
        <Metric label='کل پروفایل‌ها' value={students ? students.length : null} icon='◉' />
        <Metric label='دانش‌آموزان فعال' value={students ? activeCount : null} icon='✓' />
        <Metric label='شواهد ثبت‌شده' value={students ? evidenceTotal : null} icon='↗' />
        <Metric label='رکوردهای تسلط' value={students ? masteryTotal : null} icon='◎' />
      </section>

      <section className='rounded-2xl border bg-card p-4 sm:p-5'>
        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
          <div>
            <h2 className='font-semibold'>فهرست دانش‌آموزان</h2>
            <p className='mt-1 text-xs leading-6 text-muted-foreground'>اطلاعات هویتی فقط در پنل مدیر و برای مدیریت آموزشی نمایش داده می‌شود.</p>
          </div>
          <div className='flex min-w-0 flex-col gap-2 sm:flex-row'>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='جست‌وجو بر اساس نام یا پایه...' className='h-10 min-w-0 rounded-lg border bg-background px-3 text-sm outline-none transition focus:border-primary sm:w-64' />
            <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className='h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary'>
              <option value='all'>همه وضعیت‌ها</option>
              <option value='active'>فعال</option>
              <option value='inactive'>غیرفعال</option>
              <option value='archived'>بایگانی‌شده</option>
            </select>
          </div>
        </div>

        {students === null ? (
          <div className='mt-5 rounded-xl border border-dashed p-6 text-center'>
            <p className='font-medium'>اتصال امن به پایگاه داده برقرار نیست</p>
            <p className='mt-2 text-xs leading-6 text-muted-foreground'>فهرست دانش‌آموزان تا زمان برقراری اتصال سرور در دسترس نیست.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className='mt-5 rounded-xl border border-dashed p-6 text-center'>
            <p className='font-medium'>{students.length === 0 ? 'هنوز دانش‌آموزی ثبت نشده است' : 'نتیجه‌ای پیدا نشد'}</p>
            <p className='mt-2 text-xs leading-6 text-muted-foreground'>{students.length === 0 ? 'پس از ایجاد پروفایل از مسیر ثبت‌نام امن، اطلاعات اینجا نمایش داده می‌شود.' : 'عبارت جست‌وجو یا فیلتر وضعیت را تغییر بده.'}</p>
          </div>
        ) : (
          <>
            <div className='mt-5 hidden overflow-x-auto md:block'>
              <table className='w-full min-w-[680px] text-right text-sm'>
                <thead className='border-y bg-muted/35 text-xs text-muted-foreground'>
                  <tr><th className='px-3 py-3 font-medium'>نام دانش‌آموز</th><th className='px-3 py-3 font-medium'>پایه</th><th className='px-3 py-3 font-medium'>وضعیت</th><th className='px-3 py-3 font-medium'>شواهد</th><th className='px-3 py-3 font-medium'>مهارت‌های ارزیابی‌شده</th></tr>
                </thead>
                <tbody className='divide-y'>
                  {filtered.map((student) => <tr key={student.id} className='transition-colors hover:bg-muted/25'>
                    <td className='px-3 py-4 font-medium'>{student.displayName}</td>
                    <td className='px-3 py-4 tabular-nums'>پایه {fa.format(student.grade)}</td>
                    <td className='px-3 py-4'><StudentStatus status={student.status} /></td>
                    <td className='px-3 py-4 tabular-nums'>{fa.format(student.evidenceCount)}</td>
                    <td className='px-3 py-4 tabular-nums'>{fa.format(student.masteryCount)}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <div className='mt-4 grid gap-3 md:hidden'>
              {filtered.map((student) => <article key={student.id} className='rounded-xl border bg-background p-4'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='min-w-0'><h3 className='truncate font-semibold'>{student.displayName}</h3><p className='mt-1 text-xs text-muted-foreground'>پایه {fa.format(student.grade)}</p></div>
                  <StudentStatus status={student.status} />
                </div>
                <div className='mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-xs'>
                  <div><p className='text-muted-foreground'>شواهد</p><p className='mt-1 font-semibold tabular-nums'>{fa.format(student.evidenceCount)}</p></div>
                  <div><p className='text-muted-foreground'>مهارت‌های ارزیابی‌شده</p><p className='mt-1 font-semibold tabular-nums'>{fa.format(student.masteryCount)}</p></div>
                </div>
              </article>)}
            </div>
          </>
        )}
      </section>

      <aside className='rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground'>
        ایجاد حساب و اتصال هویت دانش‌آموز از مسیر ثبت‌نام امن و توکن‌های دعوت انجام می‌شود؛ ساخت مستقیم حساب از این فهرست عمداً فعال نشده است.
      </aside>
    </div>
  );
}
