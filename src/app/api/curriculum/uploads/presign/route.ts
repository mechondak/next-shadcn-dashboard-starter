import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';
import { getCurriculumStorage } from '@/lib/curriculum-storage';

export const runtime = 'nodejs';

const schema = z.object({
  originalFilename: z.string().trim().min(1).max(240).refine((v) => v.toLowerCase().endsWith('.pdf'), 'فقط فایل PDF پذیرفته می‌شود.'),
  fileSizeBytes: z.number().int().positive().max(50 * 1024 * 1024),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i),
  mimeType: z.literal('application/pdf')
});

export async function POST(request: Request) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'فایل باید PDF و حداکثر ۵۰ مگابایت باشد؛ اطلاعات فایل را بررسی کن.' }, { status: 400 });
  const storage = getCurriculumStorage();
  if (!storage) return NextResponse.json({ error: 'فضای ذخیره‌سازی کتاب‌ها هنوز پیکربندی نشده است. متغیرهای CURRICULUM_S3_* باید در محیط توسعه تنظیم شوند.' }, { status: 503 });
  const objectKey = 'books/incoming/' + randomUUID() + '.pdf';
  try {
    const command = new PutObjectCommand({
      Bucket: storage.bucket, Key: objectKey, ContentType: 'application/pdf',
      ContentLength: parsed.data.fileSizeBytes,
      ChecksumSHA256: Buffer.from(parsed.data.sha256, 'hex').toString('base64'),
      Metadata: { sha256: parsed.data.sha256.toLowerCase() }
    });
    const uploadUrl = await getSignedUrl(storage.client, command, { expiresIn: 300 });
    return NextResponse.json({ uploadUrl, objectKey, expiresInSeconds: 300 });
  } catch (error) {
    console.error('[danoob:curriculum-upload] Presign failed', error);
    return NextResponse.json({ error: 'ساخت لینک امن بارگذاری انجام نشد.' }, { status: 500 });
  }
}
