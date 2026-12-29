import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata = { title: 'دسترسی محدود | دانوب', robots: { index: false, follow: false } };

export default function AccessDeniedPage() {
  return (
    <main className='flex min-h-screen items-center justify-center p-6'>
      <section className='w-full max-w-md space-y-5 rounded-3xl border bg-card p-8 text-center shadow-xl shadow-black/5' dir='rtl'>
        <div className='mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted text-2xl font-black'>د</div>
        <h1 className='text-2xl font-bold'>دسترسی شما هنوز فعال نیست</h1>
        <p className='text-muted-foreground text-sm leading-7'>حساب شما احراز هویت شده است، اما نقش مدیر سامانه برای آن ثبت نشده. برای دریافت دسترسی با مدیر اصلی دانوب تماس بگیرید.</p>
        <Link href='/auth/sign-in' className={cn(buttonVariants(), 'w-full')}>بازگشت به ورود</Link>
      </section>
    </main>
  );
}
