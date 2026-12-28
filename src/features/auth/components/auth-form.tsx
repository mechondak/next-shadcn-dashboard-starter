'use client';

import { authClient } from '@/lib/auth/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AuthForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resetMode, setResetMode] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setPending(true);
    try {
      if (resetMode) {
        const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: '/auth/reset-password' });
        if (result.error) throw new Error(result.error.message || 'ارسال لینک بازیابی انجام نشد.');
        setNotice('اگر حسابی با این ایمیل وجود داشته باشد، راهنمای بازیابی گذرواژه ارسال می‌شود.');
        return;
      }

      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) throw new Error(result.error.message || 'ورود انجام نشد.');
      router.replace('/dashboard/overview');
      router.refresh();
    } catch (cause) {
      setError((cause as { message?: string }).message || 'عملیات انجام نشد. اطلاعات را بررسی و دوباره تلاش کنید.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className='w-full space-y-6' dir='rtl'>
      <div className='space-y-2 text-center'>
        <div className='mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20'>
          <span className='text-xl font-black'>د</span>
        </div>
        <h1 className='text-2xl font-bold tracking-tight'>{resetMode ? 'بازیابی گذرواژه' : 'ورود به پنل دانوب'}</h1>
        <p className='text-muted-foreground text-sm'>{resetMode ? 'ایمیل حساب خود را وارد کنید.' : 'سامانه مدیریت و پشتیبانی یادگیری هوشمند'}</p>
      </div>

      <form onSubmit={submit} className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='email'>ایمیل</Label>
          <Input id='email' type='email' value={email} onChange={(event) => setEmail(event.target.value)}
            required autoComplete='email' dir='ltr' placeholder='name@example.com' />
        </div>
        {!resetMode && (
          <div className='space-y-2'>
            <Label htmlFor='password'>گذرواژه</Label>
            <Input id='password' type='password' value={password} onChange={(event) => setPassword(event.target.value)}
              required minLength={8} autoComplete='current-password' dir='ltr' placeholder='گذرواژه حساب' />
          </div>
        )}
        <Button type='submit' className='w-full' disabled={pending}>
          {pending ? 'در حال انجام...' : resetMode ? 'ارسال راهنمای بازیابی' : 'ورود امن'}
        </Button>
      </form>

      {error && <p role='alert' className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'>{error}</p>}
      {notice && <p role='status' className='rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-foreground'>{notice}</p>}

      <button type='button' className='w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'
        onClick={() => { setResetMode(!resetMode); setError(''); setNotice(''); }}>
        {resetMode ? 'بازگشت به ورود' : 'گذرواژه را فراموش کرده‌اید؟'}
      </button>
      <p className='text-muted-foreground text-center text-xs leading-6'>ساخت حساب جدید فقط از طریق دعوت و تأیید مدیر سامانه انجام می‌شود.</p>
    </div>
  );
}