-- Apply only to the explicitly selected danoob-foundation-dev branch.
-- Bound to a verified Neon Auth subject; no membership or book-ownership change.
BEGIN;
CREATE TABLE danoob.curriculum_review_grants (
  identity_subject text NOT NULL CHECK (length(identity_subject) BETWEEN 1 AND 256),
  book_id uuid NOT NULL REFERENCES danoob.curriculum_books(id) ON DELETE RESTRICT,
  granted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  revoked_at timestamptz,
  PRIMARY KEY (identity_subject, book_id),
  CHECK (revoked_at IS NULL OR revoked_at >= granted_at)
);
REVOKE ALL ON danoob.curriculum_review_grants FROM PUBLIC;
GRANT SELECT (identity_subject, book_id, revoked_at) ON danoob.curriculum_review_grants TO curriculum_review_ro;
COMMIT;
-- Provision only verified subject + explicit book after owner approval outside source code.
-- Revocation sets revoked_at; never DELETE the last row for a restricted subject (deny fallback).
