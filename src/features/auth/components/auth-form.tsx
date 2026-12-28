'use client';

import { authClient } from '@/lib/auth/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type AuthMode = 'sign-in' | 'sign-up';

export default function AuthForm({ initialMode }: { initialMode: AuthMode }) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<'credentials' | 'verify'>('credentials');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setPending(true);
    try {
      if (step === 'verify') {
        const result = await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() });
        if (result.error) throw new Error(result.error.message || 'کد تأیید معتبر نیست.');
        router.replace('/dashboard/overview');
        router.refresh();
        return;
      }

      if (mode === 'sign-up') {
        const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
        if (result.error) throw new Error(result.error.message || 'ثبت‌نام انجام نشد.');
        const sent = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: 'email-verification' });
        if (sent.error) throw new Error(sent.error.message || 'ارسال کد تأیید انجام نشد.');
        setStep('verify');
        setNotice('کد تأیید به ایمیل شما ارسال شد. کد را وارد کنید تا حساب فعال شود.');
        return;
      }

      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) throw new Error(result.error.message || 'ورود انجام نشد.');
      router.replace('/dashboard/overview');
      router.refresh();
    } catch (cause) {
      const authError = cause as { message?: string };
      setError(authError.message || 'عملیات انجام نشد. اطلاعات را بررسی و دوباره تلاش کنید.');
    } finally {
      setPending(false);
    }
  }

  async function resendCode() {
    setError('');
    setNotice('');
    setPending(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: 'email-verification' });
      if (result.error) throw new Error(result.error.message || 'ارسال مجدد کد انجام نشد.');
      setNotice('کد تأیید جدید ارسال شد.');
    } catch (cause) {
      setError((cause as { message?: string }).message || 'ارسال مجدد کد انجام نشد.');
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
        <h1 className='text-2xl font-bold tracking-tight'>
          {step === 'verify' ? 'تأیید ایمیل' : mode === 'sign-in' ? 'ورود به پنل دانوب' : 'ساخت حساب دانوب'}
        </h1>
        <p className='text-muted-foreground text-sm'>
          {step === 'verify' ? 'کد ارسال‌شده به ایمیل را وارد کنید.' : 'سامانه مدیریت و پشتیبانی یادگیری هوشمند'}
        </p>
      </div>

      <form onSubmit={submit} className='space-y-4'>
        {step === 'verify' ? (
          <>
            <div className='space-y-2'>
              <Label htmlFor='otp'>کد تأیید ایمیل</Label>
              <Input id='otp' inputMode='numeric' autoComplete='one-time-code' maxLength={6}
                value={otp} onChange={(event) => setOtp(event.target.value.replace(/\\D/g, '').slice(0, 6))}
                placeholder='کد ۶ رقمی' required dir='ltr' className='text-center text-lg tracking-[0.35em]' />
              <p className='text-muted-foreground text-xs' dir='ltr'>{email}</p>
            </div>
            <Button type='submit' className='w-full' disabled={pending || otp.length < 6}>
              {pending ? 'در حال بررسی...' : 'تأیید و ادامه'}
            </Button>
            <Button type='button' variant='ghost' className='w-full' onClick={resendCode} disabled={pending}>ارسال مجدد کد</Button>
          </>
        ) : (
          <>
            {mode === 'sign-up' && (
              <div className='space-y-2'>
                <Label htmlFor='name'>نام و نام خانوادگی</Label>
                <Input id='name' value={name} onChange={(event) => setName(event.target.value)} required autoComplete='name' />
              </div>
            )}
            <div className='space-y-2'>
              <Label htmlFor='email'>ایمیل</Label>
              <Input id='email' type='email' value={email} onChange={(event) => setEmail(event.target.value)}
                required autoComplete='email' dir='ltr' placeholder='name@example.com' />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='password'>گذرواژه</Label>
              <Input id='password' type='password' value={password} onChange={(event) => setPassword(event.target.value)}
                required minLength={8} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                dir='ltr' placeholder='حداقل ۸ کاراکتر' />
            </div>
            <Button type='submit' className='w-full' disabled={pending}>
              {pending ? 'در حال انجام...' : mode === 'sign-in' ? 'ورود امن' : 'ایجاد حساب'}
            </Button>
          </>
        )}
      </form>

      {error && <p role='alert' className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'>{error}</p>}
      {notice && <p role='status' className='rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-foreground'>{notice}</p>}

      {step === 'credentials' && (
        <div className='text-center text-sm text-muted-foreground'>
          {mode === 'sign-in' ? 'حساب کاربری ندارید؟' : 'قبلاً حساب ساخته‌اید؟'}{' '}
          <button type='button' className='font-semibold text-primary underline-offset-4 hover:underline'
            onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError(''); setNotice(''); }}>
            {mode === 'sign-in' ? 'ثبت‌نام' : 'ورود'}
          </button>
        </div>
      )}
      {step === 'verify' && (
        <button type='button' className='w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'
          onClick={() => { setStep('credentials'); setOtp(''); setError(''); setNotice(''); }}>
          بازگشت به فرم ورود
        </button>
      )}
    </div>
  );
}