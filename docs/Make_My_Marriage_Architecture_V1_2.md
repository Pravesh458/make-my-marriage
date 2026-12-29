# Make My Marriage — System Design and Architecture V1.2

**Date:** 25 December 2026  
**Source:** Make_My_Marriage_Architecture_V1_2.pdf, updated for Database Design V1.1, API Design V1 and later confirmed requirements.  
**Status:** Design baseline, not a deployed application. Provider behavior, costs, security and performance remain to be tested.

## 1. System goals and decisions

Make My Marriage is an English-language, collaborative Indian wedding planning application built by one beginner developer using Codex as an AI-assisted engineering tool. The goal is a complete, understandable portfolio project, not a distributed enterprise platform.

| Area | Design |
| --- | --- |
| Frontend | React with Vite and JavaScript, Tailwind CSS, React Router, Axios, React Context, TanStack Query |
| Backend | Java, Spring Boot, Spring Web, Spring Security, Spring Data JPA/Hibernate, Bean Validation, Maven |
| Database | Managed Neon PostgreSQL, Flyway, UUID primary keys, relational integrity |
| Media | Private Neon Object Storage and short-lived signed URLs, subject to region/availability verification |
| Email | Brevo HTTPS transactional API instead of Resend; verified sender and activation required |
| Authentication | JWT, revocable database-backed session, Secure HttpOnly cookie; no refresh token |
| Hosting | Planned combined deployment: one Docker container on Vercel, one public origin; verify runtime and scheduling capability first |
| Background work | PostgreSQL durable jobs; external scheduled invocation; no dependence on always-running JVM |
| Cache | Upstash Redis recommended, not yet approved; begin with PostgreSQL, introduce only if useful |
| Development | Git/GitHub, Codex, separate dev/test data, no local PostgreSQL requirement |
| Cost | Prefer free usage; no custom domain purchase planned; actual availability, activation and quotas must be confirmed |

Decisions supersede older drafts: no standalone vendor table; organizers may only view expenses and guests; required non-overlapping event start/end; one family invitation and independent latest RSVP per event; automatic guest reminders; gallery remains accessible after archive. Haldi and Mehendi are separate example functions.

## 2. High-level architecture

```mermaid
flowchart TB
    U[Couples, organizers and guests<br/>Phone or laptop]
    subgraph App[One HTTPS origin / proposed Vercel container]
        W[Compiled React SPA]
        API[Spring Boot REST API<br/>/api/v1]
        SEC[Spring Security + feature services]
        W -->|JSON / cookies| API
        API --> SEC
    end
    U -->|Load page| W
    SEC --> DB[(Neon PostgreSQL)]
    SEC --> MEDIA[(Private object storage)]
    SEC --> MAIL[Brevo transactional email API]
    SEC -. optional .-> REDIS[(Redis / Upstash)]
    U <-->|Short-lived signed upload/download URL| MEDIA
    S[Protected scheduled invocation] -->|Service credential| API
```

The browser receives the compiled React files and sends REST requests to Java. Spring Boot authenticates accounts, checks permissions and business rules, and accesses the database. PostgreSQL is the permanent source of truth; storing records outside the container protects them when the container restarts. Photos are in private object storage, not in the database or container. Brevo sends transactional messages. Signed URLs permit direct, limited file transfers without exposing the storage account credentials.

### Why a modular monolith?

- One Java application divided into feature packages, one repository, one deployment and one relational database.
- A single transaction can commit a task plus assignments, a family reply plus notification, or an event change plus email job together.
- Easier to develop, debug, deploy and test alone; no distributed transactions or service discovery.
- Scale up or add application instances as needed; make jobs idempotent and use shared database row locks. Do not split into microservices prematurely.
- V2 considerations: independent scaling only after measurements justify it, additional features beyond scope.

## 3. Roles and user lifecycle

| Actor | Access |
| --- | --- |
| Owner | Creates workspace; administrative permissions; sole co-admin invitation/removal, permanent deletion |
| Co-admin | Optional partner; manages planning like owner, without owner-only operations |
| Organizer | Read planning, expenses, guests; update assigned task status, comment, own album management and uploads |
| Guest | No registered account; access only selected invitation events and/or active shared gallery via separate token |

Account identity differs from wedding membership. An account may have one ACTIVE membership; an archived wedding retains it. Owner cannot transfer ownership or be removed individually. Co-admin optional; no organizer promotion. Invite via email, verify matching account and accept atomically. Removing an organizer stops wedding access on the next request; keep account, completed task history and comments. Remove incomplete active assignments, preserve assignment history and flag unassigned work. Removed user may join another wedding.

### User journeys

- Owner: register → verification email link → login → create wedding plus owner membership in one transaction → dashboard → optional co-admin and organizer invitations.
- Invited member: invitation link → register/login with verified matching address → accept → existing wedding workspace; never create another wedding to accept.
- Existing user with membership → dashboard after login. Verified account with no current membership may set up or accept invite.
- Guest: private family link → selected events → latest response per function; no login. Separate gallery link gives view/download only.
- Archive: planning read-only, guest RSVP closed, scheduled reminders stopped; memberships retained, gallery management and public access continue if active.
- Reopen: explicit admin action and deadline/state validation. Permanent deletion: owner-only explicit confirmation, delete associated wedding records, revoke links and queue media removal; accounts retained.

## 4. Frontend design

Use a single responsive React SPA. Separate public routes (landing, register, login, verify-email, forgot/reset password, member invitation, guest invitation, gallery) and protected routes (setup, dashboard, events/calendar, organizers, tasks/My Tasks, expenses, guests, invitations/RSVP, notifications, gallery management, profile/settings). UI route names are not REST API paths.

- Vite builds the app. React Router resolves screens. Axios calls `/api/v1`; send CSRF token on applicable requests. React Context contains account/membership, TanStack Query fetches and invalidates server data.
- Require backend authorization on every operation; hide unauthorized controls for UX, not as a security boundary.
- After logout, password reset, expiry, or removal, clear private data and direct to relevant login/no-access screen. Use controlled forms, validation, loading/error/empty states, and keyboard navigation.
- Serve SPA entry HTML only for supported client routes; unknown `/api/*` paths return structured API errors.
- No cross-wedding selector in V1. English, INR, IST presentation; date/time transport in ISO 8601 with offset.
- Approved visual language: burgundy #792846, blush #E8B4BC, ivory #FFFBF6, charcoal #292421, muted taupe #655C56, sage #557A68; Playfair Display + Inter, light theme, shared 8px buttons/inputs, restrained cards. Compact sticky desktop sidebar and mobile drawer. Personalized countdown banner, task/event/guest/expense cards, action-needed widgets, notification bell and per-widget empty states. Dedicated auth pages.

## 5. Backend architecture

```mermaid
flowchart LR
    R[HTTP request] --> F[Spring Security filters]
    F --> C[REST controller / DTO validation]
    C --> S[Service / role and business rules]
    S --> P[Spring Data repository]
    P --> DB[(PostgreSQL)]
    S --> I[Integration adapters]
    I --> E[Email / storage / optional cache]
```

Controllers parse and validate DTOs. Services enforce wedding/membership scope, transactions and business rules. Repositories use parameterized queries/JPA. Integration adapters handle infrastructure; they do not decide product permissions. Central exception handler maps errors into stable JSON codes and request IDs.

| Feature package | Responsibility |
| --- | --- |
| auth | Register, verify, login/logout, password reset/change, session revocation |
| wedding | Workspace setup/settings, membership, co-admin, archive/delete |
| dashboard | Derived totals, upcoming events/tasks/payments, counts |
| event | Events, schedule validation, permanent share lock |
| organizer | Membership invitations, join/resend/cancel/remove; preserve history |
| task | Shared status, assignments, comments, deadlines, My Tasks |
| expense (older draft: vendor) | Expense records and embedded contacts, paid checkbox, exact totals |
| guest | Family identity, selected events, size, search/filter |
| invitation | One private family link, share/send, rotate/revoke, job status |
| rsvp | Per-event latest response, deadlines, attendance counts |
| notification | Member inbox, read state, reminders, background processing |
| gallery | Albums, photos, private storage, access links, cleanup |
| settings | Profile/account and wedding preferences; reuse auth/wedding services |

Shared infrastructure: authentication/security config, exception handling, DTOs/validation, database config, job worker adapters, storage/email integrations, clock (IST reminders), logging. Avoid overengineering package dependencies.

### Suggested repository layout

```text
make-my-marriage/
  frontend/            # React/Vite
  backend/             # Spring Boot/Maven
    src/main/java/     # Feature packages and integration adapters
    src/main/resources/db/migration/V1__make_my_marriage.sql
    src/test/
  docs/                # PRD, architecture, DB and API MD, OpenAPI YAML
  Dockerfile
  .gitignore
  README.md
```

## 6. Authentication and public access

Authentication identifies who is requesting; authorization decides whether they may perform the action.

### Login sequence

```mermaid
sequenceDiagram
    participant R as React
    participant J as Spring Boot
    participant D as PostgreSQL
    R->>J: GET /api/v1/auth/csrf
    J-->>R: CSRF token
    R->>J: POST /api/v1/auth/login + X-CSRF-TOKEN
    J->>D: Find normalized email, check hash/verification
    J->>D: Create revocable login session
    J-->>R: 200 + Secure HttpOnly JWT cookie + membership
    R->>J: GET /api/v1/dashboard
    J->>D: Validate session and current membership
    J-->>R: Scoped dashboard JSON
```

- Unique normalized email, BCrypt password hash; verification mandatory before login. Verification and password reset links are expiring, one-time tokens stored as hashes. Proposed/contract lifetimes: 24h verification, 30 minutes reset.
- Access JWT signed with account ID, login/session ID, issuer/audience and expiry. 60-minute lifetime; no refresh token. Host-only Secure HttpOnly SameSite=Lax cookie `MMM_SESSION`; frontend JavaScript cannot read it.
- For protected requests verify signature, issuer/audience, expiry, non-revoked session and current live membership. Look up resource within that wedding. Never rely on stale role claim.
- CSRF token endpoint; send `X-CSRF-TOKEN` for applicable mutations, including account POSTs. Refresh token value after login/logout (CSRF, not refresh JWT). Check origins, rate-limit account/public-link attempts.
- Logout invalidates current session; password reset/change revokes all; verify email does not automatically log in. No raw passwords, JWTs or tokens in logs.
- Guest invitation and gallery use distinct long secure random tokens. Store lookup hash and encrypted reusable copy where reshare is necessary; do not store reusable plaintext. Public API uses dedicated `X-Invitation-Token` / `X-Gallery-Token` headers. Revoke/rotate and restrict token scope to exact family/wedding.
- Apply HTTPS, no-referrer and no-store on private-link pages; avoid leaking tokens, guest contacts, identifiers in analytics, redirects or URLs logged by server. Only show necessary event/album information.

## 7. Data model and transaction boundaries

The database baseline is Database Design V1.1 and `V1__make_my_marriage.sql`. Schema `mmm`, 22 tables, 2 reporting views. Use UUID PKs, composite wedding-scoped foreign keys, CHECK/UNIQUE/partial indexes, exact NUMERIC(12,2) amounts (Java BigDecimal), timestamptz for deadlines/event time and date for wedding date. Flyway migrations version schema; first run on empty disposable Neon branch.

| Domain | Tables |
| --- | --- |
| Accounts | accounts, login_sessions, account_tokens |
| Wedding/roles | weddings, memberships, member_invitations |
| Events | events |
| Tasks | tasks, task_assignments, task_comments |
| Expenses | expenses |
| Guests | guest_families, family_events |
| Invitations | invitation_links |
| RSVP | rsvps |
| Gallery | albums, photos, gallery_links |
| Inbox | notifications |
| Jobs | email_jobs, send_reservations, file_cleanup |

Views: `event_attendance` (invited/response/confirmed attendance per event), `expense_totals` (payable/paid/pending totals). Calculate rather than storing redundant counts.

### Transaction rules and race safety

Scope every query by wedding and actor. Under READ COMMITTED, acquire wedding row lock first for conflicting operations, revalidate row/state/permission after lock. Use constraints as additional safety.

| Operation | Atomic action |
| --- | --- |
| Create wedding | Wedding plus exactly one owner |
| Accept invite | Check active verified email, membership/role capacity, insert membership, consume invite |
| Create/reschedule event | Required end > start, no overlap in same wedding; validate under row lock, queue change email if applicable |
| Share/send invitation | Create/reuse family link, permanent lock included events, record distribution/queue job before returning link |
| Delete unshared event | Confirm no share lock/no manual RSVP and no linked task/expense/album; remove unused associations and event |
| Create task | Task plus at least one active assignee; preserve history on removals |
| Complete task | Shared status and completion fields together; deduplicate alert |
| Payment | Paid flag and paid timestamp together; repeat true preserves timestamp |
| Reply/change family size | Validate selected event and shared family cap, upsert latest reply or reject invalid size reduction; update counts from DB |
| Remove photo/album/wedding | Remove metadata and queue durable object cleanup within transaction; preserve records required for cleanup/quota |

### Event scheduling and locking

Both start and end required; interval overlap is detected using `existing.start < new.end AND existing.end > new.start` (excluding itself on edit). Adjacent events allowed. Duplicate event names permitted. Reception may occur after wedding date.

Permanent `invitation_locked_at` is set on a real share/send initiation or manual RSVP (including uncertain send outcomes). Preview does not lock. If a new event is added to an already shared family invitation, lock it in the same transaction; remove current response when event selection is removed, but never unlock the event. After actual share, no delete action on event; direct API rejects. Time/date/venue changes can still be made, validated, and queued for affected families. Before share, move/delete linked tasks, expenses and albums explicitly. Whole-wedding deletion is a separate owner operation.

### RSVP example

Sharma family size 4, invited to Haldi and Mehendi. They may accept Haldi for 3 people and Mehendi for 4. Each event has its own current response, one family-event relationship, one reusable link. Accepted = 1..familySize; Maybe or Declined = zero confirmed; no row = waiting. Family-size reduction below 4 fails until the affected reply changes. Admin can enter phone confirmation and correct after deadline while active; guests may update only before common deadline and while eligible. Headcount is per event, not total unique people across all functions.

### Task and money decisions

Tasks are general wedding tasks or optionally linked to an event. Assign admins or organizers in many-to-many assignment rows. One shared status; overdue computed. Assignee or admin may reopen. Removal may leave incomplete tasks needing assignment. Store history and comments.

Expenses contain optional vendor name/contact directly, optional event, amount, payment due date, paid flag and date paid; no vendor FK, budget or installments. Java BigDecimal, API decimal strings, PostgreSQL NUMERIC. No real financial transaction.

## 8. API design

REST version prefix `/api/v1`. JSON camelCase; UUIDs; ISO dates/times with offset; money exact decimal strings. Standard pagination `page=0&size=20`, maximum 100. DTO fields whitelist. API Design V1 Markdown contains 84 operations / 65 routes; OpenAPI YAML is the detailed schema and operation contract. Use its final routes instead of older examples in architecture PDF.

Representative paths:

| Method and path | Purpose |
| --- | --- |
| POST /auth/login | Verified credentials → session cookie |
| GET /auth/me | Current account and membership |
| GET /weddings/current | Current wedding settings |
| GET /dashboard | Derived scoped summary |
| POST /events | Validate time and create event |
| PATCH /tasks/{id}/status | Update shared task state |
| POST /guests | Admin adds family |
| POST /guests/{id}/invitation/share | Mark sharing, lock events, return family link |
| PUT /public/invitation/events/{eventId}/rsvp | Public guest submits latest response |
| POST /albums/{id}/photos/upload-url | Reserve pending metadata and signed upload URL |

Example guest RSVP:
```http
PUT /api/v1/public/invitation/events/{eventId}/rsvp
X-Invitation-Token: <family-token>
Content-Type: application/json

{"response":"ACCEPTED","attendingCount":3}
```

Backend resolves family from header token, not a trusted client-supplied family ID. Check selected event, active link/wedding, deadline and family cap, then atomically upsert. Response returns scoped data. Dashboard count recomputed or safe cache invalidated after commit.

Responses: 200 read/update, 201 create, 202 queued, 204 no body; 400 invalid input, 401 missing/expired authentication, 403 forbidden, 404 not found/out of scope, 409 state conflict, 429 rate limit, 503 temporary service error, 500 unexpected failure. Error JSON includes code, message, fieldErrors and requestId; no SQL, stack trace or secrets.

## 9. Email, notifications and background work

### Email service — Brevo

Use HTTPS transactional API with server-only credentials. Verify sender and transactional activation; no custom domain purchase planned. Test messages to at least two controlled recipient addresses before enabling public account flows. Never redirect another user's verification/reset token to a test inbox. Use isolated/read-only recruiter demo if real delivery isn't verified.

Types: account verification, password reset, member invitations, guest invitation, event changes, RSVP reminders and event reminders. Families without email can be served by manual link sharing; no guest email job without valid address.

Durable `email_jobs` transactionally queued before external send. Process bounded batches; lease claimed jobs, reserve provider quota with advisory lock and send reservation record, recheck current relevance, store provider message ID/status. Accepted by provider is not confirmed delivery. Capacity reserved for urgent account requests. Retry clear transient failure up to three total attempts (proposed policy); expired/stale jobs stop. If timeout outcome is unknown, record/resolve it rather than blindly duplicating a send. Rate-limited user-triggered retry for eligible failed requests.

### In-app notifications and reminder schedule

| Trigger | Recipient/channel |
| --- | --- |
| Task assigned | Assignees, in app |
| Task completed or RSVP saved | Relevant admins, in app; no duplicate if unchanged |
| Task due tomorrow (incomplete) | Assignees, in app |
| Payment due tomorrow (unpaid) | Admins, in app |
| Event tomorrow | Current wedding members, in app; accepted guest families by email |
| RSVP deadline tomorrow | Families with at least one waiting/Maybe event by email |

Reminders one calendar day before in Asia/Kolkata. Planned daily 9 AM IST plus hourly recovery; recheck updated deadline, event or payment, archived state, family eligibility and email availability at send time. Dedupe by recipient/type/entity/occurrence date. Own notifications read/unread plus mark all read. No routine task or payment reminder email.

```mermaid
flowchart LR
    S[External schedule] --> J[Protected internal job API]
    J --> D[(PostgreSQL: find due items and dedupe)]
    D --> N[In-app notifications]
    D --> E[Durable email jobs]
    E --> B[Bounded email worker / Brevo]
    J --> C[File cleanup worker]
```

Separate service bearer credential; never a user JWT. Final internal API operations POST /internal/jobs/reminders, /email-processing and /file-cleanup. Scheduler adapter must match available Vercel HTTP method, auth and runtime. Vercel capability and frequency must be tested; do not assume JVM @Scheduled runs while idle. Recover missed work within sensible windows.

## 10. Photo storage and gallery workflow

- Use private Neon Object Storage if available in selected region and plan. DB stores metadata, album, uploader, unique staging/final/preview keys and states. No raw files stored in PostgreSQL.
- Member selects JPEG/PNG/WebP files (proposed max ten per batch, 5 MB per file). Backend checks role, album, quota; reserves PENDING record plus short-lived signed upload URL for exact staging key, size/type restrictions.
- Browser directly uploads. Completion endpoint verifies uploader and actual bytes/format/dimensions, removes EXIF/location, creates clean final image and preview at new keys; only verified READY objects visible. Clean staging and abandoned uploads after credentials expire. Retry safely.
- Admin/organizer may upload to any album. Albums may link to event or be general. Admin delete any album/photo; organizer delete own uploaded photos or own empty album, edit own album. Public guests view/download only with active separate gallery token; photo signed download URL proposed 2 minutes.
- Revoke/rotate gallery link immediately stops new authorization; issued signed URL can live until expiry, downloaded files cannot be recalled. Archived wedding still allows authorized gallery management and public views with active link.
- On deletion hide metadata immediately, then durable file_cleanup job removes final/preview/staging keys; never reuse storage keys. Queue survives wedding deletion, verify in-flight safety.
- Proposed initial soft cap: 100 photos or 100 MB per wedding, whichever first; confirm project quotas, preview/transfer usage and upload support before committing.

## 11. Performance, resilience and observability

PostgreSQL source of truth. Index wedding IDs, status, due dates, lookup tokens and relation pairs per migration. Use paginated stable lists and search; aggregate event/task/guest/expense data. Frontend query cache invalidation on mutation; optionally refresh visible dashboard/inbox around 60s.

Optional Upstash Redis: only cache non-sensitive derived totals with key scoped to wedding, role and filter; proposed TTL 60s; invalidate after committed task/payment/RSVP changes. Do not put personal contacts, JWT or raw tokens in cache. Start without Redis unless measurement supports it; rate-limiting must still be safe. If approved and cache unavailable, read database; sensitive requests requiring unavailable rate-limit enforcement fail closed.

| Failure | Handling |
| --- | --- |
| DB unavailable | Private reads/writes fail gracefully; no false success |
| Redis failure | Fall back to DB for totals; safe rate-limit handling |
| Upload interrupted | Pending remains hidden; retry only failed files; cleanup abandoned staging |
| Brevo timeout | Unknown outcome and status; no blind duplicate sends; manual share available |
| Scheduler misses run | Durable dedupe, catch-up job, recheck time/state/eligibility |
| Container cold start | No lost permanent state, measure first response separately |

Structured request ID, durations, status, job failures, queue lag, storage usage, connection usage. Redact passwords, cookies, CSRF, tokens, signed URLs, guest contact and private financial data. Health check without exposing secrets. Restrict access, rotate credentials, separate dev and live, HTTPS database connection with certificate verification, backups and restore test.

## 12. Deployment design

Planned single combined deployment on Vercel Container Runtime; **not a confirmed deployed capability for this project**. Use a small proof of concept before committing to the platform. No custom domain planned.

1. Development: React dev server and Spring Boot on laptop; Vite proxy /api to Java, Neon development branch. No local PostgreSQL install. Keep local config out of Git.
2. CI: GitHub Actions builds frontend, runs Maven tests, migration checks on disposable database, lint/test and review before release. Use controlled fixture data and simulated email.
3. Multi-stage root Dockerfile builds Vite assets and copies into Spring Boot static resources; Maven assembles runnable JAR; final image runs Java. Set supported container port.
4. Serve SPA entry for known UI routes (including invite/gallery links); keep API errors distinct. Same origin simplifies cookie/CSRF; verify assets, direct route refresh, login, CORS for storage.
5. Vercel Container preset, environment variables for database credentials, JWT signing, token encryption, storage, Brevo API key, schedule secret. No secrets in bundled React assets. Private/public environments separated.
6. Validate Vercel scheduler capability/auth/method, cold starts and runtime limits. Call protected job routes; if selected runtime cannot satisfy the design, choose an appropriate compatible deployment before production, not pretend a successful deployment.

### Cost and provider assumptions (from architecture PDF, not re-verified)

| Service | Original planning allowance |
| --- | --- |
| Brevo | 300 sends/day; sender verification / activation and deliverability must be tested |
| Neon | 1 GB PostgreSQL + 5 GB object storage per project in original plan assumption; separate compute/transfer/region limits |
| Vercel | Hobby limits; Container Runtime and Schedules were described as beta; original scheduling estimate 5,000 monthly runs and 15-minute minimum, legacy cron lower frequency |
| Upstash | Optional recommended cache; original estimate 250 MB / 500,000 commands per month |
| GitHub | Included Actions/storage within account plan |

These are historical planning figures from 24 December 2026, not a new check or pricing guarantee. Confirm actual provider plans, activation, eligibility, limits and region at deployment. Free/INR 0 is a target, not a guarantee.

## 13. Testing and implementation plan

- Unit: JUnit/Mockito for permissions, task status, RSVP cap, event overlap, date/IST and reminders.
- Integration: disposable Neon PostgreSQL branch, verify Flyway migration and rollback-only fixture, uniqueness and same-wedding FKs, transactions and concurrent requests.
- API: OpenAPI validation, DTO and error handling, CSRF/session/revocation, tenant isolation, public token scopes, expiration, archived state.
- E2E: Playwright desktop and mobile, owner setup, invite accept, organizer status-only actions, guest link/RSVP, payment, photo upload/download and archive.
- Concurrency: two invites accepted simultaneously, two assignees complete, share vs delete, size edit vs RSVP, concurrent schedule, quota/job leases, upload vs delete. Repeated PUT does not duplicate attendance; stale reminders skipped.
- External: verified sender, controlled email, storage signed URLs and file content checks, scheduled calls and cleanup; no real contacts in test data.
- Performance targets (not measured): ordinary API p95 <1s, common page <3s; measure idle cold start and file transfers separately. Optional later load simulation: 100 weddings, 500 families and 20 organizers per wedding.

Build order: docs/schema/API and UI design → small full-stack deployment trial → auth/setup → events/organizers/tasks → expenses/dashboard → guests/invitations/RSVP → notifications/gallery/settings → integration/security tests → documentation and portfolio deployment.

## 14. Outstanding decisions and references

- Upstash remains optional recommendation.
- Verify provider plan, storage region, sender activation, deployment runtime/schedule adapter, media cap and backup/restore.
- PRD gaps: wedding cover upload, profile editing/photo, optional event coordinator and service category are not yet represented in final API/schema; manual RSVP reminder and dedicated bulk send routes require explicit decision if retained. Do not silently expand schema or route contract.
- Define/verify member-invite expiry and production operational settings before coding related features. Account link lifetimes and JWT contract are specified above.
- Authoritative technical companions: Database Design V1.1, `V1__make_my_marriage.sql`, `verify_make_my_marriage.sql`, API Design V1 and `Make_My_Marriage_OpenAPI_V1.yaml`.
- Original architecture references: Vercel container runtime/schedules, Brevo sender and transactional API, Neon database/storage docs, Spring Boot static content and Spring Security, OWASP access control/CSRF/password reset/file uploads, Upstash Redis and Neon/Vercel free-tier documentation. Consult current official docs at implementation/deployment; this Markdown converts the earlier design, not a new provider research report.

**Design only. No live migration, backend implementation, deployment, external email delivery or performance test has been performed for this conversion.**
