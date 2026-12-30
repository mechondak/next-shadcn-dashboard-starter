'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const maxBytes = 50 * 1024 * 1024;
const subjects = [
  { code: 'IRAN_PERSIAN', name: 'فارسی و نگارش' },
  { code: 'IRAN_MATHEMATICS', name: 'ریاضی' },
  { code: 'IRAN_SCIENCE', name: 'علوم تجربی' },
  { code: 'IRAN_SOCIAL_STUDIES', name: 'مطالعات اجتماعی' },
  { code: 'IRAN_QURAN', name: 'آموزش قرآن' },
  { code: 'IRAN_RELIGIOUS_EDUCATION', name: 'هدیه‌های آسمان' },
  { code: 'IRAN_THINKING_RESEARCH', name: 'تفکر و پژوهش' },
  { code: 'IRAN_PHYSICAL_EDUCATION', name: 'تربیت‌بدنی' },
  { code: 'IRAN_ART', name: 'هنر' },
  { code: 'IRAN_WORK_TECHNOLOGY', name: 'کار و فناوری' }
];
function hex(buffer: ArrayBuffer) { return Array.from(new Uint8Array(buffer)).map((value) => value.toString(16).padStart(2, '0')).join(''); }

export default function BookUploadForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState('6');
  const [subjectCode, setSubjectCode] = useState('IRAN_PERSIAN');
  const [academicYear, setAcademicYear] = useState('۱۴۰۵-۱۴۰۶');
  const [track, setTrack] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { setError('ابتدا فایل PDF کتاب را انتخاب کن.'); return; }
    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) { setError('فقط فایل PDF پذیرفته می‌شود.'); return; }
    if (file.size <= 0 || file.size > maxBytes) { setError('حجم فایل باید حداکثر ۵۰ مگابایت باشد.'); return; }
    setBusy(true); setError(''); setSuccess('');
    try {
      setStep('محاسبه اثرانگشت فایل برای کنترل یکپارچگی...');
      const sha256 = hex(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
      setStep('دریافت لینک بارگذاری امن...');
      const presignResponse = await fetch('/api/curriculum/uploads/presign', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ originalFilename: file.name, fileSizeBytes: file.size, sha256, mimeType: 'application/pdf' })
      });
      const presign = await presignResponse.json() as { uploadUrl?: string; objectKey?: string; error?: string };
      if (!presignResponse.ok || !presign.uploadUrl || !presign.objectKey) throw new Error(presign.error ?? 'ساخت لینک بارگذاری امن انجام نشد.');
      setStep('بارگذاری مستقیم فایل در مخزن خصوصی...');
      const uploadResponse = await fetch(presign.uploadUrl, { method: 'PUT', headers: { 'content-type': 'application/pdf', 'x-amz-meta-sha256': sha256 }, body: file });
      if (!uploadResponse.ok) throw new Error('بارگذاری فایل ناموفق بود. تنظیمات CORS مخزن و دسترسی نوشتن را بررسی کن.');
      setStep('تأیید فایل در مخزن و ایجاد رکورد کتاب و کار پردازش...');
      const finalizeResponse = await fetch('/api/curriculum/uploads/finalize', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ objectKey: presign.objectKey, title: title.trim() || file.name.replace(/\.pdf$/i, ''), grade: Number(grade), subjectCode, academicYear, academicTrack: track || null, originalFilename: file.name, fileSizeBytes: file.size, sha256 })
      });
      const finalized = await finalizeResponse.json() as { error?: string; jobId?: string };
      if (!finalizeResponse.ok) throw new Error(finalized.error ?? 'ثبت نهایی کتاب انجام نشد. فایل در مخزن بارگذاری شده است؛ پیش از بارگذاری دوباره، وضعیت را بررسی کن.');
      setSuccess('کتاب ثبت شد و کار پردازش با موفقیت در صف قرار گرفت. شناسه کار: ' + finalized.jobId);
      setFile(null); setTitle(''); if (inputRef.current) inputRef.current.value = '';
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'خطای غیرمنتظره در بارگذاری کتاب.');
    } finally { setBusy(false); setStep(''); }
  }

  return (
    <section className='rounded-2xl border bg-card p-4 sm:p-5' dir='rtl'>
      <div className='flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between'>
        <div><span className='text-xs font-semibold text-primary'>مخزن محتوای دانوب</span><h2 className='mt-1 text-base font-bold'>بارگذاری کتاب درسی</h2><p className='mt-1 max-w-2xl text-xs leading-6 text-muted-foreground'>فایل PDF به‌صورت مستقیم و با لینک موقت در فضای خصوصی ذخیره می‌شود. سپس رکورد کتاب و کار پردازش در صف ثبت می‌شوند؛ تأیید منبع و بازبینی آموزشی همچنان انسانی است.</p></div>
        <span className='w-fit rounded-full border px-3 py-1 text-[10px] text-muted-foreground'>PDF · حداکثر ۵۰ مگابایت</span>
      </div>
      <form onSubmit={upload} className='mt-4 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        <label className='grid gap-1.5 text-xs font-medium'>عنوان کتاب<input value={title} onChange={(e)=>setTitle(e.target.value)} maxLength={240} placeholder='در صورت خالی بودن، نام فایل استفاده می‌شود' className='h-10 min-w-0 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'/></label>
        <label className='grid gap-1.5 text-xs font-medium'>پایه تحصیلی<select value={grade} onChange={(e)=>setGrade(e.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'>{Array.from({length:11},(_,i)=>i+2).map((v)=><option key={v} value={v}>پایه {new Intl.NumberFormat('fa-IR').format(v)}</option>)}</select></label>
        <label className='grid gap-1.5 text-xs font-medium'>درس<select required value={subjectCode} onChange={(e)=>setSubjectCode(e.target.value)} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'>{subjects.map((subject)=><option key={subject.code} value={subject.code}>{subject.name}</option>)}</select></label>
        <label className='grid gap-1.5 text-xs font-medium'>سال تحصیلی<input required value={academicYear} onChange={(e)=>setAcademicYear(e.target.value)} maxLength={32} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'/></label>
        <label className='grid gap-1.5 text-xs font-medium'>رشته (اختیاری)<input value={track} onChange={(e)=>setTrack(e.target.value)} maxLength={80} placeholder='مثلاً تجربی یا ریاضی' className='h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none focus:border-primary'/></label>
        <div className='flex min-w-0 flex-col gap-2 sm:col-span-2 xl:col-span-3'>
          <label className='grid cursor-pointer gap-1.5 text-xs font-medium'>فایل PDF کتاب
            <input ref={inputRef} type='file' accept='application/pdf,.pdf' onChange={(e)=>{setFile(e.target.files?.[0]??null);setError('');setSuccess('');}} className='block min-w-0 w-full cursor-pointer rounded-lg border bg-background p-2 text-xs file:me-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary'/>
          </label>
          {file&&<p className='text-[11px] text-muted-foreground'>{file.name} · {(file.size/1024/1024).toLocaleString('fa-IR',{maximumFractionDigits:1})} مگابایت</p>}
        </div>
        <div className='flex items-end'><button type='submit' disabled={busy||!file} className='h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'>{busy?'در حال انجام...':'بارگذاری و ثبت در صف'}</button></div>
      </form>
      {busy&&<p role='status' aria-live='polite' className='mt-3 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground'>{step}</p>}
      {error&&<p role='alert' className='mt-3 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs leading-6 text-destructive'>{error}</p>}
      {success&&<p role='status' className='mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs leading-6 text-emerald-700 dark:text-emerald-300'>{success}</p>}
    </section>
  );
}
