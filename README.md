# Make My Marriage

Make My Marriage is a planned collaborative web application for Indian wedding planning. It brings ceremonies, responsibilities, expenses, guest families, and photos into one workspace. The project is also a portfolio and learning exercise in designing, building, testing, and explaining a full-stack application. V1 uses English, INR, and Indian time conventions.

## Planned V1 features

- **Accounts and collaboration** — Email verification, sign-in, password recovery, and wedding membership with owner, co-admin, and organizer permissions.
- **Wedding setup and dashboard** — Couple and wedding details, a countdown, and summaries of upcoming events, tasks, expenses, and attendance.
- **Events and tasks** — A ceremony calendar with overlap checks, organizer invitations, task assignments, comments, shared statuses, and reminders.
- **Expenses** — INR amounts, optional vendor contact details, due dates, and paid or unpaid tracking.
- **Guest families, invitations, and RSVP** — Private family links, email or manual sharing, and per-event responses and headcounts under one wedding-wide RSVP deadline.
- **Notifications, gallery, and settings** — In-app notices, guest email reminders, private photo albums with shareable gallery access, and controls to archive, reopen, or permanently delete a wedding.

Guests will use links without an account. The owner will manage the optional co-admin, and organizers will help with assigned tasks and contribute photos within their permissions.

## Technology and architecture

| Area | Planned stack |
| --- | --- |
| Frontend | React, JavaScript, Vite, and Tailwind CSS |
| Backend | Java 21 LTS, Spring Boot, and Maven Wrapper |
| Data | Neon-managed PostgreSQL, Spring Data JPA with Hibernate, and Flyway |
| Authentication | Spring Security and a short-lived JWT in an HttpOnly cookie backed by a revocable session |
| Integrations | Brevo for transactional email and private Neon Object Storage, subject to availability and verification |
| Version control | Git and GitHub |

React calls a JSON API under `/api/v1`. Spring Boot runs as one application, with feature modules planned as the application grows. The backend will enforce permissions and business rules. A single database transaction can keep related changes, such as a task and its assignments, consistent. During local development, Vite forwards `/api` requests to Spring Boot. The hosting proof of concept verified that Spring Boot can serve the built React app and the API from the same HTTPS origin on Vercel.

## Repository layout

```text
make-my-marriage/
  AGENTS.md    # Development workflow and engineering guidelines
  README.md    # Project overview and roadmap
  .gitignore   # Local and generated files to exclude from Git
  run-backend.cmd # Windows launcher for Spring Boot
  Dockerfile   # Builds React and packages it in the Java 21 application
  .dockerignore # Excludes local files and build output from the container build
  vercel.json  # Selects the Vercel Container Runtime
  docs/        # Product requirements, architecture, database, and API designs
  frontend/    # React and Vite scaffold
  backend/     # Spring Boot and Maven Wrapper scaffold
```

Design references include the [product requirements](docs/Make_My_Marriage_PRD_V1_Revised.md), [system architecture](docs/Make_My_Marriage_Architecture_V1_2.md), [database design](docs/Make_My_Marriage_Database_Design_V1_1.md), [API design](docs/Make_My_Marriage_API_Design_V1.md), and [OpenAPI V1 contract](docs/Make_My_Marriage_OpenAPI_V1.yaml). The OpenAPI YAML describes the planned V1 API, including routes that are still pending.

## Run the backend on Windows

From the repository root, create `.backend-java-home` once with your JDK 21 installation directory on the first line, without quotes or `bin`. Git ignores this file. In PowerShell, replace the example path with your own.

```powershell
'C:\path\to\jdk-21' | Set-Content -LiteralPath .backend-java-home -Encoding ascii
.\run-backend.cmd
```

The launcher verifies that the JDK is Java 21 and uses it to start Spring Boot through Maven Wrapper. It uses an existing `JAVA_HOME` if the local file is absent. Press `Ctrl+C` to stop the server.

To run the backend tests and package a JAR manually, select Java 21 in your current terminal first.

```powershell
$env:JAVA_HOME = Get-Content -LiteralPath .backend-java-home -TotalCount 1
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
javac -version

cd backend
.\mvnw.cmd --version
.\mvnw.cmd -B -ntp clean verify
java -jar .\target\make-my-marriage-0.0.1-SNAPSHOT.jar
```

The wrapper downloads Maven 3.9.16 on first use and checks the archive against Apache's published SHA-512 checksum. The build runs the backend tests, including the startup and security tests, and packages the JAR in `backend/target/`.

The installed Temurin JDK was verified by running `java` and `javac`. The original JDK ZIP checksum remains unverified because the archive was deleted after extraction. During tests, Mockito reports a warning about dynamically loading its Java agent on Java 21. The startup test passes with this warning.

## Run the landing page locally

1. Make sure ports `8080` and `5173` are available. From the repository root, run `.\run-backend.cmd` in one terminal.
2. From the repository root in a second terminal, start Vite. Run `npm.cmd ci` from `frontend/` first if you have a fresh checkout.

   ```powershell
   cd frontend
   npm.cmd run dev
   ```

3. Open `http://localhost:5173/` to see the landing page. **Create your wedding** opens the registration form at `/register`, and **Log in** opens the login form at `/login`. Both forms validate input locally. Account creation, sign-in, and password recovery are pending. The sample RSVP controls change the preview in the browser. They do not submit a response.
4. To check the backend directly and through Vite, run the following from another terminal. Both should return HTTP `200` with `{"status":"ok"}`.

   ```powershell
   curl.exe -i http://localhost:8080/api/v1/connectivity
   curl.exe -i http://localhost:5173/api/v1/connectivity
   ```

5. Stop each server with `Ctrl+C` when done. The landing page and its demo can also run with only Vite.

The Vite development proxy preserves `/api/v1/connectivity` when forwarding it to Spring Boot. That temporary endpoint sits outside the approved business API contract. In the combined build, Spring Boot serves the React page directly and forwards `/login` and `/register` to React so those pages can be refreshed.

## Authentication foundation

Spring Security keeps the frontend pages, static assets, and the connectivity and CSRF endpoints public. Other requests require authentication by default. An unauthenticated API read outside the public routes returns JSON with HTTP `401`, even when the route is unknown. For authenticated requests, an unknown API route returns HTTP `404`. Write requests with missing or invalid CSRF tokens return HTTP `403`.

Public `GET /api/v1/auth/csrf` returns `data.token` and `data.headerName` (`X-CSRF-TOKEN`). Spring sets an HttpOnly CSRF cookie without creating an HTTP session. Future account forms will send the returned token in that header. BCrypt is configured for password hashing. Registration, sign-in, JWT handling, and email services remain pending.

## Vercel proof of concept

**Verified on the isolated Hobby project.** Vercel built the combined Docker image. The build bundles React's static files into the Spring Boot JAR, and the Java 21 container serves both via HTTPS with `PORT=8080`. The page and its assets loaded, the screen displayed **Connected to the backend**, and the same-host `GET /api/v1/connectivity` returned HTTP 200 with `{"status":"ok"}`. Before Spring Security was added, an unknown API route returned HTTP 404. Browser testing also verified that the connectivity check times out after 20 seconds and that Retry is disabled while a request is pending.

**Verified scheduler delivery.** On 30 December 2026, the two scheduled POSTs fired at 09:17:31 and 09:32:31 IST, about 2 minutes 31 seconds after their 09:15 and 09:30 slots. Both returned HTTP 204. No missing, failed, or duplicate runs appeared in the retained records. The temporary schedule and its credentials were removed from the test project, and the probe endpoint and tests were removed from this codebase.

**Still unverified.** The retained records did not establish either scheduled request's duration or cold-start behavior. Real reminder delivery and database access from a hosted deployment remain untested.

## Development status and roadmap

The React frontend and Spring Boot 4.2.1 backend run locally and communicate through the Vite development proxy. The deployment and scheduler proofs of concept are complete. On the disposable Neon `integration-test` branch running PostgreSQL 18.7, the direct and pooled connections succeeded. Flyway applied V1 and V2, all 22 application tables and both views matched the baseline, and the fixture passed and rolled back. A restart confirmed that both migrations were recorded and did not run again.

| Phase | Deliverable |
| --- | --- |
| 0 · Complete | Inspect the project and local tools, review design gaps, and agree on the scaffolding plan. |
| 1 · Complete | Establish repository instructions, this README, and Git ignore rules. |
| 2 · Complete | Initialize React and Vite and verify lint, build, and browser rendering. Use Node.js 24 and `npm.cmd` on Windows. |
| 3 · Complete | Select JDK 21, initialize Spring Boot with Maven Wrapper, and verify the startup test, runnable JAR, and HTTP response on port 8080. |
| 4 · Complete | Verify local connectivity directly, through Vite, and in the browser. |
| Deployment and scheduling · Complete | Verify combined hosting and two authenticated scheduler deliveries on an isolated Vercel Hobby project. |
| Database · Verified on disposable branch | Verify connectivity, V1 and V2, rollback-only fixture checks, and migration history across restarts. |
| Authentication foundation · Complete | Configure Spring Security, public routes and default protection, CSRF, BCrypt, and JSON security errors. Verify them with automated tests. |
| Later · Planned | Implement and test account flows and other V1 features in approved increments. |

The [Flyway baseline](backend/src/main/resources/db/migration/V1__make_my_marriage.sql) and the [rollback-only fixture](docs/verify_make_my_marriage.sql) are in the repository. Development follows the phase and review workflow in [AGENTS.md](AGENTS.md).

## Prepare a disposable Neon database

The default backend and ordinary Maven tests run without Neon. The `neon` profile is opt-in. Starting the backend with that profile enables Flyway and applies any pending migrations.

1. In the Neon Console, choose your existing project and branch. Check the PostgreSQL version shown for its compute or run `SHOW server_version;` in the SQL Editor with the intended branch and database selected. PostgreSQL 18 is the recommended target for a newly provisioned project.
2. In **Branches**, create a child branch such as `integration-test` from an approved parent. Branches normally copy parent data. Use an empty parent or a schema-only branch to avoid copying private data, then create a fresh database such as `mmm_integration` on that child branch. Confirm the database has no `mmm` schema or previous Flyway history before starting V1.
3. On the disposable `integration-test` branch only, use the existing `neondb_owner` role for both connections. Flyway uses the direct endpoint and writes its history in `public`. Spring Boot uses the pooled endpoint. Keep `mmm_runtime` disabled for now. Before production deployment, configure and verify a separate least-privilege runtime role. Use Neon's generated-password reset for an existing role with an initialized password. See [Neon role management](https://neon.com/docs/manage/roles).

### Supply credentials in a local PowerShell session

Use JDBC URLs for the same disposable database. Copy only the host from Neon's **Connect** dialog with pooling on for the app and off for Flyway. The examples use `neondb`, the disposable branch database used for verification. Enter the owner password at the masked prompt.

```powershell
$env:NEON_DB_JDBC_URL = 'jdbc:postgresql://<pooled-host>/neondb'
$env:NEON_DB_USERNAME = 'neondb_owner'
$env:NEON_DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Disposable Neon branch owner password' -AsSecureString)).Password
$env:NEON_FLYWAY_JDBC_URL = 'jdbc:postgresql://<direct-host>/neondb'
$env:NEON_FLYWAY_USERNAME = 'neondb_owner'
$env:NEON_FLYWAY_PASSWORD = $env:NEON_DB_PASSWORD
$env:SPRING_PROFILES_ACTIVE = 'neon'
.\run-backend.cmd
```

The profile appends certificate and hostname verification, channel binding, and a connection timeout. Supply base URLs without credentials or query parameters. Hibernate targets `mmm` without changing the schema. Hikari reuses up to three app connections and has no minimum idle target. Close this terminal after the test to discard its environment variables.

### Verify the database after approval

Use `SELECT 1` on both connections with the profile's certificate and hostname verification settings. Start the backend with the Neon profile and confirm Flyway records one successful entry each for V1 and V2, with checksums, in `public.flyway_schema_history`. Restart and confirm the history is unchanged. Compare the names of the 22 tables and the `event_attendance` and `expense_totals` views in `mmm` with the baseline.

Run the fixture separately on that database as the owner. Execute the full script in one session and treat any SQL error as a failure. It ends with a rollback, so confirm its synthetic accounts and cleanup jobs do not remain. The fixture checks owner and co-admin constraints, wedding isolation, schedule conflicts, RSVP limits and counts, invitation share history, payment totals, and data retained on wedding deletion. V2 retains immediate foreign-key checks for ordinary writes and lets the whole-wedding deletion transaction defer the affected checks until its cascades finish.

Invitation deactivation and token regeneration update the existing family link row. Once recorded, its original `first_shared_at` stays fixed. Adding events to that family after a share permanently locks those events even while the link is inactive.
