import { Metadata } from 'next';
import AuthForm from './auth-form';
import { InteractiveGridPattern } from './interactive-grid';

export const metadata: Metadata = { title: 'ورود | دانوب', description: 'ورود امن به پنل مدیریتی دانوب' };

export default function SignInViewPage() {
  return (
    <main className='relative grid min-h-screen overflow-hidden lg:grid-cols-2'>
      <section className='relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex'>
        <div className='relative z-10 flex items-center gap-3 text-xl font-bold'>
          <span className='flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground'>د</span> دانوب
        </div>
        <InteractiveGridPattern className='absolute inset-0 h-full w-full opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]' />
        <div className='relative z-10 max-w-lg space-y-4'>
          <p className='text-sm font-semibold tracking-widest text-primary'>DANOO B · LEARNING INTELLIGENCE</p>
          <h2 className='text-4xl font-bold leading-[1.4]'>هر دانش‌آموز، یک مسیر یادگیری هوشمند.</h2>
          <p className='text-sidebar-foreground/70 leading-8'>ابزارهای مدیریتی دانوب برای پشتیبانی از یادگیری عمیق، معلمان و خانواده‌ها.</p>
        </div>
        <p className='relative z-10 text-xs text-sidebar-foreground/50'>© {new Date().getFullYear()} DanooB</p>
      </section>
      <section className='flex items-center justify-center p-6 sm:p-10'>
        <div className='w-full max-w-md rounded-3xl border bg-card p-7 shadow-xl shadow-black/5 sm:p-9'><AuthForm initialMode='sign-in' /></div>
      </section>
    </main>
  );
}