'use client';

import { useMemo, useState } from 'react';
import type { AdminUserRow } from '@/features/users/api/neon-data';

const fa = new Intl.NumberFormat('fa-IR');
const roleNames: Record<string, string> = { platform_admin: 'مدیر کل دانوب', school_admin: 'مدیر مدرسه', teacher: 'معلم', support: 'پشتیبان آموزشی', student: 'دانش‌آموز', guardian: 'والد / سرپرست' };
const statusNames: Record<string, string> = { active: 'فعال', inactive: 'غیرفعال', suspended: 'معلق', invited: 'دعوت‌شده' };

export default function UsersDirectory({ users }: { users: AdminUserRow[] | null }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const filtered = useMemo(() => (users ?? []).filter((user) => {
    const value = (user.displayName + ' ' + (user.email ?? '') + ' ' + user.roles.join(' ')).toLocaleLowerCase('fa-IR');
    return value.includes(search.trim().toLocaleLowerCase('fa-IR')) && (status === 'all' || user.status === status);
  }), [users, search, status]);
  const active = (users ?? []).filter((user) => user.status === 'active').length;
  const suspended = (users ?? []).filter((user) => user.status === 'suspended').length;
  const roleCount = new Set((users ?? []).flatMap((user) => user.roles)).size;
  return <div className='min-w-0 space-y-5' dir='rtl'>
    <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
      <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>حساب‌های مرکزی</p><p className='mt-3 text-2xl font-bold tabular-nums'>{users === null ? '—' : fa.format(users.length)}</p></article>
      <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>حساب فعال</p><p className='mt-3 text-2xl font-bold tabular-nums'>{users === null ? '—' : fa.format(active)}</p></article>
      <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>حساب معلق</p><p className='mt-3 text-2xl font-bold tabular-nums'>{users === null ? '—' : fa.format(suspended)}</p></article>
      <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>نقش‌های تخصیص‌یافته</p><p className='mt-3 text-2xl font-bold tabular-nums'>{users === null ? '—' : fa.format(roleCount)}</p></article>
    </section>
    <section className='rounded-2xl border bg-card p-4 sm:p-5'>
      <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'><div><h2 className='font-semibold'>فهرست حساب‌های مرکزی</h2><p className='mt-1 text-xs leading-6 text-muted-foreground'>هویت مرکزی و نقش‌های ثبت‌شده؛ این نسخه فقط خواندنی است.</p></div>
        <div className='flex min-w-0 flex-col gap-2 sm:flex-row'><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='جست‌وجوی نام، ایمیل یا نقش...' className='h-10 min-w-0 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary sm:w-72'/><select value={status} onChange={(event) => setStatus(event.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm'><option value='all'>همه وضعیت‌ها</option>{Object.entries(statusNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
      </div>
      {users === null ? <div className='mt-5 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground'>اطلاعات حساب‌ها در دسترس نیست؛ اتصال امن پایگاه داده را بررسی کن.</div>
        : filtered.length === 0 ? <div className='mt-5 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground'>{users.length ? 'نتیجه‌ای پیدا نشد.' : 'هنوز حسابی در هویت مرکزی ثبت نشده است.'}</div>
        : <>
          <div className='mt-5 hidden overflow-x-auto md:block'><table className='w-full min-w-[720px] text-right text-sm'><thead className='border-y bg-muted/35 text-xs text-muted-foreground'><tr><th className='px-3 py-3 font-medium'>نام</th><th className='px-3 py-3 font-medium'>ایمیل</th><th className='px-3 py-3 font-medium'>نقش‌ها</th><th className='px-3 py-3 font-medium'>وضعیت</th><th className='px-3 py-3 font-medium'>تاریخ ایجاد</th></tr></thead><tbody className='divide-y'>{filtered.map((user) => <tr key={user.id} className='hover:bg-muted/25'><td className='px-3 py-4 font-medium'>{user.displayName}</td><td className='px-3 py-4 text-xs text-muted-foreground' dir='ltr'>{user.email ?? '—'}</td><td className='px-3 py-4'><div className='flex flex-wrap gap-1.5'>{user.roles.length ? user.roles.map((role) => <span key={role} className='rounded-full border bg-muted/50 px-2 py-1 text-[10px]'>{roleNames[role] ?? role}</span>) : <span className='text-xs text-muted-foreground'>بدون نقش مدرسه‌ای</span>}</div></td><td className='px-3 py-4'><span className='rounded-full border bg-muted px-2.5 py-1 text-[10px]'>{statusNames[user.status] ?? user.status}</span></td><td className='px-3 py-4 text-xs text-muted-foreground'>{new Date(user.createdAt).toLocaleDateString('fa-IR')}</td></tr>)}</tbody></table></div>
          <div className='mt-4 grid gap-3 md:hidden'>{filtered.map((user) => <article key={user.id} className='rounded-xl border bg-background p-4'><div className='flex items-start justify-between gap-3'><div className='min-w-0'><h3 className='truncate font-semibold'>{user.displayName}</h3><p className='mt-1 break-all text-xs text-muted-foreground' dir='ltr'>{user.email ?? '—'}</p></div><span className='shrink-0 rounded-full border bg-muted px-2 py-1 text-[10px]'>{statusNames[user.status] ?? user.status}</span></div><div className='mt-3 flex flex-wrap gap-1.5'>{user.roles.length ? user.roles.map((role) => <span key={role} className='rounded-full border bg-muted/50 px-2 py-1 text-[10px]'>{roleNames[role] ?? role}</span>) : <span className='text-xs text-muted-foreground'>بدون نقش مدرسه‌ای</span>}</div></article>)}</div>
        </>}
    </section>
    <aside className='rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground'>تغییر نقش، تعلیق حساب و دعوت کاربر تا زمان تکمیل کنترل دسترسی، تأیید هویت و گردش‌کار ممیزی غیرفعال نگه داشته شده‌اند.</aside>
  </div>;
}
