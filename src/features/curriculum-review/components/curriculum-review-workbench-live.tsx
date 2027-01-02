'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bookScope, pageScope, coherent } from '@/lib/curriculum-review-integrity';

type Book = {
  id: string; title: string; grade_level: number; academic_year: string;
  original_filename: string; sha256: string; page_count: number | null;
  processing_status: string; verification_status: string;
};
type Page = {
  id: string; page_number: number; extraction_method: string;
  raw_text: string | null; normalized_text: string | null;
  page_structure: Record<string, unknown> | null; confidence: number | null;
  review_status: string; warnings: unknown;
};
type Draft = {
  id: string; pageNumber: number; lineId: string | null; revision: number;
  draftText: string; status: string; note: string; createdAt: string;
  actorRole: string;
};

async function readJson<T>(response: Response): Promise<T> {
  const payload = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || 'درخواست انجام نشد.');
  return payload;
}

function objectText(value: unknown): string {
  if (typeof value === 'string') return value;
  return '';
}

export default function CurriculumReviewWorkbenchLive({ readOnly = false }: { readOnly?: boolean }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [bookId, setBookId] = useState('');
  const [loadedPages, setLoadedPages] = useState<{scope:string;data:Page[]}|null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [draftText, setDraftText] = useState('');
  const [note, setNote] = useState('');
  const [loadedDrafts, setLoadedDrafts] = useState<{scope:string;data:Draft[]}|null>(null);
  const [loadedImage, setLoadedImage] = useState<{scope:string;data:string}|null>(null);
  const [editorScope,setEditorScope]=useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState<'draft_saved' | 'second_review_required' | 'decorative_no_body_text'>('draft_saved');

  const selectedBook = useMemo(() => books.find((book) => book.id === bookId) ?? null, [books, bookId]);
  const currentBookScope=bookScope(selectedBook);
  const pages=coherent(currentBookScope,loadedPages) ?? [];
  const selectedPage=pages.find(page=>page.page_number===pageNumber) ?? null;
  const currentPageScope=pageScope(currentBookScope,selectedPage);
  const drafts=coherent(currentBookScope,loadedDrafts) ?? [];
  const imageUrl=coherent(currentPageScope,loadedImage) ?? '';
  const editorReady=!!currentPageScope && editorScope===currentPageScope;
  const scopeRef=useRef({book:currentBookScope,page:currentPageScope});
  useEffect(()=>{scopeRef.current={book:currentBookScope,page:currentPageScope};},[currentBookScope,currentPageScope]);
  const saveLock=useRef(false);

  const loadBooks = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const payload = await readJson<{ books: Book[] }>(await fetch('/api/curriculum/review/books', { cache: 'no-store' }));
      setBooks(payload.books);
      setBookId((current) => current && payload.books.some((book) => book.id === current) ? current : payload.books[0]?.id ?? '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'دریافت فهرست کتاب‌ها انجام نشد.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadBooks(); }, [loadBooks]);

  useEffect(() => {
    if (!bookId || !currentBookScope) { setLoadedPages(null); return; }
    const controller=new AbortController();
    let cancelled = false;
    setError(''); setNotice('');
    void (async () => {
      try {
        const payload = await readJson<{book:Book;pages:Page[]}>(await fetch('/api/curriculum/review/books/' + bookId, { cache: 'no-store',signal:controller.signal }));
        if (cancelled) return;
        if (bookScope(payload.book)!==currentBookScope) throw new Error('نسخه کتاب تغییر کرده؛ فهرست را تازه کنید.');
        setLoadedPages({scope:currentBookScope,data:payload.pages});
        setPageNumber((current) => payload.pages.some((page) => page.page_number === current) ? current : payload.pages[0]?.page_number ?? 1);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'خواندن صفحات کتاب انجام نشد.');
      }
    })();
    return () => { cancelled = true; controller.abort(); };
  }, [bookId,currentBookScope,readOnly]);

  useEffect(() => {
    if (!bookId || !selectedPage || !currentPageScope) { setLoadedImage(null); return; }
    const controller=new AbortController();
    let cancelled = false;
    void (async () => {
      try {
        const payload = await readJson<{ url:string;bookId:string;sourceSha256:string;pageId:string;pageNumber:number }>(await fetch(
          `/api/curriculum/review/books/${bookId}/pages/${selectedPage.page_number}/image?sourceSha256=${encodeURIComponent(selectedBook!.sha256)}&pageId=${encodeURIComponent(selectedPage.id)}`,
          { cache: 'no-store',signal:controller.signal }
        ));
        if (pageScope(bookScope({id:payload.bookId,sha256:payload.sourceSha256}),{id:payload.pageId,page_number:payload.pageNumber})!==currentPageScope) throw new Error('تصویر مربوط به نسخه دیگری است.');
        if (!cancelled) setLoadedImage({scope:currentPageScope,data:payload.url});
      } catch (cause) {
        if (!cancelled) { setLoadedImage(null); setError(cause instanceof Error ? cause.message : 'تصویر صفحه در دسترس نیست.'); }
      }
    })();
    return () => { cancelled = true; controller.abort(); };
  }, [bookId, currentPageScope]);

  const loadDrafts = useCallback(async () => {
    if (readOnly || !bookId || !currentBookScope) { setLoadedDrafts(null); return; }
    try {
      const payload = await readJson<{ bookId:string; sourceSha256:string; drafts:Draft[] }>(await fetch(
        '/api/curriculum/review/drafts?bookId=' + encodeURIComponent(bookId),
        { cache: 'no-store' }
      ));
      if(bookScope({id:payload.bookId,sha256:payload.sourceSha256})!==currentBookScope) return;
      if(scopeRef.current.book===currentBookScope) setLoadedDrafts({scope:currentBookScope,data:payload.drafts});
    } catch (cause) {
      if(scopeRef.current.book!==currentBookScope) return;
      setLoadedDrafts(null);
      setNotice(cause instanceof Error ? cause.message : 'فضای ذخیره پیش‌نویس تست آماده نیست.');
    }
  }, [bookId,currentBookScope]);

  useEffect(() => { void loadDrafts(); }, [loadDrafts]);

  useEffect(() => {
    setDraftText(selectedPage?.normalized_text ?? selectedPage?.raw_text ?? '');
    setNote('');
    setStatus('draft_saved');
    setEditorScope(currentPageScope);
  }, [currentPageScope]);

  const pageStructure = selectedPage?.page_structure ?? {};
  const pgText = objectText((pageStructure as Record<string, unknown>).pg_text)
    || objectText((pageStructure as Record<string, unknown>).pgText);
  const ketabText = objectText((pageStructure as Record<string, unknown>).ketab_text)
    || objectText((pageStructure as Record<string, unknown>).ketabText);

  async function saveDraft() {
    if (readOnly || !selectedBook || !selectedPage || !editorReady || saveLock.current) return;
    const targetScope=currentPageScope;
    saveLock.current=true;
    setSaving(true); setError(''); setNotice('');
    try {
      await readJson<{ success: boolean }>(await fetch('/api/curriculum/review/drafts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          bookId: selectedBook.id,
          pageNumber: selectedPage.page_number,
          pageId: selectedPage.id,
          sourceSha256: selectedBook.sha256,
          draftText,
          note,
          status
        })
      }));
      if(scopeRef.current.page!==targetScope) return;
      setNotice('نسخه جدید پیش‌نویس به تاریخچه append-only محیط تست اضافه شد؛ متن اصلی کتاب تغییری نکرد.');
      await loadDrafts();
    } catch (cause) {
      if(scopeRef.current.page===targetScope) setError(cause instanceof Error ? cause.message : 'ذخیره پیش‌نویس انجام نشد.');
    } finally {saveLock.current=false; setSaving(false); }
  }

  return (
    <div dir='rtl' className='min-w-0 space-y-4'>
      <section className='flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4'>
        <div>
          <h2 className='font-semibold'>کارگاه بازبینی خصوصی کتاب</h2>
          <p className='mt-1 text-xs text-muted-foreground'>{readOnly ? 'دسترسی محدود فقط‌خواندنی همین کتاب؛ ثبت و انتشار غیرفعال است.' : 'اطلاعات از API خصوصی و Neon فقط‌خواندنی؛ پیش‌نویس‌ها در مخزن محلی تست ذخیره می‌شوند.'}</p>
        </div>
        <span className='rounded-full border px-3 py-1 text-xs'>DEV · بدون تأیید و انتشار</span>
      </section>

      {error && <div role='alert' className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm'>{error}</div>}
      {notice && <div role='status' className='rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6'>{notice}</div>}

      <section className='grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-[minmax(0,1fr)_220px]'>
        <label className='grid gap-1 text-xs font-medium'>
          کتاب مجاز برای این حساب
          <select value={bookId} onChange={(event) => setBookId(event.target.value)} disabled={loading || saving || books.length === 0} className='h-11 rounded-lg border bg-background px-3 text-sm'>
            {books.length === 0 && <option value=''>کتابی برای این حساب موجود نیست</option>}
            {books.map((book) => <option key={book.id} value={book.id}>{book.title} · پایه {book.grade_level} · {book.academic_year}</option>)}
          </select>
        </label>
        <div className='flex flex-col justify-end text-xs text-muted-foreground'>
          <span>{loading ? 'در حال دریافت...' : selectedBook ? `SHA: ${selectedBook.sha256.slice(0, 12)}…` : 'فهرست خالی است'}</span>
          <span className='mt-1'>{selectedBook ? `${selectedBook.page_count ?? pages.length} صفحه · ${selectedBook.processing_status}` : ''}</span>
        </div>
      </section>

      {!loading && !selectedBook && <div className='rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground'>کتابی در محدوده دسترسی این حساب پیدا نشد.</div>}

      {selectedBook && (
        <div className='grid min-w-0 gap-4 xl:grid-cols-[220px_minmax(0,1fr)]'>
          <aside className='rounded-xl border bg-card p-3'>
            <div className='mb-3 flex items-center justify-between'>
              <h3 className='font-semibold'>صفحه‌ها</h3>
              <span className='text-xs text-muted-foreground'>{pages.length}</span>
            </div>
            <div className='max-h-[660px] space-y-1 overflow-y-auto'>
              {pages.map((page) => (
                <button key={page.id} disabled={saving} onClick={() => setPageNumber(page.page_number)}
                  className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-right text-xs ${pageNumber === page.page_number ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-muted'}`}>
                  <span>صفحه PDF {page.page_number}</span>
                  <span className='text-muted-foreground'>{page.review_status}</span>
                </button>
              ))}
            </div>
          </aside>

          <main className='grid min-w-0 gap-4 2xl:grid-cols-2'>
            <section className='min-w-0 rounded-xl border bg-card p-3'>
              <div className='mb-3 flex items-center justify-between gap-2'>
                <h3 className='font-semibold'>PDF اصلی خصوصی (نمای صفحهٔ انتخاب‌شده)</h3>
                <span className='text-xs text-muted-foreground'>صفحه {pageNumber}</span>
              </div>
              {imageUrl ? <iframe title='Private curriculum PDF page' src={imageUrl + '#page=' + pageNumber + '&view=FitH'} className='h-[680px] w-full rounded-lg border bg-white' /> : <div className='flex h-[680px] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground'>تصویر خصوصی صفحه بارگذاری نشد.</div>}
            </section>

            <section className='min-w-0 space-y-4'>
              <div className='rounded-xl border bg-card p-3'>
                <h3 className='mb-3 font-semibold'>متن موجود کتاب</h3>
                <div className='mb-2 text-xs text-muted-foreground'>متن خام</div>
                <pre className='max-h-44 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs leading-7'>{selectedPage?.raw_text || 'متن خامی برای این صفحه ثبت نشده است.'}</pre>
                <div className='mb-2 mt-3 text-xs text-muted-foreground'>متن نرمال‌شده</div>
                <pre className='max-h-44 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs leading-7'>{selectedPage?.normalized_text || 'متن نرمال‌شده‌ای برای این صفحه ثبت نشده است.'}</pre>
                <div className='mt-3 flex flex-wrap gap-2 text-[11px] text-muted-foreground'>
                  <span className='rounded border px-2 py-1'>روش: {selectedPage?.extraction_method}</span>
                  <span className='rounded border px-2 py-1'>وضعیت: {selectedPage?.review_status}</span>
                  <span className='rounded border px-2 py-1'>Confidence: {selectedPage?.confidence ?? '—'}</span>
                </div>
                <div className='mt-4 grid gap-2 sm:grid-cols-2'>
                  <div className='rounded-lg border p-3'>
                    <div className='mb-2 text-xs font-semibold'>کاندید PG</div>
                    <pre className='whitespace-pre-wrap text-xs leading-6'>{pgText || 'برای این صفحه خروجی PG به‌صورت مستقل در Neon ثبت نشده است.'}</pre>
                  </div>
                  <div className='rounded-lg border p-3'>
                    <div className='mb-2 text-xs font-semibold'>کاندید Ketab</div>
                    <pre className='whitespace-pre-wrap text-xs leading-6'>{ketabText || 'برای این صفحه خروجی Ketab به‌صورت مستقل در Neon ثبت نشده است.'}</pre>
                  </div>
                </div>
                {Array.isArray(selectedPage?.warnings) && selectedPage.warnings.length > 0 && (
                  <div className='mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6'>
                    <strong>هشدارهای ثبت‌شده</strong>
                    <pre className='mt-1 whitespace-pre-wrap'>{JSON.stringify(selectedPage.warnings, null, 2)}</pre>
                  </div>
                )}
              </div>

              <div className='rounded-xl border bg-card p-3'>
                <h3 className='mb-3 font-semibold'>پیش‌نویس بازبین</h3>
                <textarea disabled={readOnly || !editorReady || saving} value={editorReady ? draftText : ''} onChange={(event) => setDraftText(event.target.value)} rows={9}
                  className='w-full rounded-lg border bg-background p-3 text-sm leading-7 outline-none focus:ring-2 focus:ring-primary'
                  placeholder='متن اصلاح‌شده را با تطبیق تصویر وارد کنید...' />
                <label className='mt-3 grid gap-1 text-xs font-medium'>
                  یادداشت بازبین
                  <input disabled={readOnly || !editorReady || saving} value={editorReady ? note : ''} onChange={(event) => setNote(event.target.value)} maxLength={2000} className='h-10 rounded-lg border bg-background px-3 text-sm font-normal' />
                </label>
                <label className='mt-3 grid gap-1 text-xs font-medium'>
                  وضعیت پیش‌نویس
                  <select disabled={readOnly || !editorReady || saving} value={editorReady ? status : 'draft_saved'} onChange={(event) => setStatus(event.target.value as typeof status)} className='h-10 rounded-lg border bg-background px-3 text-sm'>
                    <option value='draft_saved'>پیش‌نویس ذخیره‌شده</option>
                    <option value='second_review_required'>نیازمند بازبینی دوم</option>
                    <option value='decorative_no_body_text'>صفحه تزئینی / بدون متن بدنه</option>
                  </select>
                </label>
                <button onClick={() => void saveDraft()} disabled={readOnly || saving || !editorReady}
                  className='mt-3 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50'>
                  {saving ? 'در حال ذخیره...' : 'ثبت نسخه جدید پیش‌نویس'}
                </button>
              </div>

              <div className='rounded-xl border bg-card p-3'>
                <div className='mb-3 flex items-center justify-between'>
                  <h3 className='font-semibold'>تاریخچه پیش‌نویس‌ها</h3>
                  <span className='text-xs text-muted-foreground'>{drafts.length} نسخه</span>
                </div>
                {drafts.filter((draft) => selectedPage && draft.pageNumber === selectedPage.page_number).length === 0
                  ? <p className='text-xs text-muted-foreground'>برای این صفحه هنوز پیش‌نویسی ثبت نشده است.</p>
                  : drafts.filter((draft) => selectedPage && draft.pageNumber === selectedPage.page_number).map((draft) => (
                    <article key={draft.id} className='border-t py-2 text-xs'>
                      <div className='flex justify-between gap-2'><strong>نسخه {draft.revision}</strong><span className='text-muted-foreground'>{new Date(draft.createdAt).toLocaleString('fa-IR')}</span></div>
                      <p className='mt-1 whitespace-pre-wrap leading-6'>{draft.draftText}</p>
                      <p className='mt-1 text-muted-foreground'>{draft.status} · {draft.actorRole}{draft.note ? ' · ' + draft.note : ''}</p>
                    </article>
                  ))}
              </div>
            </section>
          </main>
        </div>
      )}

      <aside className='rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6'>
        متن اصلی کتاب، صفحات و قطعات Neon فقط خوانده می‌شوند. هر بار ذخیره، یک رکورد جدید در JSONL خصوصی محیط تست می‌افزاید؛ هیچ نسخه قبلی ویرایش یا حذف نمی‌شود. این نسخه هیچ دکمه تأیید یا انتشار ندارد.
      </aside>
    </div>
  );
}

