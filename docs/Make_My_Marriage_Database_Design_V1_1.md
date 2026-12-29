# Make My Marriage — Database Design V1.1

**Implementation reference — 24 December 2026**

Source: Make_My_Marriage_Database_Design_V1_1.pdf. Markdown conversion; all 22 table definitions and column names retained. Exact SQL types, constraints, indices, triggers and views remain in `V1__make_my_marriage.sql`.

Baseline: React + Spring Boot + Neon PostgreSQL, with private object storage, Brevo email and scheduled background work. This revision consolidates the requirements discussion. It supersedes the earlier schema draft; no live database has been modified.

| Scope | Final choice |
| --- | --- |
| Structure | 22 tables, 2 reporting views, UUID keys, schema mmm |
| Identity | One current wedding per account. Owner and optional co-admin. Multiple organizers. Preserve removed memberships. |
| Planning | No overlapping events; both times required. Locked after share. Shared task status; simple paid checkbox. |
| Guest access | One link per family, current per-event RSVP, common family size cap, no guest account. |
| Gallery | Event or general albums, member uploads, link-based guest download. |
| Operations | In-app reminders; guest emails and quota queue; cleanup jobs can outlive deleted photos. |

Implementation files V1__make_my_marriage.sql is the transactional Flyway baseline for a fresh database. verify_make_my_marriage.sql is a rollback-only fixture script. Run both on a disposable Neon development branch first; the migration must not be applied over an older draft.

Validation status Static review completed: 22 unique table names, referenced table names and 2 reporting views checked. The current workspace has no PostgreSQL runtime or live Neon connection. SQL execution, concurrent requests, Flyway and integrations remain untested.

## 1. Identity and wedding

Identity is separate from permissions. The membership row is preserved after removal.

| Table / responsibility | Columns |
| --- | --- |
| `accounts` — Login identity | `id`, `full_name`, `email`, `password_hash`, `verified_at`, `created_at`, `updated_at` |
| `login_sessions` — JWT session / revocation | `id`, `account_id`, `created_at`, `expires_at`, `revoked_at` |
| `account_tokens` — One-time token hashes | `id`, `account_id`, `token_hash`, `token_type`, `created_at`, `expires_at`, `used_at`, `revoked_at` |
| `weddings` — Wedding settings | `id`, `bride_name`, `groom_name`, `wedding_date`, `rsvp_deadline`, `city`, `title`, `welcome_message`, `cover_key`, `status`, `created_by`, `created_at`, `updated_at` |
| `memberships` — Roles and history | `id`, `wedding_id`, `account_id`, `role`, `status`, `joined_at`, `removed_at`, `removed_by`, `owner_of` |
| `member_invitations` — Invite by email | `id`, `wedding_id`, `invited_by`, `email`, `invited_role`, `token_hash`, `status`, `expires_at`, `last_sent_at`, `accepted_at`, `created_at`, `updated_at` |

Key rules Unique normalized account email. One active membership per account, at most one active co-admin, and a deferred owner reference requiring one active owner at commit. No ownership transfer or organizer promotion. Accept a member invitation only after matching the verified account email.

Authorizations use the current membership, not a role embedded permanently in a JWT. Archive retains membership; removed organizers may join another wedding. Resending pending invitations rotates the token and updates expiry.

## 2. Events, tasks and expenses

All planning records belong to one wedding. An event link is optional for tasks and expenses.

| Table / responsibility | Columns |
| --- | --- |
| `events` — Schedule and permanent share lock | `id`, `wedding_id`, `name`, `description`, `venue`, `maps_url`, `start_at`, `end_at`, `invitation_locked_at`, `created_by`, `created_at`, `updated_at` |
| `tasks` — Shared status and deadline | `id`, `wedding_id`, `event_id`, `title`, `description`, `status`, `deadline`, `created_by`, `completed_by`, `completed_at`, `created_at`, `updated_at` |
| `task_assignments` — Assignment history | `id`, `wedding_id`, `task_id`, `membership_id`, `assigned_by`, `assigned_at`, `removed_at`, `removed_by` |
| `task_comments` — Authored task discussions | `id`, `wedding_id`, `task_id`, `membership_id`, `comment_text`, `created_at` |
| `expenses` — Basic payable amounts | `id`, `wedding_id`, `event_id`, `title`, `description`, `vendor_name`, `vendor_phone`, `vendor_email`, `amount`, `due_date`, `is_paid`, `paid_at`, `created_by`, `created_at`, `updated_at` |

Transaction rules Create or reschedule under the wedding row lock, then check overlap. Back-to-back events allowed; duplicate names allowed. Admin-only creation/editing; assigned members may change task status. Create a task and at least one assignment together. Remove incomplete assignments when member leaves, keeping history. Reopen clears current completion fields.

Paid checkbox and timestamp update together. Monetary amounts use NUMERIC(12,2) and Java BigDecimal. No budget or installment table. Totals and overdue state are calculated, not stored.

## 3. Guests, invitations and RSVP

One family identity, one reusable link and one current response per selected event.

| Table / responsibility | Columns |
| --- | --- |
| `guest_families` — Family and optional contact | `id`, `wedding_id`, `family_name`, `contact_name`, `email`, `phone`, `family_size`, `notes`, `created_by`, `created_at`, `updated_at`, `removed_at` |
| `family_events` — Invited event mapping | `id`, `wedding_id`, `family_id`, `event_id`, `added_by`, `added_at` |
| `invitation_links` — Reusable private link | `id`, `family_id`, `token_hash`, `token_ciphertext`, `is_active`, `first_shared_at`, `last_sent_at`, `created_at`, `updated_at` |
| `rsvps` — Latest attendance reply | `id`, `wedding_id`, `family_event_id`, `family_id`, `family_size`, `response`, `attending_count`, `response_source`, `recorded_by`, `created_at`, `updated_at` |

Key safeguards One association per family/event pair. No reply means awaiting response. Accepted requires a positive count no greater than the invited size; Declined and Maybe count zero confirmed. A controlled copy of family_size in rsvps is constrained by a cascading composite foreign key so reducing a family size below its confirmed count fails.

Only admins change families/event selections. Guests can edit before the wedding RSVP deadline; admins may correct late replies while active. Email optional, duplicate contact email allowed. Remove a family by marking removed_at, disabling its link and cancelling unsent jobs.

Implementation choice: remove an event association and its current RSVP together; re-inviting starts with no response. This matches latest-response-only scope; the permanent event share lock is retained.

## 4. Photo gallery and operations

Private media, reliable job records and in-app notifications.

| Table / responsibility | Columns |
| --- | --- |
| `albums` — General or event album | `id`, `wedding_id`, `event_id`, `name`, `description`, `created_by`, `created_at`, `updated_at` |
| `photos` — Metadata and storage keys | `id`, `wedding_id`, `album_id`, `uploaded_by`, `staging_key`, `object_key`, `preview_key`, `original_filename`, `content_type`, `file_size_bytes`, `status`, `created_at`, `uploaded_at` |
| `gallery_links` — One wedding gallery link | `id`, `wedding_id`, `token_hash`, `token_ciphertext`, `is_active`, `created_by`, `created_at`, `updated_at` |
| `notifications` — Member inbox | `id`, `wedding_id`, `recipient_id`, `type`, `title`, `message`, `entity_type`, `entity_id`, `deduplication_key`, `read_at`, `created_at` |
| `email_jobs` — Durable email queue | `id`, `wedding_id`, `recipient_email`, `email_type`, `payload`, `payload_ciphertext`, `status`, `priority`, `attempt_count`, `next_attempt_at`, `lease_until`, `lease_token`, `deduplication_key`, `provider_message_id`, `last_error`, `expires_at`, `created_at`, `sent_at` |
| `send_reservations` — Provider quota attempts | `id`, `email_job_id`, `attempt_number`, `quota_date`, `status`, `reserved_at`, `resolved_at` |
| `file_cleanup` — Durable object removal | `id`, `object_key`, `status`, `reason`, `attempt_count`, `next_attempt_at`, `lease_until`, `lease_token`, `last_error`, `created_at`, `completed_at` |

Guests view/download with the active gallery link, even after archive. Admins may delete any album; organizers may delete their own empty albums. Organizers delete only their own photos. Every photo deletion queues cleanup in the same database transaction. No raw file or reusable plaintext token in PostgreSQL.

## 5. Main ER relationships

Parent to dependent. Dashed: optional association. Dotted: background job, not a foreign key.

Actor/audit references omitted for readability. Composite foreign keys enforce wedding isolation in the migration.

```mermaid
erDiagram
    accounts ||--o{ login_sessions : has
    accounts ||--o{ account_tokens : receives
    accounts ||--o{ memberships : joins
    weddings ||--o{ memberships : has
    weddings ||--o{ member_invitations : sends
    weddings ||--o{ events : schedules
    weddings ||--o{ tasks : plans
    events o|--o{ tasks : relates_to
    tasks ||--o{ task_assignments : assigned
    memberships ||--o{ task_assignments : receives
    tasks ||--o{ task_comments : has
    memberships ||--o{ task_comments : authors
    weddings ||--o{ expenses : tracks
    events o|--o{ expenses : relates_to
    weddings ||--o{ guest_families : invites
    guest_families ||--o{ family_events : selects
    events ||--o{ family_events : includes
    guest_families ||--o| invitation_links : accesses
    family_events ||--o| rsvps : receives
    weddings ||--o{ albums : contains
    events o|--o{ albums : relates_to
    albums ||--o{ photos : contains
    memberships ||--o{ photos : uploads
    weddings ||--o| gallery_links : shares
    memberships ||--o{ notifications : receives
    email_jobs ||--o{ send_reservations : reserves
```

`file_cleanup` holds durable object cleanup work independently of deleted data. See `V1__make_my_marriage.sql` for exact composite foreign keys, trigger and index definitions.

## 6. Implementation checklist

A compact contract for the Spring Boot services and final database verification.

| Area | Enforcement |
| --- | --- |
| Integrity | PK, unique, CHECK, foreign keys and share/cleanup triggers. Explicit updates to updated_at in services. |
| Event deletion | Locked once an actual share/send is initiated, including uncertain delivery. This conservative choice may retain an event even if a send ultimately fails. Move/remove linked tasks, costs or albums before deleting unshared events. |
| Concurrent writes | READ COMMITTED and wedding row lock first for event changes, release/sharing, family RSVP/size edits and task membership updates. Validate permissions and state after acquiring locks. |
| Reminders | 9 AM IST previous calendar day; hourly recovery. RSVP pending/Maybe families; event reminders only Accepted. Recheck eligibility before sending. No reminder email without email address; dedupe by occurrence. |
| Email queue | Claim jobs with row locks/lease token; reserve quota with transaction advisory lock before send; count RESERVED/CONSUMED/UNKNOWN. Unknown results are not blindly retried. Provider acceptance is not delivery. |
| Storage | Short-lived signed URLs, enforce 5 MB JPEG/PNG/WebP. Unique never-reused object keys. Verify content; clean staging after success. Delay abandoned/in-flight key cleanup until upload credentials expire. |
| Archive/delete | Archive freezes planning and RSVPs, keeps gallery editable. Whole-wedding deletion is an explicit separate operation; preserve accounts, quota history and queued cleanup. Confirm cascade behavior in test. |

Next action Apply the baseline in a disposable Neon branch, run the fixture script inside its rollback transaction, then test roles, scheduling races, multiple workers, upload/delete races and Brevo delivery in Spring Boot. Do not deploy or run against production before these checks pass.

## Reporting views

- `event_attendance`: per-event invited families, counts and confirmed seats.
- `expense_totals`: wedding totals for payable, paid and unpaid amounts.


## Status values and notes

- Membership: `OWNER`, `CO_ADMIN`, `ORGANIZER`; `ACTIVE`, `REMOVED`. Wedding: `ACTIVE`, `ARCHIVED`.
- Member invitation: `PENDING`, `ACCEPTED`, `EXPIRED`, `CANCELLED`.
- Task: `PENDING`, `IN_PROGRESS`, `COMPLETED`; UI “To do” maps to PENDING. Overdue/Needs Assignment computed.
- RSVP: ACCEPTED, MAYBE, DECLINED; awaiting is absence of a response row.
- Events use timestamptz start_at/end_at, both required. Wedding date is date; RSVP deadline is timestamptz.
- Do not add event coordinator, expense category, vendor table or profile image columns merely to satisfy older design references; these are explicit contract gaps for review.
