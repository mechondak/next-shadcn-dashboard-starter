import 'server-only';

import { S3Client } from '@aws-sdk/client-s3';

export function getCurriculumStorage(purpose: 'upload' | 'worker' = 'upload') {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION;
  // A worker must use its dedicated branch-scoped read-only credential.
  // Keep the administrator upload client independent and unchanged.
  const accessKeyId = purpose === 'worker'
    ? process.env.CURRICULUM_WORKER_AWS_ACCESS_KEY_ID
    : process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = purpose === 'worker'
    ? process.env.CURRICULUM_WORKER_AWS_SECRET_ACCESS_KEY
    : process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.CURRICULUM_S3_BUCKET || 'curriculum-source-files';
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) return null;
  const client = new S3Client({
    region,
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED'
  });
  return { client, bucket };
}
