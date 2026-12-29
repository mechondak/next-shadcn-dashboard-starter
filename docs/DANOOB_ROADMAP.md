# DanooB Delivery Roadmap

Updated: 2026-12-30
Source of truth for project execution status. Update this file whenever a milestone changes.

## Approved product decisions

- [x] Multi-school organization model: school → branch → academic year → classroom.
- [x] Release order: admin/support console first, then teacher/student portals.
- [x] Roles: platform admin, school admin, teacher, supporter, student, guardian.
- [x] Enrollment by school/class code with authorized approval.
- [x] Curriculum pilot begins with one selected grade; architecture supports grades 2–12.

## Completed

- [x] Responsive school directory and school detail pages.
- [x] Create school, branch, academic year and classroom endpoints.
- [x] Select homeroom teacher only from active teacher memberships in the same school.
- [x] Audit events for school/branch/year/class creation.
- [x] Additive organization schema migration 20261229_001 tested on isolated Neon branch and applied to DEV.
- [x] Integration-role lockdown migration 20261229_002 applied to DEV; direct CRUD access to organization/authorization tables revoked from danoob_api.
- [x] Grade-range migration 20261229_003 aligned students, skills, classes and enrollment to grades 2–12.
- [x] Central architecture baseline and authorization matrix documented.
- [x] Dashboard widgets initial catalogue and local preference prototype.
- [x] Read-only user and student directories connected to DEV data.
- [x] Admin enrollment review queue with audited approval/rejection and student profile creation.
- [x] Restricted safety-case queue with human review, resolution notes and audit events.
- [x] Curriculum content review queue with audited accept/reject actions.
- [x] Live operational workload snapshot linked from the admin overview.
- [x] Secure PDF upload flow with temporary signed URLs, server-side SHA-256 and PDF-signature verification.
- [x] Use the existing private Neon Object Storage bucket with a branch-scoped read/write credential.
- [x] Add an explicit-origin CORS setup script for browser uploads.
- [x] Curriculum ingestion job monitor and processing queue visibility.
- [x] PDF.js ingestion worker endpoint with safe job claiming, file integrity verification, page/chunk extraction, retry handling and human-review gating.
- [x] n8n polling workflow created in DanooB Next folder; intentionally inactive pending Preview secrets and storage CORS configuration.
- [x] Evidence-weighted mastery recomputation function deployed to isolated Neon DEV (`danoob.recompute_student_skill_mastery`), versioned as `20261230_006`; uses source reliability, difficulty, hints and time decay, records confidence and schedules next review.

## Design governance

- [x] Official Figma file designated as the Design Source of Truth.
- [x] Design foundations, responsive rules, accessibility and motion constraints documented in `docs/DANOOB_DESIGN_SOURCE_OF_TRUTH.md`.
- [ ] Complete high-fidelity Figma screen-to-code audit for all six panels when Figma MCP access is available; do not infer uninspected screen details.

## Current milestone — Admin and support console

**Product focus guardrail:** the admin console is an enabling surface, not the product outcome. Learning engine, learner experience and teacher workflows are the primary product; do not let infrastructure or dashboard polish displace them.

### 1. Organization administration
- [ ] Branch edit/deactivate and detail management.
- [ ] Academic-year activation/closure and branch-scoped validation.
- [ ] Class edit/archive and capacity settings.
- [ ] Classroom staff management for teachers and supporters.
- [ ] School-admin invitation and assignment workflow.
- [ ] Server-side role and tenant authorization on every page/API.

### 2. Enrollment
- [ ] Issue hashed, expiring school/class enrollment codes.
- [ ] Student/guardian application flow after authenticated account creation.
- [ ] Pending enrollment review queue.
- [ ] Approve/reject with atomic student-profile and class-enrollment creation.
- [ ] Code revocation, usage limits and audit history.
- [ ] Transfer, withdrawal and annual rollover flows.

### 3. User and student administration
- [ ] Central user identity mapping and account invitations.
- [ ] School memberships and role lifecycle.
- [ ] Student detail page and class roster.
- [ ] Guardian links and consent/progress visibility.
- [ ] Teacher/supporter assignment and scoped student access.

### 4. Dashboard and reporting
- [ ] Replace all remaining placeholder metrics with tenant-scoped queries.
- [ ] Charts with loading, empty, error and permission states.
- [ ] Persist widget layouts server-side per user/role/school.
- [ ] Grade/time/school filters and audit-safe exports.
- [ ] Student and game leaderboards only after validated source events exist.

### 5. Curriculum pilot
- [ ] Choose the first pilot grade based on school/product readiness.
- [ ] Verify current official textbook edition and academic year.
- [ ] Upload, parse and review the pilot grade's textbooks.
- [ ] Map chapters/pages/chunks to skills.
- [ ] Teacher/supporter approval before activating skills.
- [ ] Keep all other grades in draft until pilot evaluation.

## Operational coach studio (admin development pilot)

- [x] Responsive coach workspace with learner selection, progress summary, mastery/confidence, due reviews and rewards.
- [x] One-click launch for lesson, practice, game, review and video learning sessions.
- [x] Weekly plan draft generation surfaced in the coach workspace, with explicit human-approval status.
- [x] Approved grade-matched media discovery surfaced in the coach workspace.
- [x] Achievement and points history surfaced in the coach workspace.
- [ ] Replace admin-only UUID entry with scoped school/teacher/student identity resolution before learner rollout.
- [ ] Add student-facing lesson player and verified assessment attempt submission.

## Coaching loop and operational learning APIs

- [x] Learning session start API linked to a learner and optional owned plan item.
- [x] Session completion API with learner engagement feedback (difficulty, boredom/engagement, confidence) and plan-item completion.
- [x] Human approval endpoint for draft learning plans; approval does not automatically message students.
- [x] Due spaced-review queue API for each learner.
- [x] Teacher/admin reward award API with bounded points and idempotent source reference.
- [ ] Learner-facing lesson player and interactive feedback flow.
- [ ] Adaptive next-activity policy combining mastery gain, engagement feedback, fatigue and learner choice.
- [ ] End-to-end Telegram/n8n delivery with teacher/supporter visibility and opt-out controls.

## Diagnostic assessment delivery (development)

- [x] Diagnostic run and run-item schema with grade/subject boundaries, difficulty adaptation state and response capture.
- [x] Adaptive skill/question selector: same-grade active skills, prerequisite gating, no repeated skill within a run, published question bank only.
- [x] Diagnostic assessment draft API using active skills and a teacher publication gate.
- [x] Published assessment question delivery API that never returns answer keys.
- [x] Grade-matched student attempt creation API.
- [ ] Student-facing diagnostic runner and response submission UI.
- [ ] Psychometric calibration, item discrimination/difficulty analysis and validated mastery thresholds before production decisions.

## Engagement and motivation system

- [x] Student engagement profile schema: interests, preferred formats, preferred session length and motivation signals.
- [x] Approved multimedia/game asset registry with grade, skill, accessibility, duration and content-rights metadata.
- [x] Student rewards read API: auditable point balance, recent ledger and earned achievements.
- [x] Idempotent points-award database function and initial achievement catalog.
- [x] Approved-content discovery API restricted to the student's requested grade and reviewed/licensed assets.
- [ ] Student-facing reward journey, avatar/collection progression, streaks and classroom-safe leaderboards.
- [ ] Adaptive content selection using observed engagement and learning gain (not clicks or screen time alone).
- [ ] Interactive game runtime, game event validation and evidence mapping to curriculum skills.
- [ ] Audio/video/story delivery with captions, transcript, source/rights checks and teacher controls.

## Full approved learning-product scope (must not be dropped)

- [ ] Learner 360 profile: grade, school/class context, diagnostic baseline, strengths, gaps, interests, learning preferences, pace and longitudinal progress.
- [ ] Iranian curriculum map for grades 2–12: official subjects, textbooks, chapters, objectives, prerequisite graph and academic-year edition control.
- [ ] Diagnostic assessment: adaptive entry assessment by subject/skill; distinguish unknown from weak; confidence and evidence trace.
- [ ] Personalized planning: annual/term/weekly/daily plans with realistic workload, school timetable, deadlines, revision and automatic adaptation.
- [ ] Teaching loop: explain → guided example → learner attempt → feedback → retrieval practice; adapt modality and difficulty.
- [ ] Homework workflow: teacher assignment intake, student reminders, photo/audio/text submissions, task-match verification, rubric-based review and teacher escalation for uncertain cases.
- [ ] Learning games: generate/curate safe HTML mini-games, quizzes and puzzles mapped to approved skills; record attempts and trusted score events.
- [ ] Motivation: points, badges, streaks and game leaderboards backed by auditable events and anti-cheating rules.
- [ ] Proactive coach: conversational help, encouragement, reflection and learner independence; never merely answer-copying.
- [ ] Support/teacher oversight: early-warning signals, intervention queue, manual correction of AI inferences, approvals for above-grade content and full audit trail.
- [ ] Guardian communication: scoped progress reports and school-approved notifications.
- [ ] Daily operations: assignment deadlines and reminders (including 22:00 cutoff where configured), completion follow-up and nightly class/grade reports.
- [ ] Safety: detect concerning messages and route to designated human support; no autonomous high-stakes decisions.
- [ ] Multi-modal input: Persian text, images and audio; OCR/ASR confidence and human fallback for uncertain recognition.
- [ ] Six distinct role-based workspaces: platform admin, school admin, supporter, teacher, student and guardian; responsive web and mobile.

## Subsequent product milestones

### 6. Learning engine
- [ ] Baseline diagnostic and learner profile.
- [ ] Personalized annual/term/weekly/daily plans.
- [ ] Interactive lessons and adaptive practice.
- [x] First mastery engine iteration: weighted evidence, confidence and review interval calculation deployed to DEV (v1.0; requires pilot calibration before production use).
- [x] Admin-only learning evidence API: validates evidence, records observer attribution, recomputes mastery and returns confidence/review recommendation.
- [x] Prerequisite-aware weekly plan draft API: selects active same-grade skills, prioritizes unassessed/weak/due skills, gates unmet prerequisites and creates reviewable draft items; no automatic student delivery.
- [x] Learner 360 progress API: aggregates mastery, confidence, earned achievements, points and latest plan.
- [x] Grade/subject-aligned diagnostic assessment draft API with skill-map snapshot; question wording still requires approved textbook source and teacher review.
- [x] Motivation foundation: achievement definitions, per-student earned achievements and idempotent points-award function restricted to completed items in approved/active plans.
- [x] Learning media catalog with grade range, skill mapping, transcript/captions, rights status and moderation gate; only approved, rights-cleared assets can be served.
- [ ] Spaced review and remediation.
- [ ] Above-grade content approval and safeguards.

### 7. Teacher, student and guardian experiences
- [ ] Teacher dashboard and classroom workspace.
- [ ] Student learning workspace.
- [ ] Guardian progress view and notifications.
- [ ] Supporter caseload and intervention workflows.

### 8. Motivation and engagement
- [ ] Game/event model and trusted score ledger.
- [ ] Points, achievements and anti-abuse controls.
- [ ] Per-game and per-grade leaderboards.
- [ ] Role-scoped widgets for engagement.

### 9. Quality, security and release
- [ ] Automated unit/integration/E2E tests.
- [ ] Cross-tenant authorization tests.
- [ ] Responsive visual QA: 320px, 375px, 768px, 1024px, 1440px.
- [ ] Accessibility, performance and load testing.
- [ ] Backup/restore and deployment rollback exercise.
- [ ] Production migration review and explicit release approval.

## Non-negotiable safety constraints

- Work on danoob-foundation and Neon development/feature branches only.
- Never modify Neon production, GitHub main, or the original active n8n workflow without explicit approval.
- n8n must call the DanooB API; it must not connect directly to Postgres.
- Do not fabricate school, student, score, curriculum or learning data.
- Never activate curriculum skills before source verification and educational review.
- Every tenant-facing read and write must enforce server-side scope; hiding a menu item is not authorization.
