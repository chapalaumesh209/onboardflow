# Acceptance results

Evidence date: **November 28, 2026 (Asia/Kolkata)**. All records and documents used for tests were synthetic. This is a locally verified MVP, **not full completion of the assignment’s live deployment and Claude acceptance gates**.

## Executed results

| Check | Result | Evidence and limits |
|---|---|---|
| Full uploaded specification | Read | All 2,679 lines retrieved from the referenced chat attachment; archived as `SPECIFICATION.txt`. Original `/mnt/data` path did not exist on this machine. |
| Workspace inspection | Passed | Workspace was empty. No existing application or repository was reused. |
| TypeScript | Passed | `npm run typecheck`; production build also type-checks. |
| PostgreSQL migrations and synthetic seed | Passed | Three migrations applied to real local PostgreSQL 19.0; departments/managers, policies, templates, applications and eleven assets seeded, including actual associations for two assigned devices. |
| Backend / HTTP / OAuth / MCP suite | **37/37 passed** | `npm test`, with isolated organizations and real database writes; no business-service mocks. |
| Browser onboarding acceptance | **5/5 passed** | Headless installed Chrome via Playwright; employee creation, date reconciliation and refresh, independent portal session, all management modules, vendor creation and an authorized review. Final browser suite provisions its own isolated organization. |
| Browser sign-in regression | **5/5 passed** | Wrong-then-correct password, stale login redirects, retained application destinations, rejected external redirects and loopback-IP sign-in. The actual demo account also reached the dashboard and remained authenticated after refresh on both local hostnames. |
| Production build | Passed | Optimized Next.js 16.4.6 build, server routes and standalone packaging with static assets. |
| Local production HTTPS HTTP/OAuth/MCP smoke | **9/9 passed** | Same HTTP suite executed against the production build on `https://localhost:3443`, with a locally trusted test certificate. This is not public HTTPS deployment. |
| Fresh-browser production capture | Passed | Login to the local production HTTPS build; existing PostgreSQL records appeared in a separate application process. Zero browser page errors. |
| Local database restart | Passed after launcher correction | A subsequent start exposed unconditional initialization of the existing cluster. The launcher now detects `PG_VERSION`, reuses the saved cluster, and creates the application database only when absent. Restart and authenticated profile reads verified that Shiva and vendor records were preserved. |
| Responsive geometry | Passed | 1440px desktop and 390px mobile captures; no mobile root overflow; first profile’s status is inside the initial 844px viewport. |
| Visual review | Scored fixes resolved | Independent dashboard review confirmed mobile priority columns, clean wrapping headers and removal of the development overlay. Its final ship verdict covers those listed fixes; other modules have browser functional coverage, not a full visual audit. |
| Dependency installation audit | Passed | npm reported zero vulnerabilities at installation. This is a point-in-time dependency check, not a penetration test. |
| Git/secret exclusion | Checked | `.env`, local database, credential handoff, build output and dependencies are ignored and excluded from the source archive. No AI inference credentials are requested or used. |

The nine production smoke scenarios overlap the 37-test suite; they are a second runtime verification, not nine additional distinct business scenarios.

## What the 37-test suite establishes

- Shiva creates actual persistent employee, workflow, department/manager references, PDF documents, laptop reservation, internal identity, three internal access grants, payroll setup, calendar event, invitation and notification.
- Missing contact data/documents remain missing; setup readiness does not claim completed formalities.
- PDF downloads contain real PDF bytes with matching stored SHA-256 digests and require authorization.
- Same idempotency key/input replays without extra outputs; changed input conflicts. Employee/vendor duplicate identifiers are rejected.
- Concurrent employees never reserve the same device. Exhaustion blocks allocation while payroll, calendar and document operations continue.
- Scope/expiry/rotation protects portals; invalid tokens, cross-profile document requests and attempted role escalation fail.
- The December 15 → December 20 edit persists, reschedules orientation, updates payroll date and instructions, creates new unsigned versions and preserves previously accepted PDF bytes.
- Designation changes revoke old internal application grants, apply the new role policy and reevaluate assets. Compensation changes require a fresh approval reference.
- Vendor fields and sources persist, bank/tax data are encrypted and masked, payment terms follow policy, and activation requires actual review records plus latest agreement acceptance.
- Category changes reset activation eligibility and agreement acceptance. Missing information and required independent verification do not produce false activation.
- Uploaded bytes remain private; extraction populates permitted missing fields, preserves source references, flags conflicts and does not execute instructions embedded in documents.
- Forced RLS isolates organization reads/writes. IT responses omit compensation throughout profile, operation outputs and audit changes; procurement cannot open employee details.
- Persisted running workflow state resumes without duplicate outputs. A real missing-template failure is recorded; independent operations continue and failure attempts stop at three.
- A fully documented employee reaches 100% only after portal acceptance, physical-handover records and permitted attendance records.
- Inventory recovery creates a missing asset acknowledgement after a laptop becomes available. Releasing and reallocating an asset preserves assignment history, reopens calculated progress and creates a new acknowledgement version.
- A real official SDK client discovers all fifteen tools and creates an employee over HTTP. Unauthorized reviewer mutation is rejected.
- OAuth discovery, DCR, PKCE S256, code one-time use, resource audience, rotating refresh tokens, active membership and revocation work locally.
- Login uses HttpOnly sessions; cross-origin cookie writes fail; logout revokes the session.

## Mandatory live gates still open

| Gate | Status | Exact blocker / next step |
|---|---|---|
| Public application URL | **Not deployed** | No authorized compatible hosting project plus persistent cloud PostgreSQL credentials were available. Follow `DEPLOYMENT.md`; no deployment URL is asserted. |
| Public remote MCP endpoint | **Not deployed** | Requires the same stable HTTPS deployment and reachable OAuth routes. Local HTTP/HTTPS transport was verified only. |
| Real Claude account authentication and tool use | **Not executed** | Requires public deployment and an authorized actual Claude account. Official SDK testing is not a substitute. Add the custom connector using automatic OAuth registration and record the real results. |
| Claude-initiated flagship natural-language demo | **Not executed** | Tool behavior is exercised through the official SDK; actual Claude reasoning/client behavior remains unverified. |
| Public fresh-session / close-Claude acceptance | **Not executed** | Independent portal operation was verified locally with no Claude process involved. Repeat against the live deployment after actual Claude execution. |
| Live Supabase PostgreSQL/Auth/Storage | **Not connected** | PostgreSQL schema and optional Supabase token verification are supplied. Application-owned auth and private database file storage are the implemented defaults. |
| Docker image / cloud deployment build | **Not executed** | Docker daemon unavailable. Supplied Docker/hosting instructions do not imply a tested container deployment. |

## Deliberately unsupported or limited

External mailbox provisioning, independent government/bank verification, transactional email delivery, external calendar, electronic signature services, financial transactions and payroll disbursement are unconfigured/unsupported. Current operations create real **internal** records. No external delivery, signature, physical possession or authenticity is fabricated.

The original assignment PDF and UI screenshot were not present in the accessible attachment; only its enterprise visual text requirements were followed. No exact screenshot-fidelity claim is made.

Crash-recovery tests resume persisted interrupted state and verify duplicate prevention. A forced operating-system kill in the middle of a database transaction, managed-database failover, backup restore, production load/security audit and multi-region concurrency were not exercised. PostgreSQL rollback/locking behavior underpins the implementation but those broader operational checks remain separate.

## Development checklist

- [x] Read full available specification and inspect workspace.
- [x] Verify current official Claude and MCP SDK documentation.
- [x] Implement organization auth, RBAC, persistent PostgreSQL and forced RLS.
- [x] Implement employee/vendor execution using shared deterministic services.
- [x] Implement asset locking, real documents, internal identities/access, payroll, calendar and notifications.
- [x] Implement editable profiles, impact preview, versioned reconciliation and scoped portals.
- [x] Implement official SDK remote HTTP MCP and OAuth endpoints; verify through official client.
- [x] Run local backend, browser, production-build and local production HTTPS checks.
- [x] Supply environment template, migrations, synthetic seed, README, demo and deployment instructions.
- [ ] Deploy to an authorized public host backed by persistent cloud PostgreSQL.
- [ ] Connect an actual Claude account and execute the full live acceptance procedure.
- [ ] Validate the publicly deployed application in a fresh session and update this report with evidence.

Do not mark the remaining boxes complete until the corresponding actions are actually performed.

## Sign-in correction

A successful login could previously navigate back to `/login` because an earlier unauthorized sign-in had stored that page as the return destination. Failed sign-ins now display their error without redirecting; successful sign-ins accept only approved same-origin application/connection destinations. Development accepts equivalent loopback addresses on the same protocol/port; production retains exact-origin checks. Login limits now isolate accounts while retaining account and IP limits. After these changes, all 37 backend/security tests, five sign-in browser regressions and the production build passed. Earlier onboarding browser and local production HTTPS results above were recorded before this correction.

## Codex local connection recovery

On November 28, 2026, the saved `onboardflow` registration was enabled and OAuth credentials existed, but neither local port 3000 nor 55432 had a listener after Codex restarted. Both services now run through a macOS background job independent of the Codex execution session. The installed Codex app-server MCP client successfully authenticated and returned all 15 tools, `toolsError: null`, and server identity OnboardFlow 1.0.0. The current chat's tool inventory still did not include OnboardFlow. Tool discovery is verified; the three requested read operations have not been executed through this chat. No Claude or public deployment claim follows from this local check.

The new `local:stop` / `local:start` commands were exercised successfully, followed by another authenticated native Codex discovery of all 15 tools. `local:status`, repeated `local:start` (idempotent), and TypeScript checking passed. The app and database were left running. These services survive a Codex restart; they are not installed to auto-start after macOS logout/reboot.
