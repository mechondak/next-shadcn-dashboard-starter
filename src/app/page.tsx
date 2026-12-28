import { auth } from '@/lib/auth/server';
import { redirect } from 'next/navigation';

export default async function Page() {
  const { data: session } = await auth.getSession();
  redirect(session?.user ? '/dashboard/overview' : '/auth/sign-in');
}