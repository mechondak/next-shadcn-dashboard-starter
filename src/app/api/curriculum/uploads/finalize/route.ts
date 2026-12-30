import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { createHash } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';
import { getCurriculumStorage } from '@/lib/curriculum-storage';

export const runtime = 'nodejs';

const schema = z.object({
  objectKey: z.string().regex(/^books\/incoming\/[a-f0-9-]{36}\.pdf$/i),
  title: z.string().trim().min(2).max(240),
  academicYear: z.string().trim().min(4).max(32),
  grade: z.number().int().min(2).max(12),
  subjectCode: z.string().trim().min(1).max(80),
  academicTrack: z.string().trim().max(80).optional().nullable(),
  originalFilename: z.string().trim().min(1).max(240),
  fileSizeBytes: z.number().int().positive().max(50 * 1024 * 1024),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i)
});

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const user = session.user as typeof session.user & { role?: string };
  if (!user.id || user.role !== 'admin') return NextResponse.json({ error: 'فقط مدیر کل مجاز به ثبت منبع است.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'مشخصات کتاب معتبر نیست.' }, { status: 400 });
  const storage = getCurriculumStorage();
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!storage || !connectionString) return NextResponse.json({ error: 'اتصال ذخیره‌سازی یا پایگاه داده تنظیم نشده است.' }, { status: 503 });
  const item = parsed.data;
  const expectedStage = item.grade <= 6 ? 'primary' : item.grade <= 9 ? 'lower_secondary' : 'upper_secondary';
  try {
    const head = await storage.client.send(new HeadObjectCommand({ Bucket: storage.bucket, Key: item.objectKey }));
    if (Number(head.ContentLength) !== item.fileSizeBytes || head.ContentType !== 'application/pdf'
      || head.Metadata?.sha256?.toLowerCase() !== item.sha256.toLowerCase()) {
      return NextResponse.json({ error: 'فایل ذخیره‌شده با مشخصات ارسال‌شده مطابقت ندارد؛ ثبت کتاب متوقف شد.' }, { status: 409 });
    }
    const object = await storage.client.send(new GetObjectCommand({ Bucket: storage.bucket, Key: item.objectKey }));
    const objectBytes = await object.Body?.transformToByteArray();
    if (!objectBytes || new TextDecoder().decode(objectBytes.slice(0, 5)) !== '%PDF-'
      || createHash('sha256').update(objectBytes).digest('hex') !== item.sha256.toLowerCase()) {
      return NextResponse.json({ error: 'محتوای فایل با امضای PDF یا SHA-256 اعلام‌شده مطابقت ندارد.' }, { status: 409 });
    }
    const sql = neon(connectionString);
    const subjectRows = await sql`SELECT id FROM danoob.subjects WHERE code=${item.subjectCode} AND is_active=true LIMIT 1`;
    if (!subjectRows[0]) return NextResponse.json({ error: 'درس انتخاب‌شده در فهرست دروس پایه معتبر نیست.' }, { status: 400 });
    const rows = await sql`
      WITH actor AS (
        INSERT INTO danoob.app_users (identity_provider, identity_subject, display_name, email, status)
        VALUES ('neon_auth', ${user.id}, ${user.name || user.email || 'مدیر دانوب'}, ${user.email ?? null}, 'active')
        ON CONFLICT (identity_provider, identity_subject)
        DO UPDATE SET display_name = EXCLUDED.display_name, email = EXCLUDED.email, updated_at = now()
        RETURNING id
      ), book AS (
        INSERT INTO danoob.curriculum_books (
          academic_year, grade_level, educational_stage, academic_track, subject_id, title,
          original_filename, storage_bucket, storage_object_key, mime_type, file_size_bytes,
          sha256, processing_status, verification_status, source_authority, uploaded_by, metadata
        )
        SELECT ${item.academicYear}, ${item.grade}, ${expectedStage}, NULLIF(${item.academicTrack ?? ''}, ''),
          ${subjectRows[0].id}::uuid, ${item.title}, ${item.originalFilename}, ${storage.bucket}, ${item.objectKey}, 'application/pdf',
          ${item.fileSizeBytes}, ${item.sha256.toLowerCase()}, 'queued', 'pending', 'school_upload',
          actor.id, jsonb_build_object('uploaded_via', 'admin_panel', 'stage', 'awaiting_ingestion', 'subject_code', ${item.subjectCode})
        FROM actor
        RETURNING id, title, grade_level
      ), job AS (
        INSERT INTO danoob.curriculum_processing_jobs (book_id, job_type, status, stage, idempotency_key)
        SELECT id, 'full_ingestion', 'queued', 'queued',
          'book-ingestion:' || ${item.sha256.toLowerCase()} || ':' || ${item.academicYear} || ':' || ${item.grade}
        FROM book
        RETURNING id, book_id
      ), audit AS (
        INSERT INTO danoob.audit_events (actor_user_id, actor_type, action, entity_type, entity_id, details)
        SELECT actor.id, 'user', 'curriculum.book.uploaded', 'curriculum_book', book.id,
          jsonb_build_object('title', book.title, 'grade', book.grade_level, 'academic_year', ${item.academicYear},
            'subject_code', ${item.subjectCode}, 'processing_job_id', job.id)
        FROM actor CROSS JOIN book CROSS JOIN job
        RETURNING id
      )
      SELECT book.id AS book_id, job.id AS job_id FROM book CROSS JOIN job
    `;
    if (!rows[0]) return NextResponse.json({ error: 'ثبت کتاب و ایجاد کار پردازش انجام نشد.' }, { status: 500 });
    return NextResponse.json({ success: true, bookId: String(rows[0].book_id), jobId: String(rows[0].job_id), processingStatus: 'queued' }, { status: 201 });
  } catch (error) {
    console.error('[danoob:curriculum-upload] Finalize failed', error);
    return NextResponse.json({ error: 'ثبت کتاب انجام نشد. فایل ممکن است بارگذاری شده باشد؛ پیش از بارگذاری دوباره، وضعیت را بررسی کن.' }, { status: 500 });
  }
}
