# DanooB — Detailed Product & Architecture Baseline

Updated: 2026-12-29

## Decisions approved

1. Multi-school organization model: school → optional branches → academic years → classrooms.
2. Release order: admin/support console first; teacher and student experiences follow.
3. Roles: platform admin, school admin, teacher, supporter, student, guardian.
4. Enrollment: school/class code followed by approval from an authorized school operator.
5. Curriculum rollout: start with one selected grade; schema and APIs must support grades 2–12 from day one.

## Product boundaries

- The platform admin is global and may manage all schools.
- School admins are scoped to their own school and branches.
- Teachers and supporters receive explicit classroom/student assignments.
- Students are represented by a student profile linked to an authenticated app user.
- Guardians are linked through student_guardians and only see permitted progress.
- UI navigation is never an authorization boundary. Every server query and mutation must enforce tenant scope.
- Above-grade content requires explicit teacher/supporter approval.
- No sample values are presented as real school, student, score, or learning metrics.

## Data model

Existing relations retained:
- schools, school_memberships, app_users, user_identities
- students, teacher_student_assignments, student_guardians
- curriculum_books, skills, learning_plans, learning_evidence, student_skill_mastery
- student_enrollment_tokens, points_ledger, audit_events

New additive organization relations:
- school_branches: physical/administrative branches under a school
- academic_years: school-scoped year, optionally branch-scoped
- classrooms: grade and section for an academic year
- classroom_staff: explicit teacher/supporter assignment to a classroom
- classroom_enrollments: student-to-class membership per academic year
- enrollment_codes: hashed, expiring, revocable codes scoped to school/year/grade and optionally classroom
- enrollment_requests: authenticated applicant request, pending until authorized approval
- platform_user_roles: global platform roles; school roles remain in school_memberships; student/guardian roles are derived from profile/relationship records

No school, branch, class, academic year, or enrollment is created as seeded production-like data.

## Enrollment lifecycle

1. School admin creates a scoped enrollment code. Only a hash and last-four hint are stored.
2. Applicant authenticates with Neon Auth and submits the code plus required student display name and grade.
3. Server validates expiry, revocation, remaining uses, school/year/grade scope and duplicate requests.
4. Request is stored as pending; the applicant cannot self-approve or assign themselves a school role.
5. Authorized school admin reviews the request.
6. Approval transaction creates/links the student profile and classroom enrollment, increments code use, and writes audit_events.
7. Rejection/cancellation is auditable; secrets and raw codes are never logged.

## Authorization matrix

| Capability | Platform admin | School admin | Teacher | Supporter | Student | Guardian |
|---|---|---|---|---|---|---|
| Manage schools/branches | All | Own school (branch operations) | No | No | No | No |
| Manage academic years/classes | All | Own school | Assigned classes (limited) | Assigned classes (limited) | No | No |
| Issue enrollment codes | All | Own school | No by default | No by default | No | No |
| Approve enrollment | All | Own school | No by default | No by default | No | No |
| View student progress | All, audited | Own school | Assigned students | Assigned students | Own | Linked students with permission |
| Change global roles | Yes, audited | No | No | No | No | No |
| Approve above-grade learning | No blanket bypass; scoped educational approval | Scoped | Assigned students | Assigned students | Request only | View request |

The matrix is a product baseline. Exact per-action policy must be encoded server-side before enabling writes.

## Admin console modules

1. Overview: real KPIs, school/branch filters, time range, configurable widgets.
2. Schools: directory, details, branches, status, academic years.
3. Classrooms: grade/section, roster, teacher/supporter assignment.
4. Users & roles: central identity directory, scoped memberships, invitation and audit trail.
5. Students: profile, class history, learning profile, mastery/evidence, guardian links.
6. Enrollment: issue/revoke codes, pending requests, approve/reject with audit.
7. Curriculum: books, processing queue, page/chunk review, skill mapping and approval.
8. Learning operations: plans, assessment, review queue and above-grade approvals.
9. Engagement: point ledger, games and leaderboards only when source events are trustworthy.
10. Reports & widgets: role-scoped saved layouts and exportable reports.
11. Settings & audit: organization policies, integrations, access logs.

## UI principles

- Persian-first RTL, responsive from 320px to wide desktop.
- Mobile uses a true overlay drawer; desktop sidebar does not cover content.
- Dashboard cards use responsive grids; charts have accessible labels and empty states.
- No fixed-width content that forces horizontal scrolling.
- Loading, empty, permission-denied, stale, and error states are designed explicitly.
- Widget preferences will ultimately be server-side and role-scoped; localStorage is temporary prototype behavior only.

## Implementation sequence

1. Organization schema and migrations; test against an isolated Neon child branch.
2. Server-side authorization and tenant-scope helpers.
3. Schools/branches/academic years/classrooms admin pages.
4. Enrollment code + request + approval lifecycle.
5. User/role management and student detail.
6. Dashboard metrics/widgets from tenant-scoped SQL.
7. Curriculum pilot grade selection, source verification, processing and review.
8. Teacher/supporter and student portals.
9. Learning engine, assessment, mastery, spaced review and above-grade approval.
10. Games/points, analytics, audit, performance and security tests.

## Safety

- Work only on Git branch danoob-foundation and Neon development/feature branches.
- Never alter production branch or original n8n workflow.
- Add migrations as versioned SQL files. Test on an isolated child branch before applying to shared DEV.
- Do not enable student-facing curriculum skills until official grade/textbook alignment and educational review are complete.


## Delivery status — 2026-12-29

### Completed in DEV
- The organization migration was applied to the Neon development branch after successful application on an isolated child branch.
- School directory and school detail pages are implemented.
- Platform-admin school creation, branch creation, academic-year creation, and classroom creation endpoints are implemented.
- Organization mutations write audit events and use exact Neon Auth subject mapping into the central identity model.
- Classroom homeroom teacher assignment requires an active teacher membership in the same school.
- Class enrollment constraints prevent cross-school and cross-academic-year linking at the database layer.

### In progress
- Full role-to-permission policy and school-admin delegation.
- Enrollment code lifecycle and approval workflow.
- Student roster, class transfers and guardian relationship administration.
- Server-persisted role-scoped widget preferences.
- Responsive visual QA across phone, tablet and desktop breakpoints.

### Not enabled
- No schools or classes have been seeded as fake operational data.
- No student curriculum skills have been activated.
- No changes to the production Neon branch or original n8n workflow.
