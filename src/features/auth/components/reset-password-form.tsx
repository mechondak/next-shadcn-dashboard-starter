'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('گذرواژه و تکرار آن یکسان نیستند.');
      return;
    }
    setPending(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error(result.error.message || 'بازیابی گذرواژه انجام نشد.');
      router.replace('/auth/sign-in?password-reset=success');
    } catch (cause) {
      setError((cause as { message?: string }).message || 'پیوند بازیابی معتبر نیست یا منقضی شده است.');
    } finally {
      setPending(false);
    }
  }

  if (!token) return <p role='alert' className='text-destructive text-sm'>پیوند بازیابی معتبر نیست یا منقضی شده است. دوباره درخواست بازیابی کنید.</p>;

  return (
    <form onSubmit={submit} className='w-full space-y-4' dir='rtl'>
      <div className='space-y-2'><Label htmlFor='new-password'>گذرواژه جدید</Label>
        <Input id='new-password' type='password' minLength={8} required autoComplete='new-password' dir='ltr' value={password} onChange={e => setPassword(e.target.value)} /></div>
      <div className='space-y-2'><Label htmlFor='confirm-password'>تکرار گذرواژه جدید</Label>
        <Input id='confirm-password' type='password' minLength={8} required autoComplete='new-password' dir='ltr' value={confirm} onChange={e => setConfirm(e.target.value)} /></div>
      {error && <p role='alert' className='text-destructive text-sm'>{error}</p>}
      <Button className='w-full' type='submit' disabled={pending}>{pending ? 'در حال ذخیره...' : 'ثبت گذرواژه جدید'}</Button>
    </form>
  );
}