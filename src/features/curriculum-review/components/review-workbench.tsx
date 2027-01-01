'use client';
import { useEffect, useMemo, useState } from 'react';
import { demoPages } from '../data/demo';

type Draft = { page:number; line:number|null; text:string; status:string; updatedAt:string };
const KEY='danoob.review.local.v1';
export default function ReviewWorkbench() {
  const [pageNo,setPageNo]=useState<number>(demoPages[0].pageNumber);
  const page=useMemo(()=>demoPages.find(p=>p.pageNumber===pageNo) ?? demoPages[0],[pageNo]);
  const [lineNo,setLineNo]=useState<number|null>(page.lines[0]?.lineIndex ?? null);
  const line=useMemo(()=>page.lines.find(l=>l.lineIndex===lineNo) ?? null,[page,lineNo]);
  const [draft,setDraft]=useState('');
  const [drafts,setDrafts]=useState<Draft[]>([]);
  const [pdfUrl,setPdfUrl]=useState<string|null>(null);
  const [message,setMessage]=useState('نسخه آزمایشی؛ هیچ داده‌ای به سرور یا Neon ارسال نمی‌شود.');
  useEffect(()=>{try{setDrafts(JSON.parse(localStorage.getItem(KEY) || '[]'));}catch{}},[]);
  useEffect(()=>{const saved=drafts.find(d=>d.page===pageNo && d.line===lineNo);setDraft(saved?.text ?? line?.pg ?? '');},[pageNo,lineNo,line,drafts]);
  useEffect(()=>()=>{if(pdfUrl) URL.revokeObjectURL(pdfUrl);},[pdfUrl]);
  function save(status: Draft['status']='draft_saved') {
    const next=[...drafts.filter(d=>!(d.page===pageNo && d.line===lineNo)),{page:pageNo,line:lineNo,text:draft,status,updatedAt:new Date().toISOString()}];
    setDrafts(next);localStorage.setItem(KEY,JSON.stringify(next));setMessage('پیش‌نویس در همین مرورگر ذخیره شد؛ در Neon ثبت نشده است.');
  }
  function selectPage(n:number){const p=demoPages.find(x=>x.pageNumber===n)!;setPageNo(n);setLineNo(p.lines[0]?.lineIndex ?? null);}
  function openPdf(file?:File){if(!file)return;if(pdfUrl)URL.revokeObjectURL(pdfUrl);setPdfUrl(URL.createObjectURL(file));setMessage('PDF فقط در حافظه مرورگر باز شده و بارگذاری شبکه‌ای انجام نشده است.');}
  return <div dir="rtl" className="flex min-w-0 flex-col gap-4 text-right">
    <div className="rounded-xl border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-semibold">کارگاه بازبینی کتاب</h2><p className="text-xs text-muted-foreground mt-1">{message}</p></div>
      <label className="cursor-pointer rounded-md bg-primary text-primary-foreground px-3 py-2 text-xs">انتخاب PDF خصوصی<input className="sr-only" type="file" accept="application/pdf" onChange={e=>openPdf(e.target.files?.[0])}/></label>
    </div>
    <div className="grid gap-4 xl:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="rounded-xl border bg-card p-3"><div className="font-semibold mb-3">صف بازبینی نمونه</div>{demoPages.map(p=><button key={p.pageNumber} onClick={()=>selectPage(p.pageNumber)} className={'w-full text-right rounded-lg border p-3 mb-2 '+(p.pageNumber===pageNo?'border-primary bg-primary/5':'')}><span className="block text-sm font-medium">{p.title}</span><span className="text-xs text-muted-foreground">PDF {p.pageNumber} · چاپی {p.printedPage} · اولویت {p.priority}</span></button>)}<p className="text-xs text-muted-foreground leading-6 mt-2">این پنج صفحه نمونه‌های واقعی پایلوت هستند؛ صف کامل ۱۲۹ صفحه در بسته خروجی جداگانه است.</p></aside>
      <main className="grid min-w-0 gap-4 2xl:grid-cols-2">
        <section className="rounded-xl border bg-card p-3"><div className="font-semibold mb-2">تصویر منبع · صفحه PDF {page.pageNumber}</div>{pdfUrl?<iframe title="PDF source" src={pdfUrl+'#page='+page.pageNumber+'&view=FitH'} className="w-full h-[620px] border rounded-lg bg-white"/>:<div className="h-[620px] rounded-lg border border-dashed flex flex-col items-center justify-center text-center p-6"><b className="text-3xl">PDF</b><p className="text-sm mt-3">برای مشاهده تصویر اصلی، PDF کتاب را انتخاب کنید.</p><p className="text-xs text-muted-foreground mt-2">فایل فقط در مرورگر باز می‌شود و به سرور ارسال نمی‌شود.</p></div>}</section>
        <section className="flex flex-col gap-4 min-w-0">
          <div className="rounded-xl border bg-card p-3"><h3 className="font-semibold mb-3">مقایسه سه منبع</h3>{[['Neon — فقط خواندنی',page.existing],['PG OCR',page.pg],['Ketab OCR',page.ketab]].map(([label,value])=><div key={label} className="mb-3"><div className="text-xs font-semibold text-muted-foreground mb-1">{label}</div><pre className="max-h-28 overflow-auto whitespace-pre-wrap rounded bg-muted p-3 text-xs leading-6">{value || 'خروجی خالی است.'}</pre></div>)}</div>
          <div className="rounded-xl border bg-card p-3"><div className="flex justify-between mb-3"><h3 className="font-semibold">اصلاح بازبین</h3><span className="text-xs text-muted-foreground">خط {lineNo ?? 'دستی'}</span></div>
            <div className="flex flex-wrap gap-2 mb-3">{page.lines.map(l=><button key={l.lineIndex} onClick={()=>setLineNo(l.lineIndex)} className={'border rounded px-2 py-1 text-xs '+(lineNo===l.lineIndex?'border-primary bg-primary/10':'')}>خط {l.lineIndex}</button>)}</div>
            {line&&<div className="grid sm:grid-cols-2 gap-2 mb-3">{[['PG',line.pg],['Ketab',line.ketab]].map(([label,value])=><div key={label} className="rounded bg-muted p-2 text-xs"><b>{label}</b><p className="whitespace-pre-wrap mt-1">{value||'خالی'}</p><button className="underline mt-2" onClick={()=>setDraft(value)}>انتقال به ویرایشگر</button></div>)}</div>}
            <label className="text-xs font-semibold">متن پیشنهادی بازبین</label><textarea rows={6} value={draft} onChange={e=>setDraft(e.target.value)} className="w-full mt-1 rounded border bg-background p-3 text-sm leading-7"/>
            <div className="flex flex-wrap gap-2 mt-3"><button onClick={()=>save()} className="rounded bg-primary text-primary-foreground px-3 py-2 text-xs">ذخیره پیش‌نویس محلی</button><button onClick={()=>save('second_review_required')} className="rounded border px-3 py-2 text-xs">بازبینی دوم</button><button onClick={()=>save('decorative_no_body_text')} className="rounded border px-3 py-2 text-xs">صفحه تزئینی</button></div>
          </div>
        </section>
      </main>
    </div>
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6"><b>محدودیت این نسخه:</b> ذخیره فقط در localStorage همین مرورگر است. هیچ API، Neon، تأیید یا انتشار متصل نیست. برای استفاده عملیاتی باید API خصوصی، RBAC و ثبت append-only بازبین اضافه شود.</div>
  </div>;
}
