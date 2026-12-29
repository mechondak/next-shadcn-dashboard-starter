import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  title: z.string().trim().min(2).max(200),
  mediaType: z.enum(['video','audio','interactive_game','animation','image','article']),
  subjectId: z.string().uuid().nullable().optional(),
  gradeMin: z.number().int().min(2).max(12),
  gradeMax: z.number().int().min(2).max(12),
  skillIds: z.array(z.string().uuid()).max(100).default([]),
  storageBucket: z.string().max(100).nullable().optional(),
  storageObjectKey: z.string().max(1000).nullable().optional(),
  externalUrl: z.string().url().max(2000).nullable().optional(),
  durationSeconds: z.number().int().positive().nullable().optional(),
  transcript: z.string().max(50000).nullable().optional(),
  caption: z.string().max(2000).nullable().optional(),
  rightsStatus: z.enum(['pending','owned','licensed','public_domain']).default('pending'),
  metadata: z.record(z.string(), z.unknown()).default({})
}).refine(v => v.gradeMax >= v.gradeMin, { message: 'بازه پایه نامعتبر است.' })
  .refine(v => Boolean(v.storageObjectKey) !== Boolean(v.externalUrl), { message: 'دقیقاً یکی از فایل ذخیره‌شده یا نشانی خارجی لازم است.' });

export async function GET(request: Request) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const url = new URL(request.url);
  const grade = Number(url.searchParams.get('grade'));
  const type = url.searchParams.get('type');
  if (!Number.isInteger(grade) || grade < 2 || grade > 12) return NextResponse.json({ error: 'پایه معتبر نیست.' }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT id,title,media_type,subject_id,grade_min,grade_max,language_code,skill_ids,
        external_url,duration_seconds,transcript,caption,metadata
      FROM danoob.learning_media_assets
      WHERE moderation_status='approved'
        AND rights_status IN ('owned','licensed','public_domain')
        AND grade_min <= ${grade} AND grade_max >= ${grade}
        AND (${type ?? null}::text IS NULL OR media_type=${type ?? null})
      ORDER BY created_at DESC LIMIT 100
    `;
    return NextResponse.json({ assets: rows });
  } catch (error) {
    console.error('[danoob:learning-media] Asset query failed', error);
    return NextResponse.json({ error: 'دریافت محتوای آموزشی انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const user = session.user as typeof session.user & { role?: string };
  if (user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر مجاز به ثبت منبع آموزشی است.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات منبع آموزشی معتبر نیست.', details: parsed.error.flatten() }, { status: 400 });
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return NextResponse.json({ error: 'اتصال پایگاه داده تنظیم نشده است.' }, { status: 503 });
  try {
    const v = parsed.data;
    const sql = neon(connectionString);
    const rows = await sql`
      INSERT INTO danoob.learning_media_assets
        (title,media_type,subject_id,grade_min,grade_max,skill_ids,storage_bucket,storage_object_key,
         external_url,duration_seconds,transcript,caption,rights_status,metadata)
      VALUES (${v.title},${v.mediaType},${v.subjectId ?? null},${v.gradeMin},${v.gradeMax},
        ${v.skillIds},${v.storageBucket ?? null},${v.storageObjectKey ?? null},${v.externalUrl ?? null},
        ${v.durationSeconds ?? null},${v.transcript ?? null},${v.caption ?? null},${v.rightsStatus},
        ${JSON.stringify(v.metadata)}::jsonb)
      RETURNING id,title,media_type,grade_min,grade_max,rights_status,moderation_status
    `;
    return NextResponse.json({ success: true, asset: rows[0], note: 'منبع تا زمان تأیید حقوق استفاده و بازبینی محتوایی به دانش‌آموز نمایش داده نمی‌شود.' }, { status: 201 });
  } catch (error) {
    console.error('[danoob:learning-media] Asset insert failed', error);
    return NextResponse.json({ error: 'ثبت منبع آموزشی انجام نشد.' }, { status: 500 });
  }
}
