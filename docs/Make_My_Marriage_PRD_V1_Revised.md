# Make My Marriage — Product Requirements Document (PRD)

**Version:** V1.0 — revised implementation baseline  
**Date:** 25 December 2026  
**Source:** Make_My_Marriage_PRD_V1_Revised.pdf (revision 2), subsequent database and API decisions and approved UI direction.  
**Status:** Requirements/design only; implementation and tests pending.  

This Markdown document retains the original functional requirement IDs and reconciles the earlier PRD with Database Design V1.1, Architecture V1.2, API Design V1 and later confirmed choices. The companion documents are the technical implementation references. Open contract gaps are stated explicitly; do not silently invent endpoints or fields.

## 1. Product overview, problem and vision

Make My Marriage is a collaborative Indian wedding planning web application. Multiple ceremonies, guests, vendor payments and responsibilities are often managed across group chats, spreadsheets and calls. This leads to missed deadlines, inaccurate attendance, repeated communication and fragmented records.

**Vision:** one organized workspace through which a couple and their family can plan events, delegate tasks, track expenses, invite guest families and share photographs.

**Approved brand tagline:** Big celebrations. Little stress. (Earlier PRD tagline: Plan together. Celebrate together.)

**Primary objective:** build a polished, working full-stack portfolio project for resume and placements. Individual beginner developer, AI-assisted using Codex; understand, review and test generated code rather than relying on it blindly.

Secondary objectives: centralized planning, accurate event-wise headcounts, clear responsibility, timely reminders, secure role-based collaboration and a simple guest experience. English only; INR currency and Indian time conventions.

## 2. Users and authorization

- **Wedding owner:** creator of the workspace; full administrative permissions and exclusive ownership actions.
- **Co-admin:** optionally invited partner with administrative management access, except owner-only operations.
- **Organizer:** invited family member who can view planning records, update assigned tasks, add comments and contribute photos. Cannot create tasks or mutate guest families or expenses.
- **Guest:** invited family accessing private invitation and/or shared gallery via link; no account or role in the wedding workspace.

One current wedding per account, including an archived wedding. Exactly one owner and at most one co-admin; owner can manage alone. Removed organizers retain their accounts and can join a different wedding. No self-removal, ownership transfer or organizer-to-co-admin promotion in V1.

### Permission matrix

| Action | Owner | Co-admin | Organizer | Guest |
| --- | --- | --- | --- | --- |
| Create own wedding (verified account without membership) | Yes | Not while a member | Not while a member | No |
| View dashboard and events | Yes | Yes | Yes | Only invited event details |
| Edit wedding/events | Yes | Yes | No | No |
| Delete unshared event with dependencies resolved | Yes | Yes | No | No |
| Delete event after share/send/manual RSVP | No | No | No | No |
| Invite/remove co-admin | Yes | No | No | No |
| Invite/remove organizers | Yes | Yes | No | No |
| View tasks and comment | Yes | Yes | Yes | No |
| Create/edit/delete/assign tasks | Yes | Yes | No | No |
| Change shared task status | Yes | Yes | Assigned tasks only | No |
| View expenses | Yes | Yes | Yes | No |
| Add/edit/delete expenses or mark paid/unpaid | Yes | Yes | No | No |
| View/search guest families | Yes | Yes | Read only | Own invitation only |
| Add/edit/remove guest families or select invited events | Yes | Yes | No | No |
| Send, share, revoke or regenerate invitations | Yes | Yes | No | No |
| Record RSVP | Manual | Manual | No | Own invited events |
| Create albums and upload photos | Yes | Yes | Yes | No |
| Edit albums | Any | Any | Own | No |
| Delete albums | Any | Any | Own empty | No |
| Delete photos | Any | Any | Own uploads | No |
| View/download shared gallery | Yes | Yes | Yes | Active link |
| Manage public gallery link | Yes | Yes | No | No |
| Archive/reopen wedding | Yes | Yes | No | No |
| Permanently delete wedding | Yes | No | No | No |

Backend applies authorization on every request, including current account membership and wedding state. Hiding controls is not sufficient.

## 3. V1 functional requirements

### Authentication and authorization

| Requirement ID | Requirement |
| --- | --- |
| AUTH-01 | Users register using full name, email and password. |
| AUTH-02 | Compulsory verification through a single-use email link before login (not OTP). |
| AUTH-03 | Verified users log in using email and password; JWT access token with revocable session, no refresh token in V1. |
| AUTH-04 | Users shall be able to securely log out. |
| AUTH-05 | Users shall be able to reset forgotten passwords through email. |
| AUTH-06 | The system shall restrict protected pages to authenticated users. |
| AUTH-07 | The system shall enforce role-based permissions. |
| AUTH-08 | A registered user shall belong to a maximum of one wedding workspace in V1, including an archived wedding. |
| AUTH-09 | Guests shall access invitations and galleries without registration. |

**Business rules:** Normalize unique emails; hash passwords with BCrypt; link expiry and rate limiting. Generic registration/recovery responses. Logout revokes session; password changes/reset revoke all sessions. Verification does not auto-login. Guests have no accounts.

### Wedding setup

| Requirement ID | Requirement |
| --- | --- |
| WED-01 | A registered and verified user who does not belong to an existing wedding shall be able to create a wedding. |
| WED-02 | The wedding creator shall automatically become the wedding owner. |
| WED-03 | The owner provides separate bride and groom names, wedding date and one RSVP deadline. |
| WED-04 | The wedding date shall be mandatory during setup. |
| WED-05 | The owner shall be able to provide the wedding city, title and welcome message. |
| WED-06 | Original requirement: wedding cover photograph. The current API exposes cover URL read-only; upload workflow is an open integration decision, not an implemented V1 requirement. |
| WED-07 | The owner shall be able to invite their partner as co-admin through email. |
| WED-08 | Admins shall be able to update wedding details. |
| WED-09 | The system shall support a maximum of two admins per wedding. |

**Business rules:** Required bride name, groom name, wedding date and common RSVP deadline. Optional city, title and welcome message. Owner and membership created atomically. No budget field. Invite optional partner by verified matching email; never transfer ownership.

### Wedding dashboard

| Requirement ID | Requirement |
| --- | --- |
| DASH-01 | Display the couple names and wedding details; approved design uses a compact burgundy banner with optional cover support pending integration. |
| DASH-02 | Display the wedding countdown. |
| DASH-03 | Display upcoming wedding events. |
| DASH-04 | Display pending, in-progress, completed and overdue task counts. |
| DASH-05 | Display total invited families and invited individuals. |
| DASH-06 | Display RSVP response statistics. |
| DASH-07 | Display event-wise confirmed guest counts. |
| DASH-08 | Display total payable, paid and pending expense amounts. |
| DASH-09 | Display upcoming payment deadlines. |
| DASH-10 | Display recent notifications. |
| DASH-11 | Provide navigation to all authorized modules. |

**Business rules:** Use actual database values, not static sample data. Show a compact personalized countdown banner, four summary cards (task progress, events, guest families, paid/unpaid expenses), quick actions, chronological upcoming events, tasks needing attention, event-specific RSVP breakdown and upcoming payments. Distinguish family response counts from confirmed individual headcount. Provide independent empty states, notification bell, responsive desktop sidebar and mobile drawer.

### Wedding events

| Requirement ID | Requirement |
| --- | --- |
| EVT-01 | Admins shall be able to create wedding events. |
| EVT-02 | The system shall provide predefined event options. |
| EVT-03 | Admins shall be able to create custom events. |
| EVT-04 | Admins shall be able to edit event details. |
| EVT-05 | Admins shall be able to delete wedding events only before an invitation containing the event has been sent or shared with any guest family. |
| EVT-06 | Organizers shall be able to view wedding events. |
| EVT-07 | Original optional coordinator feature is not represented in the finalized DB/API. Use event-linked tasks for delegation until the additional field is approved. |
| EVT-08 | The system shall display events in a wedding calendar. |
| EVT-09 | Invited families shall receive email notifications when important details of their invited events change. |

**Business rules:** Fields: name, optional description, venue (including address as needed), optional maps URL, required start and end timestamps. End strictly after start; no overlap; back-to-back allowed; duplicate names allowed. Functions may occur before or after the main wedding date. Offer common event choices (Engagement, Haldi, Mehendi, Sangeet, Wedding Ceremony, Reception) and custom names; Haldi and Mehendi are independent. Admin-only write. Permanently lock deletion at first actual share/send initiation or manual RSVP, not preview. Removing guests, clearing selections or rotating links never unlocks. Before lock, confirmation and move/remove linked tasks, expenses and albums are required. Reschedule with conflict check and notify affected families of important changes. No dress code or cancellation workflow.

### Organizer and co-admin management

| Requirement ID | Requirement |
| --- | --- |
| ORG-01 | Admins shall be able to invite organizers through email. |
| ORG-02 | The system shall generate a secure organizer invitation link. |
| ORG-03 | Invited organizers shall be able to register or log in and accept the invitation. |
| ORG-04 | Admins shall be able to view all organizers. |
| ORG-05 | Admins shall be able to view organizer invitation status. |
| ORG-06 | Admins shall be able to view tasks assigned to each organizer. |
| ORG-07 | Admins shall be able to remove organizers. |
| ORG-08 | Admins shall be able to resend or revoke pending invitations. |

**Business rules:** One pending invitation per wedding and normalized email; resend existing invitation with rotated token, no duplicate pending invite. Verified matching email required when accepting. Only owner manages co-admin invitations/removal. Remove organizer access immediately, preserve completed task history and comments, remove active assignments on incomplete tasks and retain assignment history. Users can join another wedding once removed.

### Task management

| Requirement ID | Requirement |
| --- | --- |
| TASK-01 | Admins shall be able to create tasks. |
| TASK-02 | Admins shall be able to edit and delete tasks. |
| TASK-03 | Admins shall be able to assign tasks to one or multiple organizers. |
| TASK-04 | Admins shall be able to assign tasks to themselves or the other admin. |
| TASK-05 | Tasks shall support optional association with wedding events. |
| TASK-06 | Tasks shall support deadlines. |
| TASK-07 | Users shall be able to view all wedding tasks. |
| TASK-08 | Users shall have a My Tasks view. |
| TASK-09 | Assigned organizers shall be able to update task status. |
| TASK-10 | Users shall be able to add task comments. |
| TASK-11 | The system shall automatically identify overdue tasks. |
| TASK-12 | The system shall support task search and filtering. |
| TASK-13 | Admins and assigned active members can move a completed task back to pending or in progress through the shared status endpoint. |

**Business rules:** Title, optional description and event, deadline, one or more active assignees, shared status and completion metadata. At creation at least one assignee mandatory; admins may assign themselves. Status values: PENDING, IN_PROGRESS, COMPLETED. Overdue is computed (incomplete and deadline passed), never a status. Reassign or reopen clears current completion fields as appropriate; if removal leaves incomplete work with zero active assignees, flag Needs Assignment. All members can view/search/filter tasks and comment; status edits limited to admins or assignees. No priorities, subtasks, dependencies or predefined checklists.

### Expense tracker

| Requirement ID | Requirement |
| --- | --- |
| EXP-01 | Only admins can create expense records, including optional vendor details. |
| EXP-02 | Only admins can edit or delete expense records. |
| EXP-03 | Store optional vendor name, phone and email directly in each expense record. |
| EXP-04 | No separate vendor table or service-category field in current schema; use expense title/description for context. |
| EXP-05 | Expenses may optionally be associated with an event; general wedding expenses are supported. |
| EXP-06 | Record a positive exact INR amount payable for each expense. |
| EXP-07 | The system shall support payment due dates. |
| EXP-08 | Only admins mark paid/unpaid with a checkbox; set paidAt when paid and clear it on reversal. |
| EXP-09 | Organizers have read-only access to all expenses and embedded vendor details. |
| EXP-10 | The system shall calculate total payable, paid and pending amounts. |
| EXP-11 | The system shall support miscellaneous expenses without an associated vendor. |
| EXP-12 | Users shall be able to search and filter expense records. |

**Business rules:** An expense record has title, optional description, optional vendor name/phone/email, optional event, positive exact decimal INR amount, due date when applicable, paid boolean and paid timestamp. Newly created records are unpaid. Setting true records paid time; repeated true preserves time; setting false clears time. Totals and overdue are calculated. No separate vendor table, budget, partial payments, installments, payment ledger or financial transfers.

### Guest families

| Requirement ID | Requirement |
| --- | --- |
| GST-01 | Only admins shall be able to add guest families. |
| GST-02 | Only admins shall be able to edit guest family information. |
| GST-03 | Admins shall be able to remove guest families. |
| GST-04 | The system shall record the number of invited family members. |
| GST-05 | Only admins shall be able to select or modify the events each family is invited to. |
| GST-06 | The system shall display event-wise invited guest counts. |
| GST-07 | The system shall display total invited families and individuals. |
| GST-08 | Admins and organizers shall be able to search and filter guest families. |
| GST-09 | The system shall support families without an email address. |
| GST-10 | Organizers shall have read-only access to guest family information. |

**Business rules:** Store family name, primary contact, optional email/phone, positive family size, optional notes and selected events. Duplicate contact email allowed. No individual family member records. Family size is the maximum for every selected event; reject reduction below an active confirmed count. Remove family by soft removal and link revocation; retain event lock.

### Digital invitations

| Requirement ID | Requirement |
| --- | --- |
| INV-01 | The system shall provide one predefined digital invitation template. |
| INV-02 | The system shall generate a unique invitation link for each family. |
| INV-03 | Invitations shall display the couple's names and wedding information. |
| INV-04 | Invitations shall display only the events that the family is invited to. |
| INV-05 | Admins shall be able to send invitations individually through email. |
| INV-06 | Admins can send invitations in bulk; use bounded individual send requests/jobs unless a dedicated bulk endpoint is later specified. |
| INV-07 | Admins shall be able to copy invitation links for manual sharing. |
| INV-08 | The system shall track invitation sending status. |
| INV-09 | Admins shall be able to resend invitations. |
| INV-10 | Admins shall be able to revoke or regenerate invitation links. |
| INV-11 | Invitation pages shall be accessible without login. |
| INV-12 | Invitation pages shall contain event-wise RSVP forms. |

**Business rules:** One basic template; one private reusable link per family, only invited events, no login. Manual sharing works without email. Email jobs track queue, provider acceptance and failures (not guaranteed delivery). Rotate/revoke securely. Add events to an existing invitation and notify family; lock additions for previously shared links. Removing an event deletes its current association/reply, retaining permanent event lock.

### RSVP management

| Requirement ID | Requirement |
| --- | --- |
| RSVP-01 | Guests shall be able to respond through their unique invitation link. |
| RSVP-02 | Guests shall be able to respond separately for each invited event. |
| RSVP-03 | Guests shall be able to accept, decline or mark attendance as tentative. |
| RSVP-04 | Guests accepting an invitation shall specify the number of attendees. |
| RSVP-05 | Guests shall be able to modify responses before the RSVP deadline. |
| RSVP-06 | Admins shall be able to configure one wedding-level RSVP deadline applicable to all invited events. |
| RSVP-07 | Admins shall be able to manually record guest responses. |
| RSVP-08 | The system shall calculate event-wise confirmed attendance. |
| RSVP-09 | Admins shall be able to view and filter RSVP responses. |
| RSVP-10 | Send automatic RSVP reminders one day before the common deadline to eligible families. Original manual-reminder action requires a separate API decision. |

**Business rules:** Each family-event pair has at most one latest reply and updated timestamp. ACCEPTED requires integer 1..familySize; MAYBE/DECLINED confirm zero; no row means WAITING. Guests edit only while link active, wedding active, event eligible and global RSVP deadline open. Admin manual corrections allowed after deadline while active. Counts are per event, never double-counted across functions. No full response history.

### Notifications and reminders

| Requirement ID | Requirement |
| --- | --- |
| NOTIF-01 | Notify users when a task is assigned to them. |
| NOTIF-02 | Notify assigned users about approaching task deadlines. |
| NOTIF-03 | Notify admins when tasks are completed. |
| NOTIF-04 | Notify admins about upcoming unpaid payment deadlines. |
| NOTIF-05 | Notify users about upcoming wedding events. |
| NOTIF-06 | Notify admins when guests submit RSVP responses. |
| NOTIF-07 | Users shall be able to view their notifications. |
| NOTIF-08 | Users can mark individual notifications read or mark all read. |
| NOTIF-09 | Send automatic guest reminders: RSVP reminder one day before deadline for families with unanswered/Maybe events; event reminder one day before event for families that accepted. |

**Business rules:** Task assignment/completion, guest RSVP and other relevant updates generate in-app notifications. Tasks and payment reminders are in-app one day before deadline; guest RSVP reminders are emailed one day before common deadline only for families with unanswered/Maybe events; event reminder emails one day before event only for accepted families. No email if address absent. Proposed execution 9 AM IST previous calendar day and hourly recovery: deduplicate/recheck eligibility. No routine task or expense reminder email.

### Photo gallery

| Requirement ID | Requirement |
| --- | --- |
| GAL-01 | Admins and organizers can create albums. Admins manage any album; organizers can edit their own and delete only their own empty albums. |
| GAL-02 | Albums shall support association with wedding events. |
| GAL-03 | Admins and organizers shall be able to upload photographs. |
| GAL-04 | The system shall support multiple photograph uploads. |
| GAL-05 | Admins shall be able to delete any wedding photograph. |
| GAL-06 | Organizers shall be able to delete their own uploaded photographs. |
| GAL-07 | The system shall generate a shareable gallery link. |
| GAL-08 | Anyone with an active gallery link shall be able to view photographs without login, including after the wedding is archived. |
| GAL-09 | Gallery viewers shall be able to download photographs. |
| GAL-10 | Admins shall be able to disable or regenerate gallery links. |
| GAL-11 | The system shall validate photograph file types and sizes. |

**Business rules:** General or event-linked albums. Admins and organizers upload to any album, photos only (JPEG/PNG/WebP, proposed 5 MB limit as API baseline). Guests cannot upload. Ready photos view/download with active gallery link even after archive. Admin can delete any album/photo; organizer deletes own photos or own empty albums. Link may be disabled or regenerated by admin. Forwarded links and downloaded copies cannot be recalled. Private storage and short-lived download URLs.

### Profile and settings

| Requirement ID | Requirement |
| --- | --- |
| SET-01 | Users shall be able to view their profile. |
| SET-02 | Original name/profile image editing requirement: account profile update and photo-upload API/schema coverage must be finalized before implementation. |
| SET-03 | Users shall be able to change their password. |
| SET-04 | Admins shall be able to manage wedding settings. |
| SET-05 | Admins shall be able to archive a completed wedding. |
| SET-06 | Archived planning is read-only and guest RSVP submissions close. Active public gallery links remain usable; authorized gallery management continues. |
| SET-07 | Only the wedding owner shall be able to permanently delete the wedding. |
| SET-08 | Destructive actions shall require explicit confirmation. |

**Business rules:** Wedding settings, password change, archive/reopen and owner-only confirmed permanent deletion with data/media cleanup. Archive occupies membership slot, closes planning writes and RSVP, stops reminders; gallery remains available and authorized members can manage photos. Accounts survive permanent wedding deletion; removed membership or permanent deletion frees current membership slot. No owner transfer.


## 4. Primary user journeys and pages

- **Owner:** landing → Create your wedding → registration → verification email link → login → wedding setup → empty dashboard → events → invite co-admin and organizers → assign tasks → expenses → guest families → invitation sharing/email → RSVPs → gallery → archive.
- **Co-admin / organizer:** email link → register or login (verified matching email) → accept invitation → existing wedding dashboard. Organizer sees only permitted actions. Existing member after login goes to dashboard; user with no membership chooses setup or valid invite.
- **Guest:** personalized link → view invited functions → choose Accept/Maybe/Decline for each → select attending count if accepted → save latest response → edit before deadline → gallery link when shared, no account.

Public: landing, registration, login, verification, forgotten/reset password, invite acceptance, personalized guest invitation, gallery and invalid/expired link screens.

Protected: setup, overview, events/calendar, organizers, all tasks/My Tasks, expenses, guests, invitations/RSVP, notifications, gallery, profile and settings.

### Approved UI direction

Modern Indian elegance; burgundy #792846, blush #E8B4BC, ivory #FFFBF6, charcoal #292421, muted taupe #655C56, sage #557A68. Playfair Display headings + Inter interface; Material Symbols Outlined. Light theme, no stock-heavy designs. Separate login/register routes, responsive login split screen and compact mobile branding, no auth modals. Desktop application shell: light sticky sidebar, shared header, notifications and profile; mobile drawer. Dashboard includes populated and per-widget empty states. Landing, login and dashboard design direction approved; rest of UI pending.

## 5. Non-functional requirements

| Area | Target / acceptance |
| --- | --- |
| Security | HTTPS, BCrypt, short-lived JWT in Secure HttpOnly SameSite=Lax cookie, DB session revocation, CSRF header for mutations, server-side validation and authorization, cross-wedding isolation, rate limiting, secure random tokens, no secrets/logging credentials |
| Performance | Target common pages under 3s and normal APIs under 1s (not measured); separate cold starts/external services; paginated lists default 20, max 100; async emails, optimized images |
| Usability | Desktop/tablet/mobile responsiveness, consistent navigation, clear labels/feedback, confirmation for destructive operations, loading/error/empty states |
| Reliability | Atomic writes, no duplicate RSVP/membership; retry known transient email failures, prevent duplicate jobs and recover missed reminders |
| Privacy | Minimum public link data, private gallery objects, revocable tokens, no unrelated contact information, data/media cleanup on delete |
| Accessibility | Keyboard/focus support, accessible labels and status text, readable contrast, comfortable touch targets |
| Maintainability | Modular monolith, controllers/services/repositories, shared React components, Git/GitHub, documented API and tested business logic |

## 6. Edge cases and acceptance checks

| Scenario | Expected result |
| --- | --- |
| Duplicate account email | Generic registration acknowledgment; avoid disclosing membership; existing account can log in |
| Expired verification or member invite | Request fresh link; rotate token; no duplicate membership |
| Existing or archived wedding | Reject creating/joining another while membership active |
| Organizer removed while logged in | Next protected request rejected; completed assignments/comments preserved; incomplete assignments removed |
| Duplicate event name / overlap | Names may duplicate; reject overlapping time intervals |
| Delete locked event / concurrent share | Hide action; backend rejects; lock persists after guest removal or token change |
| Delete unshared event with dependencies | Reject until task/expense/album associations moved or records removed |
| Event date/time/venue changes | Check overlap, update live invitation, queue change notice |
| Two assignees concurrently complete | One shared task state and completion metadata; no duplicate alert |
| Mistaken paid status | Admin reverses to unpaid and clears paidAt |
| Organizer creates expense or edits guest | Reject server-side |
| Family without email or duplicate email | Manual sharing allowed; duplicate email permitted across families |
| Invalid size reduction / RSVP count | Reject transaction; existing count preserved |
| Repeated RSVP | Update current response; totals remain correct |
| Deadline / archive / revoked link | Reject new guest reply; valid gallery can remain accessible after archive |
| Email delivery fails | Track job failure, retry explicit temporary failure; provider acceptance not delivery |
| Invalid photo / disabled gallery link | Reject invalid file; deny new access after link disable; already downloaded copies unaffected |

## 7. Technology and architecture summary

React (Vite, JavaScript, Tailwind, React Router, Axios, TanStack Query); Java Spring Boot (Spring Web, Security, Data JPA/Hibernate, Validation), Maven; Neon managed PostgreSQL with Flyway; Brevo transactional email; private Neon Object Storage with signed upload/download URLs; one combined Docker deployment on Vercel planned, subject to technical verification; Upstash Redis optional recommendation, not an approved dependency. No local PostgreSQL installation needed to use managed dev branch. Cost goal zero where practical, not a guarantee. Full design: see Architecture V1.2, Database V1.1 and API V1 Markdown companions.

## 8. V1 exclusions

Multiple current wedding workspaces, ownership transfer, organizer promotion/self-removal, optional wedding date, dress code, cancellation or post-share individual event deletion, per-event RSVP deadlines, separate bride/groom-side responsibilities, task templates/priorities/subtasks/dependencies, overall budget, standalone vendor module, installment/partial payment/payment history, actual online payments, CSV/Excel import, individual guest profiles, multiple invitation templates/design editor, WhatsApp/SMS automation, guest upload, videos, accommodation/transport management, seating, gifts, live group chat, multiple languages, marketplace, dark mode, AI planning assistant.

## 9. Success criteria and definition of done

- All critical owner, co-admin, organizer and guest journeys work end to end.
- All finalized V1 requirements implemented; contract gaps explicitly resolved before affected features.
- Database constraints, race conditions, role restrictions, token revocation and public link isolation tested.
- Responsive desktop/mobile, comprehensible error states, no unresolved critical defects or security vulnerabilities.
- Deployed demo, reproducible setup and migration, documented limitations, no real personal records in public demo.
- Repository includes PRD, architecture, DB schema/ER, API contract, README, tests and deployment instructions. Developer can explain design choices, transactions, permissions, API and AI-assisted review/testing in interview.

## 10. Roadmap

1. Planning: PRD, architecture, database schema, API contract and UI design (current phase).
2. Foundation: initialize frontend/backend, disposable Neon branch, migrations, small deployment trial, account/verification/login, setup/membership.
3. Planning modules: events, organizer invites, task assignment/status/comments, dashboard.
4. Expenses: basic paid/unpaid records and reminders.
5. Guest families, invitation links, email queue, event-wise RSVP and attendance.
6. Notifications, gallery, settings/archive and deletion.
7. Integration, authorization, race-condition, browser and deployment testing; documentation and resume demo.

## 11. Risks, assumptions and remaining decisions

| Risk | Mitigation |
| --- | --- |
| Scope too large for solo beginner | Build one vertical slice at a time; defer V2 |
| Incorrect AI-generated code | Review migration/API changes, run tests and understand code |
| Unauthorized access or leaked links | Enforce resource scoping, role checks, token rotation and redacted logs |
| Provider free-tier or activation limits | Verify actual plan/account, quota and region before launch; use controlled demo until delivery works |
| Inconsistent concurrent updates | Row locks, transactions, uniqueness and regression tests |
| Lost project progress | Git commits, separate dev/prod, isolated backup test |

**Known contract gaps inherited from older PRD:** wedding cover upload, profile edits/photo, optional event coordinator, service category and manual RSVP reminder action are not fully represented in current migration or OpenAPI. Do not silently create features or columns: resolve them before implementing the affected screens; optional visual additions may be deferred. Bulk send can enqueue individual family jobs; dedicated endpoint is not currently defined. Upstash, hosting runtime and scheduler compatibility, email activation, storage region/quota and media caps must be verified at implementation/deployment.

**No implementation, database migration, delivery test or deployment is claimed by this document.**

