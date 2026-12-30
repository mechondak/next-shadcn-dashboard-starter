'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { OverviewMetrics } from '@/features/overview/api/data';
import { OverviewWidget } from '@/features/overview/components/overview-visuals';

const STORAGE_KEY = 'danoob.dashboard.widgets.v1';
const defaults = ['active-students', 'learning-trend', 'grade-distribution', 'mastery-status'];
const catalog = [
  { id: 'active-students', title: 'نمای کلی شاخص‌ها', description: 'خلاصه دانش‌آموزان، مدارس و شواهد یادگیری' },
  { id: 'learning-trend', title: 'روند یادگیری', description: 'روند شواهد ثبت‌شده در ماه‌های اخیر' },
  { id: 'grade-distribution', title: 'توزیع پایه‌ها', description: 'تعداد دانش‌آموزان در پایه‌های تحصیلی' },
  { id: 'mastery-status', title: 'تسلط مهارت‌ها', description: 'وضعیت تسلط بر مهارت‌های آموزشی' },
  { id: 'skill-status', title: 'بانک مهارت‌ها', description: 'مهارت‌های فعال، پیش‌نویس و بایگانی' },
  { id: 'learning-flow', title: 'چرخه یادگیری', description: 'نمای مراحل اصلی یادگیری در دانوب' },
  { id: 'module-cards', title: 'میان‌برهای آموزشی', description: 'دسترسی سریع به بخش‌های اصلی پنل' }
] as const;

function SortableWidget({ id, metrics, onRemove }: { id: string; metrics: OverviewMetrics | null; onRemove: (id: string) => void }) {
  const widget = catalog.find((item) => item.id === id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  if (!widget) return null;
  return (
    <section ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={'relative min-w-0 rounded-2xl ' + (isDragging ? 'z-20 opacity-70 shadow-xl' : '')}>
      <div className='mb-2 flex items-center justify-between gap-2 px-1'>
        <div className='min-w-0'><h2 className='text-xs font-semibold text-muted-foreground'>{widget.title}</h2></div>
        <div className='flex shrink-0 items-center gap-1'>
          <button type='button' {...attributes} {...listeners} aria-label={'جابجایی ' + widget.title} title='برای جابه‌جایی بکش' className='flex size-8 touch-none items-center justify-center rounded-lg border bg-card text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-grab active:cursor-grabbing'>⠿</button>
          <button type='button' onClick={() => onRemove(id)} aria-label={'حذف ' + widget.title} title='حذف ویجت' className='flex size-8 items-center justify-center rounded-lg border bg-card text-muted-foreground hover:bg-muted hover:text-destructive'>×</button>
        </div>
      </div>
      <OverviewWidget id={id} metrics={metrics} />
    </section>
  );
}

export default function CustomizableDashboard({ metrics }: { metrics: OverviewMetrics | null }) {
  const [widgets, setWidgets] = useState<string[]>(defaults);
  const [ready, setReady] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const available = useMemo(() => catalog.filter((item) => !widgets.includes(item.id)), [widgets]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((id): id is string => typeof id === 'string' && catalog.some((item) => item.id === id));
          setWidgets(valid);
        }
      }
    } catch { /* Defaults remain available if local storage is blocked. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets)); } catch { /* Keep the current in-memory layout. */ }
  }, [widgets, ready]);

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setWidgets((current) => {
      const oldIndex = current.indexOf(String(active.id));
      const newIndex = current.indexOf(String(over.id));
      return oldIndex < 0 || newIndex < 0 ? current : arrayMove(current, oldIndex, newIndex);
    });
  }

  return (
    <section className='min-w-0 space-y-4' dir='rtl'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div><h2 className='text-base font-bold'>نمای شخصی داشبورد</h2><p className='mt-1 text-xs text-muted-foreground'>ویجت‌ها را از دستگیره جابه‌جا کن؛ تغییرات در همین مرورگر ذخیره می‌شوند.</p></div>
        <div className='flex items-center gap-2'>
          <span className='rounded-full border bg-card px-3 py-2 text-xs text-muted-foreground'>{new Intl.NumberFormat('fa-IR').format(widgets.length)} ویجت</span>
          <button type='button' onClick={() => setPickerOpen((value) => !value)} className='h-9 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90'>+ مدیریت ویجت‌ها</button>
        </div>
      </div>

      {pickerOpen && <div className='rounded-2xl border bg-card p-4'>
        <div className='mb-3 flex items-center justify-between'><h3 className='text-sm font-semibold'>افزودن ویجت</h3><button type='button' onClick={() => setPickerOpen(false)} className='rounded-lg px-2 py-1 text-sm text-muted-foreground hover:bg-muted'>بستن</button></div>
        {available.length ? <div className='grid gap-2 sm:grid-cols-2 xl:grid-cols-3'>{available.map((item) => <button key={item.id} type='button' onClick={() => setWidgets((current) => [...current, item.id])} className='min-w-0 rounded-xl border p-3 text-right transition hover:border-primary/50 hover:bg-muted/40'><span className='block text-xs font-semibold'>{item.title}</span><span className='mt-1 block text-[11px] leading-5 text-muted-foreground'>{item.description}</span><span className='mt-2 block text-[11px] font-semibold text-primary'>+ افزودن</span></button>)}</div> : <p className='text-xs text-muted-foreground'>همه ویجت‌های موجود در داشبورد قرار گرفته‌اند.</p>}
      </div>}

      {!ready ? <div className='grid gap-4 sm:grid-cols-2'><div className='h-48 animate-pulse rounded-2xl bg-muted/50'/><div className='h-48 animate-pulse rounded-2xl bg-muted/50'/></div> :
        widgets.length ? <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={widgets} strategy={rectSortingStrategy}>
            <div className='grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2'>
              {widgets.map((id) => <SortableWidget key={id} id={id} metrics={metrics} onRemove={(removed) => setWidgets((current) => current.filter((item) => item !== removed))} />)}
            </div>
          </SortableContext>
        </DndContext> :
        <div className='rounded-2xl border border-dashed bg-card px-5 py-12 text-center'><p className='font-semibold'>داشبوردت هنوز ویجتی ندارد.</p><p className='mt-2 text-xs text-muted-foreground'>از مدیریت ویجت‌ها، فقط موارد موردنیازت را اضافه کن.</p><button type='button' onClick={() => setPickerOpen(true)} className='mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground'>انتخاب ویجت</button></div>
      }
      <div className='flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] text-muted-foreground'><span>چیدمان شخصی روی همین مرورگر ذخیره می‌شود.</span><Link href='/dashboard/widgets' className='font-semibold text-primary hover:underline'>کتابخانه کامل ویجت‌ها ←</Link></div>
    </section>
  );
}
