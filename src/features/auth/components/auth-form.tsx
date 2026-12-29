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
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'credentials' | 'verify'>('credentials');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resetMode, setResetMode] = useState(false);

  async function sendVerificationCode() {
    const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: 'email-verification' });
    if (result.error) throw new Error(result.error.message || 'ارسال کد تأیید انجام نشد.');
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setPending(true);
    try {
      if (step === 'verify') {
        const verified = await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() });
        if (verified.error) throw new Error(verified.error.message || 'کد تأیید معتبر نیست.');
        router.replace('/dashboard/overview');
        router.refresh();
        return;
      }

      if (resetMode) {
        const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: '/auth/reset-password' });
        if (result.error) throw new Error(result.error.message || 'ارسال لینک بازیابی انجام نشد.');
        setNotice('اگر حسابی با این ایمیل وجود داشته باشد، راهنمای بازیابی گذرواژه ارسال می‌شود.');
        return;
      }

      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        const code = String(result.error.code ?? '').toUpperCase();
        const message = String(result.error.message ?? '');
        const status = Number((result.error as { status?: number }).status ?? 0);
        const requiresVerification =
          status === 403 ||
          code.includes('EMAIL_NOT_VERIFIED') ||
          code.includes('EMAIL_VERIFICATION_REQUIRED') ||
          /email verification required|email not verified|email is not verified/i.test(message);
        if (requiresVerification) {
          await sendVerificationCode();
          setStep('verify');
          setOtp('');
          setNotice('کد تأیید به ایمیل شما ارسال شد. صندوق ورودی و پوشه هرزنامه را بررسی کنید.');
          return;
        }
        throw new Error(result.error.message || 'ورود انجام نشد.');
      }
      router.replace('/dashboard/overview');
      router.refresh();
    } catch (cause) {
      setError((cause as { message?: string }).message || 'عملیات انجام نشد. اطلاعات را بررسی و دوباره تلاش کنید.');
    } finally {
      setPending(false);
    }
  }

  async function beginVerification() {
    setError('');
    setNotice('');
    setPending(true);
    try {
      await sendVerificationCode();
      setStep('verify');
      setOtp('');
      setNotice('کد تأیید به ایمیل شما ارسال شد. صندوق ورودی و پوشه هرزنامه را بررسی کنید.');
    } catch (cause) {
      setError((cause as { message?: string }).message || 'ارسال کد تأیید انجام نشد.');
    } finally {
      setPending(false);
    }
  }

  async function resendCode() {
    setError('');
    setNotice('');
    setPending(true);
    try {
      await sendVerificationCode();
      setNotice('کد تأیید جدید ارسال شد. صندوق ورودی و پوشه هرزنامه را بررسی کنید.');
    } catch (cause) {
      setError((cause as { message?: string }).message || 'ارسال مجدد کد انجام نشد.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className='w-full space-y-6' dir='rtl'>
      <div className='space-y-2 text-center'>
        <div className='mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20'><span className='text-xl font-black'>د</span></div>
        <h1 className='text-2xl font-bold tracking-tight'>
          {step === 'verify' ? 'تأیید ایمیل' : resetMode ? 'بازیابی گذرواژه' : 'ورود به پنل دانوب'}
        </h1>
        <p className='text-muted-foreground text-sm'>
          {step === 'verify' ? 'کد ارسال‌شده به ایمیل را وارد کنید.' : resetMode ? 'ایمیل حساب خود را وارد کنید.' : 'سامانه مدیریت و پشتیبانی یادگیری هوشمند'}
        </p>
      </div>

      <form onSubmit={submit} className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='email'>ایمیل</Label>
          <Input id='email' type='email' value={email} onChange={(event) => setEmail(event.target.value)}
            required autoComplete='email' dir='ltr' placeholder='name@example.com' disabled={step === 'verify'} />
        </div>

        {step === 'verify' ? (
          <div className='space-y-2'>
            <Label htmlFor='otp'>کد تأیید ایمیل</Label>
            <Input id='otp' inputMode='numeric' autoComplete='one-time-code' maxLength={6} required dir='ltr'
              className='text-center text-lg tracking-[0.35em]' value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder='کد ۶ رقمی' />
          </div>
        ) : !resetMode ? (
          <div className='space-y-2'>
            <Label htmlFor='password'>گذرواژه</Label>
            <Input id='password' type='password' value={password} onChange={(event) => setPassword(event.target.value)}
              required minLength={8} autoComplete='current-password' dir='ltr' placeholder='گذرواژه حساب' />
          </div>
        ) : null}

        <Button type='submit' className='w-full' disabled={pending || (step === 'verify' && otp.length < 6)}>
          {pending ? 'در حال انجام...' : step === 'verify' ? 'تأیید ایمیل و ورود' : resetMode ? 'ارسال راهنمای بازیابی' : 'ورود امن'}
        </Button>
      </form>

      {step === 'credentials' && !resetMode && (
        <Button type='button' variant='ghost' className='w-full' onClick={beginVerification} disabled={pending}>
          ارسال کد تأیید به ایمیل
        </Button>
      )}
      {step === 'verify' && <Button type='button' variant='ghost' className='w-full' onClick={resendCode} disabled={pending}>ارسال مجدد کد</Button>}
      {error && <p role='alert' className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'>{error}</p>}
      {notice && <p role='status' className='rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-foreground'>{notice}</p>}

      <button type='button' className='w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'
        onClick={() => {
          if (step === 'verify') {
            setStep('credentials');
            setOtp('');
          } else {
            setResetMode(!resetMode);
          }
          setError('');
          setNotice('');
        }}>
        {resetMode || step === 'verify' ? 'بازگشت به ورود' : 'گذرواژه را فراموش کرده‌اید؟'}
      </button>
      <p className='text-muted-foreground text-center text-xs leading-6'>ساخت حساب جدید فقط از طریق دعوت و تأیید مدیر سامانه انجام می‌شود.</p>
    </div>
  );
}