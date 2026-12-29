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

The textbook upload panel uses S3-compatible private object storage. Configure these server-only variables:

- `CURRICULUM_S3_ENDPOINT`
- `CURRICULUM_S3_REGION`
- `CURRICULUM_S3_BUCKET`
- `CURRICULUM_S3_ACCESS_KEY_ID`
- `CURRICULUM_S3_SECRET_ACCESS_KEY`

Create a private bucket; public object access must remain disabled. Configure bucket CORS to allow the exact admin-panel origin (localhost during development and the deployed development-panel origin), the `PUT` method, and request headers `content-type`, `x-amz-meta-sha256` and `x-amz-checksum-sha256`. Expose no storage credentials to the browser. Upload URLs expire after five minutes and files are limited to PDF and 50 MB.

After upload, the API verifies object size, MIME type and SHA-256 metadata before inserting the book and a queued ingestion job. This does not itself run a PDF parser: an ingestion worker must consume `danoob.curriculum_processing_jobs` before the book can be converted into learning-ready chunks. Source verification and educational approval remain human-controlled.
