import { PutBucketCorsCommand, S3Client } from '@aws-sdk/client-s3';

async function main() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.CURRICULUM_S3_BUCKET || 'curriculum-source-files';
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
    throw new Error('Missing Neon Object Storage AWS_* environment variables.');
  }
  const origins = (process.env.CURRICULUM_UPLOAD_ORIGINS ?? 'http://localhost:3000')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  if (origins.length === 0 || origins.includes('*')) {
    throw new Error('Set CURRICULUM_UPLOAD_ORIGINS to explicit trusted origins; wildcard is not allowed.');
  }
  const client = new S3Client({ region, endpoint, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true, requestChecksumCalculation: 'WHEN_REQUIRED' });
  await client.send(new PutBucketCorsCommand({
    Bucket: bucket,
    CORSConfiguration: {
      CORSRules: [{
        AllowedOrigins: origins,
        AllowedMethods: ['PUT'],
        AllowedHeaders: ['content-type', 'x-amz-meta-sha256', 'x-amz-checksum-sha256'],
        ExposeHeaders: ['ETag'],
        MaxAgeSeconds: 3000
      }]
    }
  }));
  process.stdout.write('Updated private curriculum bucket CORS for: ' + origins.join(', ') + '\n');
}

main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
  process.exitCode = 1;
});
