'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CurriculumReviewRow, EnrollmentRequestRow, ProcessingJobRow, SafetyCaseRow } from '@/features/operations/api/data';

const fa = new Intl.NumberFormat('fa-IR');
const date = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' });

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className='rounded-2xl border border-dashed bg-muted/15 p-8 text-center'><div className='mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-xl text-primary'>✓</div><h3 className='mt-3 font-semibold'>{title}</h3><p className='mx-auto mt-2 max-w-lg text-xs leading-6 text-muted-foreground'>{detail}</p></div>;
}
function ErrorState({ detail }: { detail: string }) {
  return <div role='alert' className='rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm'><strong>اطلاعات بارگذاری نشد</strong><p className='mt-1 text-xs leading-6 text-muted-foreground'>{detail}</p></div>;
}
function Summary({ label, value, tone = 'default' }: { label: string; value: number; tone?: 'default' | 'warning' | 'danger' }) {
  const style = tone === 'danger' ? 'text-destructive' : tone === 'warning' ? 'text-amber-600 dark:text-amber-300' : 'text-foreground';
  return <article className='rounded-2xl border bg-card p-4'><p className='text-xs text-muted-foreground'>{label}</p><p className={'mt-2 text-2xl font-black tabular-nums ' + style}>{fa.format(value)}</p></article>;
}
function ActionButton({ children, disabled, onClick, variant = 'primary' }: { children: React.ReactNode; disabled?: boolean; onClick: () => void; variant?: 'primary' | 'danger' | 'outline' }) {
  const style = variant === 'danger' ? 'bg-destructive text-destructive-foreground hover:opacity-90' : variant === 'outline' ? 'border bg-background hover:bg-muted' : 'bg-primary text-primary-foreground hover:opacity-90';
  return <button type='button' disabled={disabled} onClick={onClick} className={'inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ' + style}>{children}</button>;
}

export function EnrollmentQueue({ requests }: { requests: EnrollmentRequestRow[] | null }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  if (requests === null) return <ErrorState detail='اتصال امن به Neon برقرار نیست؛ هیچ داده‌ای جایگزین نشده است.' />;
  const pending = requests.filter((r) => r.status === 'pending');
  async function review(id: string, decision: 'approve' | 'reject') {
    if (decision === 'approve' && !window.confirm('درخواست تأیید شود و پروفایل دانش‌آموز ساخته شود؟')) return;
    setBusy(id); setError(''); setNotice('');
    try {
      const response = await fetch('/api/enrollment-requests/' + id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision, note: notes[id] ?? '' }) });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'ثبت تصمیم انجام نشد.');
      setNotice(decision === 'approve' ? 'درخواست تأیید و پروفایل دانش‌آموز ایجاد شد.' : 'درخواست رد شد.');
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'خطای غیرمنتظره.'); }
    finally { setBusy(''); }
  }
  return <div className='min-w-0 space-y-5' dir='rtl'>
    <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'><Summary label='در صف بررسی' value={pending.length} tone='warning'/><Summary label='تأییدشده' value={requests.filter((r)=>r.status==='approved').length}/><Summary label='ردشده' value={requests.filter((r)=>r.status==='rejected').length}/><Summary label='کل درخواست‌ها' value={requests.length}/></section>
    {error && <ErrorState detail={error}/ >}{notice && <p role='status' className='rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-300'>{notice}</p>}
    <section className='space-y-3'><div className='flex items-center justify-between gap-3'><div><h2 className='font-semibold'>درخواست‌های جدید</h2><p className='mt-1 text-xs text-muted-foreground'>تأیید، پروفایل دانش‌آموز را می‌سازد و در صورت تعیین کلاس در آن ثبت‌نام می‌کند.</p></div><span className='rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-700 dark:text-amber-300'>{fa.format(pending.length)} در انتظار</span></div>
      {pending.length === 0 ? <EmptyState title='درخواست معلقی وجود ندارد' detail='درخواست‌های جدید ثبت‌نام پس از ارسال در این صف نمایش داده می‌شوند.'/> : pending.map((r)=><article key={r.id} className='min-w-0 rounded-2xl border bg-card p-4 sm:p-5'><div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'><div className='min-w-0'><h3 className='font-semibold'>{r.displayName}</h3><p className='mt-1 text-xs text-muted-foreground'>{r.schoolName} · {r.academicYear}</p></div><span className='w-fit rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[11px] text-amber-700 dark:text-amber-300'>پایه {fa.format(r.grade)}</span></div><div className='mt-4 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3'><p>ثبت‌کننده: {r.applicantName}</p><p>کلاس: {r.classroomName ?? 'هنوز تعیین نشده'}</p><p>زمان درخواست: {date.format(new Date(r.requestedAt))}</p></div><label className='mt-4 grid gap-1.5 text-xs font-medium'>یادداشت بررسی <input value={notes[r.id] ?? ''} onChange={(e)=>setNotes((v)=>({...v,[r.id]:e.target.value}))} maxLength={1000} placeholder='اختیاری؛ دلیل رد یا توضیح تأیید...' className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'/></label><div className='mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end'><ActionButton variant='danger' disabled={busy===r.id} onClick={()=>review(r.id,'reject')}>{busy===r.id?'در حال ثبت...':'رد درخواست'}</ActionButton><ActionButton disabled={busy===r.id} onClick={()=>review(r.id,'approve')}>{busy===r.id?'در حال ثبت...':'تأیید و ایجاد پروفایل'}</ActionButton></div></article>)}
    </section>
    <section className='rounded-2xl border bg-card p-4'><h2 className='font-semibold'>سوابق بررسی</h2><div className='mt-3 divide-y'>{requests.filter((r)=>r.status!=='pending').slice(0,20).map((r)=><div key={r.id} className='flex flex-col gap-1 py-3 text-xs sm:flex-row sm:items-center sm:justify-between'><span className='font-medium'>{r.displayName} · پایه {fa.format(r.grade)} · {r.schoolName}</span><span className='text-muted-foreground'>{r.status==='approved'?'تأیید شده':r.status==='rejected'?'رد شده':'لغو شده'}{r.reviewNote?' · '+r.reviewNote:''}</span></div>)}{requests.every((r)=>r.status==='pending')&&<p className='py-4 text-xs text-muted-foreground'>هنوز سابقه‌ای برای نمایش وجود ندارد.</p>}</div></section>
  </div>;
}

export function SafetyQueue({ cases }: { cases: SafetyCaseRow[] | null }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string,string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  if (cases === null) return <ErrorState detail='اتصال امن به Neon برقرار نیست؛ هیچ داده‌ای جایگزین نشده است.' />;
  const open = cases.filter((c)=>!['resolved','closed'].includes(c.status));
  const critical = open.filter((c)=>c.severity==='critical'||c.severity==='high').length;
  async function update(id:string,status:'reviewing'|'resolved') {
    const note=(notes[id]??'').trim();
    if(note.length<3){setError('برای ثبت پیگیری، حداقل یک یادداشت سه‌حرفی وارد کن.');return;}
    if(status==='resolved'&&!window.confirm('این پرونده به‌عنوان رسیدگی‌شده بسته شود؟'))return;
    setBusy(id);setError('');setNotice('');
    try{
      const response=await fetch('/api/safety-cases/'+id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({status,note})});
      const payload=await response.json() as {error?:string};if(!response.ok)throw new Error(payload.error??'ثبت تغییر انجام نشد.');
      setNotice(status==='resolved'?'پرونده بسته شد.':'پرونده به نام مدیر فعلی در حال بررسی ثبت شد.');router.refresh();
    }catch(cause){setError(cause instanceof Error?cause.message:'خطای غیرمنتظره.');}finally{setBusy('');}
  }
  const severityLabel:Record<string,string>={critical:'بحرانی',high:'زیاد',medium:'متوسط',low:'کم'};
  return <div className='min-w-0 space-y-5' dir='rtl'>
    <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'><Summary label='پرونده‌های باز' value={open.length} tone='warning'/><Summary label='اولویت بالا و بحرانی' value={critical} tone='danger'/><Summary label='در حال بررسی' value={cases.filter((c)=>c.status==='reviewing').length}/><Summary label='مختومه' value={cases.filter((c)=>['resolved','closed'].includes(c.status)).length}/></section>
    <aside className='rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-6 text-muted-foreground'>این صفحه فقط برای مدیران مجاز است. اطلاعات پرونده محرمانه است؛ یادداشت‌ها در گزارش ممیزی ثبت می‌شوند. این سامانه جایگزین رسیدگی انسانی و پروتکل‌های حمایتی مدرسه نیست.</aside>
    {error&&<ErrorState detail={error}/ >}{notice&&<p role='status' className='rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-300'>{notice}</p>}
    <section className='space-y-3'><div><h2 className='font-semibold'>صف پیگیری محرمانه</h2><p className='mt-1 text-xs text-muted-foreground'>پرونده‌های باز بر اساس شدت مرتب شده‌اند.</p></div>
      {open.length===0?<EmptyState title='پرونده بازی وجود ندارد' detail='در صورت ثبت هشدار توسط سامانه، پرونده در این بخش نمایش داده می‌شود.'/>:open.map((c)=><article key={c.id} className='rounded-2xl border bg-card p-4 sm:p-5'><div className='flex flex-wrap items-center justify-between gap-2'><div className='flex items-center gap-2'><h3 className='font-semibold'>{c.studentName}</h3><span className='text-xs text-muted-foreground'>پایه {fa.format(c.grade)}</span></div><span className={'rounded-full border px-3 py-1 text-[11px] '+(c.severity==='critical'?'border-destructive/30 bg-destructive/10 text-destructive':c.severity==='high'?'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300':'border-border bg-muted text-muted-foreground')}>{severityLabel[c.severity]??c.severity} · {c.category}</span></div><p className='mt-3 whitespace-pre-wrap text-sm leading-7'>{c.summary}</p><p className='mt-2 text-[11px] text-muted-foreground'>ثبت: {date.format(new Date(c.createdAt))} · وضعیت: {c.status==='reviewing'?'در حال بررسی':'باز'}</p><label className='mt-4 grid gap-1.5 text-xs font-medium'>یادداشت پیگیری الزامی<input value={notes[c.id]??''} onChange={(e)=>setNotes((v)=>({...v,[c.id]:e.target.value}))} maxLength={2000} placeholder='اقدام انجام‌شده، ارجاع به پشتیبان یا نتیجه بررسی...' className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'/></label><div className='mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end'><ActionButton variant='outline' disabled={busy===c.id} onClick={()=>update(c.id,'reviewing')}>ثبت در حال بررسی</ActionButton><ActionButton disabled={busy===c.id} onClick={()=>update(c.id,'resolved')}>ثبت رسیدگی و بستن پرونده</ActionButton></div></article>)}
    </section>
  </div>;
}

export function CurriculumReviewQueue({ chunks }: { chunks: CurriculumReviewRow[] | null }) {
  const router=useRouter();const [notes,setNotes]=useState<Record<string,string>>({});const [busy,setBusy]=useState('');const [error,setError]=useState('');const [notice,setNotice]=useState('');
  if(chunks===null)return <ErrorState detail='اتصال امن به Neon برقرار نیست؛ هیچ داده‌ای جایگزین نشده است.'/>;
  async function review(id:string,decision:'approve'|'reject'){
    if(decision==='approve'&&!window.confirm('این بخش محتوایی تأیید شود؟'))return;
    setBusy(id);setError('');setNotice('');
    try{const response=await fetch('/api/curriculum/chunks/'+id+'/review',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({decision,note:notes[id]??''})});const payload=await response.json() as {error?:string};if(!response.ok)throw new Error(payload.error??'ثبت بررسی انجام نشد.');setNotice(decision==='approve'?'بخش محتوا تأیید شد.':'بخش محتوا رد شد.');router.refresh();}
    catch(cause){setError(cause instanceof Error?cause.message:'خطای غیرمنتظره.');}finally{setBusy('');}
  }
  return <div className='min-w-0 space-y-5' dir='rtl'>
    <section className='grid grid-cols-2 gap-3 xl:grid-cols-3'><Summary label='در انتظار بازبینی' value={chunks.filter((c)=>c.reviewStatus==='pending').length} tone='warning'/><Summary label='تأییدشده' value={chunks.filter((c)=>c.reviewStatus==='accepted').length}/><Summary label='ردشده' value={chunks.filter((c)=>c.reviewStatus==='rejected').length}/></section>
    <aside className='rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-6 text-muted-foreground'>تأیید یک بخش به معنی انتشار خودکار مهارت آموزشی نیست. انتشار و فعال‌سازی مهارت‌ها همچنان نیازمند نگاشت و تأیید آموزشی جداگانه است.</aside>
    {error&&<ErrorState detail={error}/ >}{notice&&<p role='status' className='rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-300'>{notice}</p>}
    <section className='space-y-3'><div><h2 className='font-semibold'>صف بررسی محتوای استخراج‌شده</h2><p className='mt-1 text-xs text-muted-foreground'>متن استخراج‌شده از کتاب‌ها را پیش از استفاده آموزشی بازبینی کن.</p></div>
      {chunks.length===0?<EmptyState title='محتوایی برای بازبینی وجود ندارد' detail='پس از پردازش کتاب‌ها و استخراج بخش‌ها، موارد نیازمند بازبینی در این صف قرار می‌گیرند.'/>:chunks.map((c)=><article key={c.chunkId} className='rounded-2xl border bg-card p-4 sm:p-5'><div className='flex flex-wrap items-start justify-between gap-3'><div className='min-w-0'><h3 className='font-semibold'>{c.bookTitle}</h3><p className='mt-1 text-xs text-muted-foreground'>پایه {fa.format(c.grade)} · {c.academicYear} · صفحه {fa.format(c.pageStart)} تا {fa.format(c.pageEnd)}</p><p className='mt-1 text-xs text-muted-foreground'>{[c.chapterTitle,c.lessonTitle,c.sectionTitle].filter(Boolean).join(' / ')||'بدون عنوان بخش'}</p></div><span className='rounded-full border bg-muted px-3 py-1 text-[10px]'>{c.reviewStatus==='pending'?'در انتظار':c.reviewStatus==='accepted'?'تأییدشده':'ردشده'}</span></div><div className='mt-4 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl bg-muted/35 p-4 text-xs leading-7'>{c.contentText}</div><p className='mt-2 text-[10px] text-muted-foreground'>نوع محتوا: {c.contentType} · برآورد توکن: {c.estimatedTokens===null?'—':fa.format(c.estimatedTokens)}</p>{c.reviewStatus==='pending'&&<><label className='mt-3 grid gap-1.5 text-xs font-medium'>یادداشت بازبینی (اختیاری)<input value={notes[c.chunkId]??''} onChange={(e)=>setNotes((v)=>({...v,[c.chunkId]:e.target.value}))} maxLength={1000} placeholder='اصلاح یا دلیل رد...' className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'/></label><div className='mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end'><ActionButton variant='danger' disabled={busy===c.chunkId} onClick={()=>review(c.chunkId,'reject')}>رد بخش</ActionButton><ActionButton disabled={busy===c.chunkId} onClick={()=>review(c.chunkId,'approve')}>{busy===c.chunkId?'در حال ثبت...':'تأیید محتوای بخش'}</ActionButton></div></>}</article>)}
    </section>
  </div>;
}

export function ProcessingJobsQueue({ jobs }: { jobs: ProcessingJobRow[] | null }) {
  if (jobs === null) return <ErrorState detail='اتصال امن به Neon برقرار نیست؛ هیچ داده‌ای جایگزین نشده است.'/>;
  const queued=jobs.filter((j)=>j.status==='queued').length;
  const running=jobs.filter((j)=>j.status==='running').length;
  const failed=jobs.filter((j)=>j.status==='failed').length;
  const label:Record<string,string>={queued:'در صف',running:'در حال پردازش',succeeded:'موفق',review_required:'نیازمند بازبینی',failed:'ناموفق',cancelled:'لغوشده'};
  return <div className='min-w-0 space-y-5' dir='rtl'>
    <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'><Summary label='در صف پردازش' value={queued} tone='warning'/><Summary label='در حال اجرا' value={running}/><Summary label='ناموفق' value={failed} tone='danger'/><Summary label='کل کارهای ثبت‌شده' value={jobs.length}/></section>
    <aside className='rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-6 text-muted-foreground'>این صفحه وضعیت صف را نشان می‌دهد. Worker استخراج PDF هنوز باید جداگانه مستقر و به این صف متصل شود؛ ایجاد job به‌تنهایی به معنی تبدیل خودکار کتاب نیست.</aside>
    <section className='rounded-2xl border bg-card p-4 sm:p-5'><div className='flex items-center justify-between gap-2'><div><h2 className='font-semibold'>کارهای پردازش کتاب</h2><p className='mt-1 text-xs text-muted-foreground'>آخرین ۱۰۰ کار پردازش، همراه با مرحله، تعداد تلاش و خطا.</p></div><span className='text-xs text-muted-foreground'>به‌روزرسانی با بارگذاری صفحه</span></div>
      {jobs.length===0?<div className='mt-4'><EmptyState title='هنوز کار پردازشی ثبت نشده است' detail='پس از بارگذاری PDF، یک job با وضعیت «در صف» ایجاد می‌شود.'/></div>:<div className='mt-4 space-y-3'>{jobs.map((j)=><article key={j.id} className='rounded-xl border p-4'><div className='flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between'><div className='min-w-0'><h3 className='font-semibold'>{j.title}</h3><p className='mt-1 text-xs text-muted-foreground'>پایه {fa.format(j.grade)} · {j.academicYear}</p></div><span className={'w-fit rounded-full border px-3 py-1 text-[11px] '+(j.status==='failed'?'border-destructive/30 bg-destructive/10 text-destructive':j.status==='queued'?'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300':'bg-muted text-muted-foreground')}>{label[j.status]??j.status}</span></div><div className='mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground'><span>مرحله: {j.stage}</span><span>تلاش: {fa.format(j.attempts)} از {fa.format(j.maxAttempts)}</span><span>ثبت: {date.format(new Date(j.createdAt))}</span></div>{j.errorMessage&&<div className='mt-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs leading-6 text-destructive'><strong>{j.errorCode??'خطای پردازش'}</strong><p className='mt-1'>{j.errorMessage}</p></div>}</article>)}</div>}
    </section>
  </div>;
}
