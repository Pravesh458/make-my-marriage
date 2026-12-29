# Make My Marriage development guidelines

## Use the approved design

- Before implementing, read the relevant [PRD](docs/Make_My_Marriage_PRD_V1_Revised.md), [architecture](docs/Make_My_Marriage_Architecture_V1_2.md), [database design](docs/Make_My_Marriage_Database_Design_V1_1.md), [API design](docs/Make_My_Marriage_API_Design_V1.md), and existing code. Use the approved SQL and OpenAPI companions once they are available.
- Stay within V1. Raise conflicts, missing contract details, and proposed changes to requirements, architecture, schema, or API for discussion. Resolve feature-specific questions before implementing the affected feature.
- Keep documentation consistent with approved decisions and verified implementation. Preserve unrelated files and existing user changes.

## Work one approved phase at a time

1. Inspect the requirements and relevant files. Explain the proposed work, important trade-offs, and technical concepts in beginner-friendly language.
2. Present a plan and acceptance criteria. Obtain explicit phase approval before implementation. Approved phases cover the routine actions listed in the plan. Ask again for significant scope changes or new decisions.
3. Implement the approved scope. Phase approval covers installation of dependencies explicitly listed in the plan. Obtain separate approval for any additional dependency. Verify exact dependency versions against official documentation before installation. Obtain approval before modifying system-wide settings, connecting to external services, or staging, committing, pushing, or performing destructive Git operations.
4. Test and review the result. Report what changed, the actual commands run, their results, any errors, and remaining limitations. Claim success only when verified. Stop at the end of the approved phase.

## Git branches

- `main` contains stable, tested milestones and releases. `dev` contains ongoing development.
- Larger modules can use optional `feature/*` branches created from `dev`.
- Merge completed, tested features into `dev` after approval. Merge stable milestones from `dev` into `main` after approval.
- Obtain explicit approval before pushing, merging, or performing destructive Git operations.

## Code, security, and tests

- Prefer simple, readable code. Organize React JavaScript and Java 21 Spring Boot by feature. Add shared abstractions, folders, and dependencies when current work needs them. Keep controllers, services, repositories, and API DTOs focused on their responsibilities.
- When an error occurs, investigate its root cause before applying a fix. Keep the fix focused on the cause. Avoid unrelated edits, temporary workarounds, or broad configuration changes that merely suppress the error.
- Follow repository conventions, including camelCase JSON. Enforce validation, business rules, authorization, current membership, and wedding scope on the backend. Use approved security libraries and apply the documented session, CSRF, and public-link rules.
- Keep passwords, API keys, database credentials, and other secrets out of source, frontend bundles, and logs. Redact tokens, private links, and personal data. Use synthetic test and demo data.
- Write relevant tests alongside features. Cover expected behavior and relevant denied or invalid cases. Add integration tests for important transaction and concurrency rules. Preserve meaningful assertions when fixing failures.
