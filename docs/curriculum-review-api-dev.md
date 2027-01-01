# Curriculum review API — DEV only

## Branch boundary
- Branch: `dev/curriculum-review-api-drafts-v0.2`
- Base: `danoob-foundation`
- PR #2 remains draft and untouched. No merge to `main`.

## Read path
- All curriculum DB access in this feature is SELECT-only.
- Configure `CURRICULUM_REVIEW_READONLY_DATABASE_URL` with a role that has SELECT only on the required `danoob` tables. This code deliberately does not fall back to `DANOO_DATABASE_URL`.
- Admins can read all books. Active school supporters can read only books where `curriculum_books.uploaded_by` matches their mapped `danoob.app_users.id`.
- Current schema has no `school_id` on `curriculum_books`; uploader ownership is the only supported non-admin scope until a schema migration is separately authorized.
- PDF URLs are presigned for 60 seconds with the dedicated read-only worker storage credentials. The bucket remains private.

## Draft write path
- Drafts are append-only JSONL records in a separate local test directory.
- Enable only in local development:
  - `CURRICULUM_REVIEW_DRAFT_STORE=local-jsonl`
  - `CURRICULUM_REVIEW_DRAFT_DIR=/absolute/private/path/outside/repository`
  - `NODE_ENV=development`
- Production runtime is explicitly blocked from this adapter. No Neon writes, object-storage writes, approvals, or publication.
- Each save creates a new revision. Previous revisions are never updated or deleted.
- A separate persistent test store (for example a dedicated test database or private object-store prefix) requires explicit infrastructure authorization and is not configured by this change.

## API
- UI entry point: `/curriculum-review` (admin or active supporter; supporters are limited to books they uploaded).\n- Admin dashboard entry point: `/dashboard/curriculum/review`.\n- `GET /api/curriculum/review/books`
- `GET /api/curriculum/review/books/:bookId`
- `GET /api/curriculum/review/books/:bookId/pages/:pageNumber/image`
- `GET /api/curriculum/review/drafts?bookId=...`
- `POST /api/curriculum/review/drafts`

## Known data constraint
- Current `curriculum_book_pages` has page-level raw/normalized text and page_structure, but does not expose a canonical line-level PG/Ketab candidate table. The UI shows line-level engine outputs only when they are already present in page_structure; this feature does not rerun OCR or fabricate line candidates.
- The DEV Neon branch currently contains one real book (Persian Grade 6), 129 page rows, all pending. No second real book is available for a multi-book OCR quality test.
