# Deployment

The starter deploys to Vercel out of the box, or anywhere Docker runs. `next.config.ts` sets `output: 'standalone'`, so production builds are optimized for self-hosting.

## Vercel (Recommended)

1. Connect the repository to Vercel
2. Add environment variables in the dashboard
3. Deploy

For other platforms, see the [Next.js deployment docs](https://nextjs.org/docs/app/getting-started/deploying).

## Environment Variables for Production

Ensure these are set in your deployment platform:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- All `NEXT_PUBLIC_*` variables for client-side access
- `SENTRY_*` variables if using error tracking

Sentry source maps are uploaded automatically in CI.

## Docker

Two production-ready Dockerfiles are included: `Dockerfile` (Node.js) and `Dockerfile.bun` (Bun). Pass `NEXT_PUBLIC_*` variables as `--build-arg` at build time and runtime secrets via `-e` at run time.

Build the image:

```bash
# Node.js
docker build \
  --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx \
  -t shadcn-dashboard .

# OR Bun
docker build -f Dockerfile.bun \
  --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx \
  -t shadcn-dashboard .
```

Run the container:

```bash
docker run -d -p 3000:3000 \
  -e NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx \
  -e CLERK_SECRET_KEY=sk_live_xxxxx \
  --restart unless-stopped \
  --name shadcn-dashboard \
  shadcn-dashboard
```

## DanooB development environment

The admin application uses Neon Auth and a restricted Neon development database role:

- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_COOKIE_SECRET` (at least 32 random characters)
- `DANOO_DATABASE_URL` (development branch only; do not use the owner credential)

### Private textbook storage

The textbook upload panel uses the existing private Neon Object Storage bucket `curriculum-source-files` on the `danoob-foundation-dev` branch. Configure these server-only variables in the application host (Vercel Preview environment):

- `AWS_ENDPOINT_URL_S3=https://br-mute-term-bly6h7o4.storage.c-17.us-east-1.aws.neon.tech`
- `AWS_REGION=us-east-1`
- `AWS_ACCESS_KEY_ID` (the scoped Neon credential's `token_id`)
- `AWS_SECRET_ACCESS_KEY` (the scoped Neon credential's `s3_secret_access_key`)
- `CURRICULUM_S3_BUCKET=curriculum-source-files`

The private bucket already exists on the development branch. Keep public object access disabled. Configure bucket CORS to allow only the exact admin-panel origin, the `PUT` method, and request headers `content-type` and `x-amz-meta-sha256`. Expose no storage credentials to the browser. Upload URLs expire after five minutes and files are limited to PDF and 50 MB.

After upload, the API verifies object size, MIME type, PDF signature and the SHA-256 hash of the actual stored bytes before inserting the book and a queued ingestion job. This does not itself run a PDF parser: an ingestion worker must consume `danoob.curriculum_processing_jobs` before the book can be converted into learning-ready chunks. Source verification and educational approval remain human-controlled.

To restrict browser upload access to the exact development-panel origin after setting the AWS variables, run:

```bash
CURRICULUM_UPLOAD_ORIGINS="https://<your-danoob-preview-domain>" bun run storage:cors
```

For local-only development, use `http://localhost:3000`. Do not use `*` or add the Production origin to the development bucket.

### Curriculum PDF worker

The development n8n workflow `DanooB — Curriculum PDF Ingestion Worker` (workflow ID `C4vfzAVKrfO2TiSE`, folder `DanooB Next`) is created but intentionally inactive. It polls every five minutes in `Asia/Tehran` and calls:

`POST /api/internal/curriculum/process-next`

The endpoint requires `DANOO_API_SECRET` (or `DANOO_WORKER_SECRET`) to match the value in the existing n8n `DanooB API — X-Secret` header credential. Set that variable only in the Vercel Preview environment. Do not activate the workflow until this is configured and the private storage variables above are present.

The worker claims one queued job at a time using row locking, verifies the stored file's size, PDF signature and SHA-256, extracts embedded text with PDF.js, writes page/chunk records as pending review, and records retry/error metrics. It does not OCR scanned PDFs; those are marked `OCR_REQUIRED` for an OCR/manual step. Extracted content remains pending human review and is never automatically published as a learning resource.
