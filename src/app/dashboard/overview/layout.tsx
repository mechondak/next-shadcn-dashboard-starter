import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';

const statusCards = [
  { title: 'کتاب‌های درسی', description: 'فضای ذخیره‌سازی خصوصی آماده است؛ بارگذاری و پردازش هنوز به پنل متصل نشده.', icon: Icons.page, state: 'زیرساخت آماده' },
  { title: 'دانش‌آموزان', description: 'مدل هویت و پروفایل مرکزی موجود است؛ اتصال داشبورد مدیریتی در حال توسعه است.', icon: Icons.teams, state: 'در حال اتصال' },
  { title: 'مهارت‌های آموزشی', description: 'ساختار مهارت‌ها آماده است؛ انتشار فقط پس از تطبیق با کتاب رسمی انجام می‌شود.', icon: Icons.badgeCheck, state: 'نیازمند بازبینی' },
  { title: 'شواهد یادگیری', description: 'API ثبت شواهد و به‌روزرسانی تسلط آماده است؛ رابط مدیریت هنوز متصل نشده.', icon: Icons.trendingUp, state: 'API آماده' }
];

export default function OverViewLayout() {
  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-6' dir='rtl'>
        <header className='relative overflow-hidden rounded-2xl border bg-card p-6 sm:p-8'>
          <div className='pointer-events-none absolute -start-16 -top-24 size-64 rounded-full bg-primary/10 blur-3xl' />
          <div className='relative max-w-3xl space-y-3'>
            <p className='text-primary text-xs font-bold tracking-[0.18em]'>DANOOB · LEARNING INTELLIGENCE</p>
            <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>مرکز کنترل دانوب</h1>
            <p className='text-muted-foreground max-w-2xl text-sm leading-7 sm:text-base'>
              زیرساخت مدیریت یادگیری شخصی‌سازی‌شده؛ از محتوای رسمی و مهارت‌ها تا برنامه‌ریزی، ارزیابی و پایش پیشرفت دانش‌آموزان.
            </p>
          </div>
        </header>

        <section className='space-y-3'>
          <div className='flex items-center justify-between'>
            <h2 className='text-base font-semibold'>وضعیت زیرساخت‌های آموزشی</h2>
            <span className='text-muted-foreground text-xs'>محیط توسعه</span>
          </div>
          <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
            {statusCards.map((card) => {
              const Icon = card.icon;
              return (
                <article key={card.title} className='group rounded-xl border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md'>
                  <div className='flex items-start justify-between gap-3'>
                    <span className='flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'><Icon className='size-5' /></span>
                    <span className='rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground'>{card.state}</span>
                  </div>
                  <h3 className='mt-4 font-semibold'>{card.title}</h3>
                  <p className='text-muted-foreground mt-2 text-xs leading-6'>{card.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className='grid gap-3 lg:grid-cols-2'>
          <article className='rounded-xl border bg-card p-5'>
            <div className='flex items-center gap-2'><Icons.lock className='text-primary size-4' /><h2 className='font-semibold'>امنیت و دسترسی</h2></div>
            <p className='text-muted-foreground mt-2 text-sm leading-6'>ورود با Neon Auth، تأیید ایمیل و کنترل نقش مدیر در سمت سرور فعال شده است. ثبت‌نام عمومی غیرفعال است.</p>
          </article>
          <article className='rounded-xl border bg-card p-5'>
            <div className='flex items-center gap-2'><Icons.database className='text-primary size-4' /><h2 className='font-semibold'>اتصال داده‌ها</h2></div>
            <p className='text-muted-foreground mt-2 text-sm leading-6'>این داشبورد هنوز به داده‌های عملیاتی دانش‌آموزان و مدارس متصل نیست؛ تا زمان اتصال، شاخص ساختگی یا آماری نمایش داده نمی‌شود.</p>
          </article>
        </section>
      </div>
    </PageContainer>
  );
}