# DanooB — Multi-role acceptance test plan

## Agreed role model
The six primary roles are fixed:
1. Global administrator (مدیر کل)
2. School administrator (مدیر مدرسه)
3. Teacher (معلم)
4. Support staff (پشتیبان)
5. Student (دانش‌آموز)
6. Parent/guardian (والد)

Every test must verify both allowed actions and denied actions. A role must never gain access merely because it knows a record UUID or URL.

## Test fixture policy
- Use synthetic people, synthetic contact details and a clearly named demo school.
- Never use a real student's identity or guardian contact data.
- Create the demo school and its classroom before creating a student, because student profiles are school-scoped.
- Upload one official, current textbook PDF as a test source; record its grade, subject, academic year, edition, source and SHA-256.
- Keep the test book private and unapproved until extraction, page/chunk integrity, Persian RTL normalization and human review have passed.
- Mark the demo student as test data and do not include the record in real school reports, leaderboards or production notifications.

## Role acceptance matrix

| Role | Must be able to | Must not be able to |
|---|---|---|
| Global administrator | Manage organizations, school admins, platform-wide settings, roles, audit and system health | Bypass audit logging or silently edit learning evidence |
| School administrator | Manage own school, branches, classrooms, school members, enrollment and school-level reports | Read or change another school's private records |
| Teacher | Access assigned classrooms/students, create assessments and plans, review evidence, give feedback and monitor assigned students | Change global settings, see unrelated classes or approve their own restricted content |
| Support staff | Review student onboarding, inspect permitted profiles, monitor alerts, help with content approval and escalate cases | Alter a teacher's academic decisions without trace or access unrelated schools |
| Student | See own learning plan, lessons, assignments, results, progress, rewards and games | See another student's private profile, guardian data or staff-only notes |
| Parent/guardian | See linked child's approved progress, schedule, attendance/assignment status and permitted reports | See other children or edit grades, evidence and teacher decisions |

## Test sequence

### A. Identity and tenancy
- Sign in as each of the six roles.
- Verify role assignment, school scope, classroom scope and linked-student relationships.
- Attempt direct URL/API access to an unrelated school's record; expect 403/404 and an audit event.
- Verify suspended/unassigned users cannot access protected pages.

### B. Curriculum book pipeline
- Upload the test PDF as an authorized support/admin user.
- Verify private storage, file signature, byte size and SHA-256.
- Verify job queue claim, extraction, Persian character normalization, page count and chunk hashes.
- Confirm scanned/image-only pages are flagged for OCR/manual processing, not silently treated as empty valid text.
- Verify extracted content remains pending human review and is not used for student teaching before approval.

### C. Student lifecycle
- Create the demo student under the demo school/class and assign grade 2–12 correctly.
- Link a synthetic guardian and an assigned teacher.
- Verify the student can only see their own profile and the parent only the linked child.
- Verify grade, stage, class, academic year and curriculum metadata are consistent.

### D. Learning cycle
- Run a diagnostic assessment.
- Record responses and evidence.
- Verify skill mastery changes only from valid evidence and follows the configured scoring rules.
- Generate a learning plan, review/approve it where required, execute a session and record completion.
- Confirm progress is recalculated and visible only to authorized roles.

### E. Games, points and achievements
- Distinguish game publishing/upload from game play and scoring; these are separate workflows.
- Record a game attempt with a server-validated score and idempotency key.
- Verify duplicate submissions do not award duplicate points.
- Verify the points ledger is append-only and reversals are explicit compensating entries.
- Award achievements only when their criteria are met; verify uniqueness per student/achievement.
- Test leaderboards by game, classroom, grade and school, with privacy-safe student labels.
- Test prize claim, staff approval and fulfillment audit trail.

### F. Release gates
- No cross-school access.
- No student/parent access to staff-only content.
- No unreviewed textbook content in live teaching.
- No points or achievement duplication.
- No leaderboard based on client-supplied scores.
- No production notifications from test fixtures.
- Record every result as pass/fail with request ID, role, expected result and observed result.

## Known implementation boundary
This document defines acceptance tests; it does not claim all listed workflows are already implemented. The current development database has schema for points, achievements and prize claims, but game-play event ingestion, authoritative scoring and leaderboard APIs still require implementation and end-to-end verification.
