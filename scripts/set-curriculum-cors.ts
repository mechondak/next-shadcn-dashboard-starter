import { PutBucketCorsCommand } from '@aws-sdk/client-s3';
import { getCurriculumStorage } from '../src/lib/curriculum-storage';

async function main() {
  const storage = getCurriculumStorage();
  if (!storage) throw new Error('Missing Neon Object Storage AWS_* environment variables.');
  const origins = (process.env.CURRICULUM_UPLOAD_ORIGINS ?? 'http://localhost:3000')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  if (origins.length === 0 || origins.includes('*')) {
    throw new Error('Set CURRICULUM_UPLOAD_ORIGINS to explicit trusted origins; wildcard is not allowed.');
  }
  await storage.client.send(new PutBucketCorsCommand({
    Bucket: storage.bucket,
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
