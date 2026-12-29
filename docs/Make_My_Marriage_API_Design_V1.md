# Make My Marriage — API Design V1

**REST contract based on Database V1.1 and Architecture V1.2.**

Source: Make_My_Marriage_API_Design_V1.pdf (24 December 2026). Markdown conversion; methods and paths retained. The companion `Make_My_Marriage_OpenAPI_V1.yaml` defines full DTO fields, parameter and response schemas.

84 API operations across 65 routes; 62 named DTO schemas in the companion OpenAPI YAML. React calls Java Spring Boot at /api/v1. The backend checks requests, permissions and business rules, then reads or writes Neon PostgreSQL. The API contract is a design baseline, not a deployed service.

| Common decision | Contract |
| --- | --- |
| Authentication | 60-minute signed JWT in Secure, HttpOnly, host-only SameSite=Lax cookie; revocable DB session; no refresh token. |
| Authorization | Current wedding membership retrieved for every protected request. Owner and co-admin = admin. Organizer permissions are narrower. |
| Formats | JSON with camelCase fields; UUID IDs; ISO 8601 timestamps with offset; dates yyyy-MM-dd; exact INR decimal strings (BigDecimal). |
| Public guests | Dedicated X-Invitation-Token and X-Gallery-Token headers; never return other families, contacts, or internal fields. |
| Pagination | page starts at 0; size defaults to 20, maximum 100; lists return data, page, size, totalElements, totalPages. |
| API success | 200 read/update; 201 created; 202 queued; 204 no response body. Creates may return Location header during implementation. |
| Error handling | Common code, message, fieldErrors, requestId. Scope missing or foreign records as 404, denied action as 403, invalid data as 400, conflict as 409. |

What is in the companion OpenAPI file? Every endpoint has method, path, input DTO, response DTO, permission, HTTP status and relevant parameters. Import the YAML into an OpenAPI-compatible editor or client to review it while implementing Spring Boot controllers. This Markdown is the human-readable endpoint reference.

Validation and implementation status YAML parsed, operation identifiers unique, all schema references resolve, path variables match, and each operation has a success response. Full OpenAPI validator and live server tests were not available. Database and backend execution remain pending.

## 1. Authentication

Register, verify email, sign in, manage password and revoke access.

### Authentication

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| POST `/auth/register` | Public + CSRF | 202 / Register → Message | Generic acknowledgement; normalize email, hash password, queue verification. |
| POST `/auth/verify-email` | Public + CSRF | 200 / Token → Message | Consume valid single-use token; set verifiedAt. No automatic login. |
| POST `/auth/resend-verification` | Public + CSRF | 202 / Email → Message | Generic response; rotate unused token for eligible account; rate limit. |
| POST `/auth/login` | Public + CSRF | 200 / Login → LoginResult | Verified email required; issue 60-minute HttpOnly cookie and create session. |
| POST `/auth/logout` | Account | 204 / - → — | Revoke current session and clear cookie. |
| POST `/auth/forgot-password` | Public + CSRF | 202 / Email → Message | Generic response; queue reset email for eligible account. |
| POST `/auth/reset-password` | Public + CSRF | 200 / ResetPassword → Message | Consume token, update hash and revoke all sessions atomically. |
| POST `/auth/change-password` | Account | 204 / ChangePassword → — | Check current password; revoke all sessions and clear cookie. |
| GET `/auth/me` | Account | 200 / - → Account | Return live membership or null; never return password hash. |
| GET `/auth/csrf` | Public | 200 / - → Csrf | Obtain CSRF token; refresh after login or logout. |

### Example: login

```http
POST /api/v1/auth/login
{"email":"rahul@example.com","password":"<example-password>"}
200 Set-Cookie: MMM_SESSION=<signed-jwt>; HttpOnly; Secure
{"data":{"accountId":"<uuid>","fullName":"Rahul Sharma",
"email":"rahul@example.com","membership":null,"expiresIn":3600}}
```

The cookie includes SameSite=Lax. Obtain CSRF token from /auth/csrf and send X-CSRF-TOKEN for cookie-authenticated mutations and public account POSTs; obtain a new CSRF value after login/logout. Require verified email. Verification link proposed 24 hours; password reset 30 minutes. Passwords, verification or reset tokens and credential hashes never appear in response DTOs.

## 2. Wedding and membership

One current wedding per account. Owner and optional co-admin; multiple organizers.

### Wedding and membership

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| POST `/weddings` | Verified account | 201 / WeddingCreate → Wedding | No current membership; create wedding and owner in one transaction. |
| GET `/weddings/current` | Member | 200 / - → Wedding | Current membership determines wedding; archived reads allowed. |
| PATCH `/weddings/current` | Admin | 200 / WeddingPatch → Wedding | Update supplied fields only; validate RSVP deadline and event schedule. |
| POST `/weddings/current/archive` | Admin | 200 / - → Wedding | Freeze planning and guest RSVP; retain memberships and gallery. |
| POST `/weddings/current/reopen` | Admin | 200 / - → Wedding | Restore planning; validate existing deadline before accepting responses. |
| DELETE `/weddings/current` | Owner | 204 / DeleteWedding → — | Explicit confirmed owner action; cascade records and queue media cleanup. |
| GET `/members` | Member | 200 / - → Membership[] | List current members; optionally include removed history for admin. |
| DELETE `/members/{memberId}` | Admin | 204 / - → — | Owner only for co-admin removal; never remove owner; retain history and remove incomplete assignments. |
| POST `/member-invitations` | Admin | 201 / MemberInviteCreate → MemberInvite | Owner only can invite co-admin; create pending invitation and email job. |
| GET `/member-invitations` | Admin | 200 / - → MemberInvite[] | List pending and historical invitations within wedding. |
| POST `/member-invitations/accept` | Verified account | 201 / Token → Membership | Verified matching email; active wedding; available role; no current membership. |
| POST `/member-invitations/{id}/resend` | Admin | 202 / - → MemberInvite | Rotate token on existing pending/expired invitation; owner only for co-admin. |
| DELETE `/member-invitations/{id}` | Admin | 204 / - → — | Cancel unaccepted invitation; owner only for co-admin. |

Archive retains membership and freezes planning, guest RSVP and email reminders; gallery still available. Reopen is explicit. Only owner may permanently delete. Co-admin invite, resend/cancel and removal are owner-only. Removing organizer preserves completed tasks and comments.

## 3. Events and tasks

Event scheduling and shared task status.

### Events

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| GET `/events` | Member | 200 / - → Event[] | Chronological order. |
| GET `/events/{id}` | Member | 200 / - → Event | Current wedding only. |
| POST `/events` | Admin | 201 / EventCreate → Event | Required times; lock wedding, reject overlap, allow duplicate names. |
| PATCH `/events/{id}` | Admin | 200 / EventPatch → Event | Revalidate schedule; queue affected-family change emails atomically. |
| DELETE `/events/{id}` | Admin | 204 / - → — | Reject permanently locked event or linked task/expense/album. Remove unused associations in transaction. |

### Tasks

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| GET `/tasks` | Member | 200 / - → Task[] | Return computed overdue/needsAssignment. |
| GET `/tasks/{id}` | Member | 200 / - → Task | Current wedding only. |
| POST `/tasks` | Admin | 201 / TaskCreate → Task | At least one active same-wedding assignee; atomic create. |
| PATCH `/tasks/{id}` | Admin | 200 / TaskPatch → Task | Title, description, optional event and deadline only. |
| DELETE `/tasks/{id}` | Admin | 204 / - → — | Remove task and dependent comments/assignments. |
| PUT `/tasks/{id}/assignments` | Admin | 200 / TaskAssignments → Task | Replace active assignment set, preserve removed assignment rows. |
| PATCH `/tasks/{id}/status` | Admin or assignee | 200 / TaskStatus → Task | Shared status; set or clear current completion fields; allow reopening. |
| GET `/tasks/{id}/comments` | Member | 200 / - → Comment[] | Chronological comments, including removed authors. |
| POST `/tasks/{id}/comments` | Member | 201 / CommentCreate → Comment | Author from current membership; notify relevant members. |

Event lock is permanent once a real share/send is initiated or manual RSVP exists. For unshared event removal, explicitly move/remove linked tasks, expenses and albums. Task creation and assignments are atomic. If an organizer removal leaves no assignees, dashboard displays Needs Assignment.

## 4. Expenses

Simple vendor/expense tracking; no budget, instalments, or online payments.

### Expenses

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| GET `/expenses` | Member | 200 / - → Expense[] | View expenses and computed overdue. |
| GET `/expenses/{id}` | Member | 200 / - → Expense | Current wedding only. |
| GET `/expenses/summary` | Member | 200 / - → ExpenseSummary | Aggregate exact decimal values, not stored totals. |
| POST `/expenses` | Admin | 201 / ExpenseCreate → Expense | Positive amount; unpaid by default; vendor and event optional. |
| PATCH `/expenses/{id}` | Admin | 200 / ExpensePatch → Expense | Edit details; payment state unchanged. |
| PATCH `/expenses/{id}/payment` | Admin | 200 / Payment → Expense | Paid and paidAt updated together; repeated true preserves original timestamp. |
| DELETE `/expenses/{id}` | Admin | 204 / - → — | Remove selected expense. |

### Example: create an expense

```http
POST /api/v1/expenses
{
"title":"Wedding photography",
"vendorName":"Royal Studio",
"amount":"45000.00",
"dueDate":"2027-02-10",
"eventId":null
}
```

### Example: update payment

```http
PATCH /api/v1/expenses/{id}/payment
{"isPaid":true}
```

Use BigDecimal in Java and NUMERIC(12,2) in PostgreSQL, with a positive amount. The API represents money as a decimal string to avoid accidental floating-point rounding. Paid sets paidAt; unchecking clears it. Repeated true does not reset an existing payment timestamp. Aggregates are calculated from the database.

## 5. Guests and RSVP

One private invitation link per family; one current response per invited event.

### Guests and invitations

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| GET `/guests` | Member | 200 / - → Guest[] | Exclude removed families. |
| GET `/guests/{id}` | Member | 200 / - → Guest | Current wedding only. |
| POST `/guests` | Admin | 201 / GuestCreate → Guest | Positive family size; optional email, duplicates allowed. |
| PATCH `/guests/{id}` | Admin | 200 / GuestPatch → Guest | Reject size below any active confirmed RSVP. |
| DELETE `/guests/{id}` | Admin | 204 / - → — | Soft remove family, revoke link, cancel unsent jobs; keep event lock. |
| PUT `/guests/{id}/events` | Admin | 200 / EventSelection → Guest | Replace event selection; removing event drops current RSVP; lock new events if link shared. |
| POST `/guests/{id}/invitation/share` | Admin | 200 / - → InvitationLink | Create link if needed; mark first shared and lock included events before returning URL. |
| POST `/guests/{id}/invitation/send` | Admin | 202 / - → QueuedEmail | Email required; queue job, lock events conservatively before actual share/send. |
| POST `/guests/{id}/invitation/regenerate` | Admin | 200 / - → InvitationLink | Replace token and invalidate old link; no event unlock. Returning shareable URL counts as share. |
| DELETE `/guests/{id}/invitation` | Admin | 204 / - → — | Deactivate token and cancel unsent jobs. |
| GET `/email-jobs/{id}` | Admin | 200 / - → EmailStatus | Only guest-related jobs for current wedding; no secret payload. SENT means provider accepted. |

### RSVP

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| GET `/public/invitation` | Invitation token | 200 / - → PublicInvitation | Only selected events and current family RSVP; available read-only after deadline/archive. |
| PUT `/public/invitation/events/{eventId}/rsvp` | Invitation token | 200 / RsvpInput → Rsvp | Require active link, selected event, active wedding and open deadline; upsert current reply. |
| GET `/guests/{id}/rsvps` | Member | 200 / - → Rsvp[] | Return all selected events including WAITING. |
| PUT `/guests/{id}/events/{eventId}/rsvp` | Admin | 200 / RsvpInput → Rsvp | Manual correction allowed after deadline while wedding active; enforce family size. |
| GET `/events/{id}/attendance` | Member | 200 / - → Attendance | Compute confirmed seats and family response breakdown; no stored totals. |

ACCEPTED count = 1..familySize; DECLINED/MAYBE = 0 confirmed; no row = WAITING. Admin can correct after deadline while active. Removing event selection clears RSVP. Queued is not delivered.

## 6. Gallery

Members contribute photos; guests can view and download through an active gallery link.

### Gallery

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| GET `/albums` | Member | 200 / - → Album[] | Current wedding gallery, including archived. |
| POST `/albums` | Member | 201 / AlbumCreate → Album | Event optional; members may create general/event albums. |
| PATCH `/albums/{id}` | Admin or creator | 200 / AlbumPatch → Album | Creator must be active member; validate event wedding. |
| DELETE `/albums/{id}` | Admin or creator | 204 / - → — | Admin any album; organizer only own empty album. |
| GET `/albums/{id}/photos` | Member | 200 / - → Photo[] | Ready photos; uploader may inspect own pending uploads. |
| POST `/albums/{id}/photos/upload-url` | Member | 201 / UploadRequest → UploadUrl | Reserve PENDING record; unique staging key and signed upload URL. |
| POST `/photos/{id}/complete` | Uploader | 200 / - → Photo | Verify actual file size/format, mark READY only after validation; retry safe. |
| GET `/photos/{id}/download-url` | Member | 200 / - → DownloadUrl | Ready photo within wedding; short-lived private URL. |
| DELETE `/photos/{id}` | Admin or uploader | 204 / - → — | Delete metadata and queue object cleanup atomically. |
| GET `/gallery/link` | Admin | 200 / - → GalleryLink | Existing link; 404 if not created. |
| POST `/gallery/link/regenerate` | Admin | 200 / - → GalleryLink | Create first link or rotate existing token, enable link. |
| PATCH `/gallery/link` | Admin | 200 / LinkState → GalleryLink | Enable or disable; old signed URLs expire normally. |
| GET `/public/gallery` | Gallery token | 200 / - → PublicGallery | Active gallery token; no guest personal information. |
| GET `/public/gallery/albums/{id}/photos` | Gallery token | 200 / - → PublicPhoto[] | Only READY photos in linked wedding. |
| GET `/public/gallery/photos/{id}/download-url` | Gallery token | 200 / - → DownloadUrl | Validate active token and photo scope; short-lived URL. |

Upload request creates PENDING metadata and a short-lived signed staging URL. Complete verifies file type/size before READY. Only READY photos exposed publicly. JPEG, PNG, WebP; 5 MB maximum. Deleting photo metadata queues object cleanup; signed download URLs are short-lived. Disabled links stop newly authorized downloads, not copies already downloaded.

## 7. Notifications and jobs

In-app reminders for members; guest email jobs and reliable background processing.

### Notifications and dashboard

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| GET `/notifications` | Member | 200 / - → Notification[] | Own membership inbox only. |
| GET `/notifications/unread-count` | Member | 200 / - → UnreadCount | Count own unread notifications. |
| PATCH `/notifications/{id}/read` | Member | 204 / - → — | Recipient only; idempotently set readAt. |
| PATCH `/notifications/read-all` | Member | 204 / - → — | Mark current membership notifications read. |
| GET `/dashboard` | Member | 200 / - → Dashboard | Aggregate wedding, expenses, tasks and guest counts. |
| GET `/dashboard/upcoming` | Member | 200 / - → Upcoming | Upcoming events and incomplete tasks/unpaid expenses. |

### Internal jobs

| Method / path | Access | Success / request → response | Purpose and key rule |
| --- | --- | --- | --- |
| POST `/internal/jobs/reminders` | Service | 200 / - → JobResult | Generate due reminders using IST calendar date and dedupe key. |
| POST `/internal/jobs/email-processing` | Service | 200 / - → JobResult | Bounded queue worker; lease, quota reserve and skip stale jobs. |
| POST `/internal/jobs/file-cleanup` | Service | 200 / - → JobResult | Bounded cleanup worker; retry safe; protect in-flight uploads. |

Scheduled processing Reminders run at 9 AM IST on the previous calendar day, with hourly recovery as designed. In-app task/payment reminders; email RSVP reminders to unanswered/Maybe families and event reminders to confirmed families. Recheck eligibility at send time. Brevo quota is configurable. Deduplicate jobs; lease workers, reserve quota, handle uncertain sends without blind retries. Scheduler uses dedicated service bearer credential, never a user JWT. The deployment adapter must match the scheduler-supported HTTP method, authentication and runtime; actual Vercel scheduling remains untested.

## 8. Implementation contract

Representative JSON requests, response rules and remaining validation.

### RSVP request (guest or manual admin)

```http
PUT /api/v1/public/invitation/events/{eventId}/rsvp
X-Invitation-Token: <family-token>
{"response":"ACCEPTED","attendingCount":3}
```

Use the same RSVP DTO for an admin correction. Guest input lacks an account ID; link determines family, URL determines event, backend checks event membership. Idempotent PUT replaces latest reply.

### Standard error

```http
HTTP 409 Conflict
{"code":"EVENT_TIME_CONFLICT",
"message":"The event overlaps another wedding event.",
"fieldErrors":[],"requestId":"req-example"}
```

| Code | When used |
| --- | --- |
| 400 | Malformed inputs, missing required fields, invalid attendance count. |
| 401 / 403 | Missing/expired session, invalid credential / valid credential but insufficient permission. |
| 404 / 409 | Out-of-scope or missing resource / event overlap, event locked, archive or deadline conflict. |
| 429 / 503 | Rate limit / temporary service outage. |
| 500 | Unexpected failure; never expose stack traces or SQL. |

Decisions and checks before coding Refinements: verification required before login; 24-hour verification and 30-minute reset; payment values serialized as strings; album creator can edit their own album; email-status and member photo-download routes added. The wedding cover URL is read-only in this contract; cover upload workflow needs integration design if used. Email addresses and links are protected; public token headers and signed links must be redacted from logs. Reject unsupported fields in PATCH. Next: Review UI/UX flows using this contract. During development apply schema on a disposable Neon branch, verify all constraints, implement endpoint tests (including cross-wedding authorization, revoked memberships, concurrent scheduling and RSVP counts), verify Brevo/storage and then deploy.

## 9. Contract gaps / implementation notes

The earlier PRD included wedding cover upload, profile name/photo editing, an optional event coordinator, category and manual RSVP reminders. The current API/schema does not fully specify these. Do not invent routes or fields; resolve them before implementation. Bulk send can submit individual family email jobs; a dedicated bulk endpoint is not defined.

- All routes above have prefix `/api/v1`. Verify actual endpoint DTOs in the companion OpenAPI YAML.
- Explicitly map UI “To do” to API/database `PENDING`; overdue is calculated, not a status.
- Public pages may share URL links, but API receives private token through the documented token header.
- Dashboard event selector is data-driven; Haldi and Mehendi are separate sample events. Calculate each event’s invited-family total, not the wedding-wide total.
- This conversion verified 84 operations and all 65 distinct paths against the source documents; no live API test or validation of provider services was performed.
