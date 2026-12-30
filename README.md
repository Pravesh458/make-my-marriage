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

Design references: [Product requirements](docs/Make_My_Marriage_PRD_V1_Revised.md), [system architecture](docs/Make_My_Marriage_Architecture_V1_2.md), [database design](docs/Make_My_Marriage_Database_Design_V1_1.md), and [API design](docs/Make_My_Marriage_API_Design_V1.md).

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

The wrapper downloads Maven 3.9.16 on first use and checks the archive against Apache's published SHA-512 checksum. The build runs the Spring startup test and packages the JAR in `backend/target/`.

The installed Temurin JDK was verified by running `java` and `javac`. The original JDK ZIP checksum remains unverified because the archive was deleted after extraction. During tests, Mockito reports a warning about dynamically loading its Java agent on Java 21. The startup test passes with this warning.

## Check frontend-backend connectivity

1. Make sure ports `8080` and `5173` are available. From the repository root, run `.\run-backend.cmd` in one terminal.
2. From the repository root in a second terminal, start Vite. Run `npm.cmd ci` from `frontend/` first if you have a fresh checkout.

   ```powershell
   cd frontend
   npm.cmd run dev
   ```

3. Open `http://localhost:5173/`. The page checks the connection and should show **Connected to the backend.** To compare the direct and proxied requests, run the following from another terminal. Both should return HTTP `200` with `{"status":"ok"}`.

   ```powershell
   curl.exe -i http://localhost:8080/api/v1/connectivity
   curl.exe -i http://localhost:5173/api/v1/connectivity
   ```

4. Stop Spring Boot with `Ctrl+C` and refresh the browser. It should show **Disconnected from the backend.** Start Spring Boot again and click **Retry** to reconnect. Each check times out after 20 seconds. Stop Vite with `Ctrl+C` when done.

The Vite development proxy preserves `/api/v1/connectivity` when forwarding it to Spring Boot. This is a local development check and does not verify production deployment compatibility. The endpoint is temporary and sits outside the approved business API contract.

## Vercel proof of concept

**Verified on the isolated Hobby project.** Vercel built the combined Docker image. The build bundles React's static files into the Spring Boot JAR, and the Java 21 container serves both via HTTPS with `PORT=8080`. The page and its assets loaded, the screen displayed **Connected to the backend**, and the same-host `GET /api/v1/connectivity` returned HTTP 200 with `{"status":"ok"}`. An unknown API route returned HTTP 404. Browser testing also verified that the connectivity check times out after 20 seconds and that Retry is disabled while a request is pending.

**Verified scheduler delivery.** On 30 December 2026, the two scheduled POSTs fired at 09:17:31 and 09:32:31 IST, about 2 minutes 31 seconds after their 09:15 and 09:30 slots. Both returned HTTP 204. No missing, failed, or duplicate runs appeared in the retained records. The temporary schedule and its credentials were removed from the test project, and the probe endpoint and tests were removed from this codebase.

**Still unverified.** Scheduling delay measures how late the platform triggered each request. The retained records did not establish the requests' durations or whether either one started a cold container. Two runs do not establish reminder reliability over time. Database connectivity and real reminder delivery remain untested. Vercel remains the preferred hosting candidate while those checks are pending.

## Development status and roadmap

The React frontend and Spring Boot 4.2.1 backend run locally and communicate through the Vite development proxy. Spring Boot starts without database credentials, passes its startup and connectivity tests, and builds a runnable JAR. The deployment and scheduler proofs of concept are complete. Neon PostgreSQL integration is the next planned milestone.

| Phase | Deliverable |
| --- | --- |
| 0 · Complete | Inspect the project and local tools, review design gaps, and agree on the scaffolding plan. |
| 1 · Complete | Establish repository instructions, this README, and Git ignore rules. |
| 2 · Complete | Initialize React and Vite and verify lint, build, and browser rendering. Use Node.js 24 and `npm.cmd` on Windows. |
| 3 · Complete | Select JDK 21, initialize Spring Boot with Maven Wrapper, and verify the startup test, runnable JAR, and HTTP response on port 8080. |
| 4 · Complete | Verify local connectivity directly, through Vite, and in the browser. |
| Deployment and scheduling · Complete | Verify combined hosting and two authenticated scheduler deliveries on an isolated Vercel Hobby project. |
| Next · Planned | Connect Spring Boot to a disposable Neon branch and verify the approved database migration. |
| Later · Planned | Implement and test authentication and V1 features in approved increments. |

The database design references `V1__make_my_marriage.sql` and the rollback-only `verify_make_my_marriage.sql`. Obtain and review those approved files before starting database migration work. The OpenAPI YAML is also pending. Development follows the phase and review workflow in [AGENTS.md](AGENTS.md).
