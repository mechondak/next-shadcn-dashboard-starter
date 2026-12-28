import { Metadata } from 'next';
import ResetPasswordForm from '@/features/auth/components/reset-password-form';

export const metadata: Metadata = { title: 'بازیابی گذرواژه | دانوب', robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const params = await searchParams;
  return (
    <main className='flex min-h-screen items-center justify-center p-6'>
      <div className='w-full max-w-md space-y-6 rounded-3xl border bg-card p-8 shadow-xl shadow-black/5' dir='rtl'>
        <div className='space-y-2 text-center'>
          <div className='mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-xl font-black text-primary-foreground'>د</div>
          <h1 className='text-2xl font-bold'>تنظیم گذرواژه جدید</h1>
          <p className='text-muted-foreground text-sm'>برای حساب دانوب خود یک گذرواژه امن انتخاب کنید.</p>
        </div>
        {params.error && <p role='alert' className='text-destructive text-sm'>پیوند بازیابی معتبر نیست یا منقضی شده است.</p>}
        <ResetPasswordForm token={params.token ?? ''} />
      </div>
    </main>
  );
}