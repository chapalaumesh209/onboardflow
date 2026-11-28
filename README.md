# OnboardFlow

**One prompt. Complete onboarding.**

OnboardFlow is a deterministic employee and vendor onboarding SaaS MVP for HR, IT, finance and procurement teams. External Claude or Codex interprets the request; the application enforces organization policy and performs real business operations. The management application and secure portals continue working after the external AI client closes.

**Live application:** [https://onboardflow-platform.vercel.app](https://onboardflow-platform.vercel.app) · [Create a workspace](https://onboardflow-platform.vercel.app/signup) · [GitHub](https://github.com/chapalaumesh209/onboardflow)

**MCP endpoint:** `https://onboardflow-platform.vercel.app/mcp` — Streamable HTTP with OAuth; each user signs in to their own workspace.

**Delivery status:** deployed on Vercel with persistent Supabase PostgreSQL. Local backend and browser suites, GitHub CI, and ten public HTTPS/OAuth/MCP acceptance checks passed. A real Claude account connection and Claude-initiated natural-language demo remain **unverified**. See [acceptance results](docs/ACCEPTANCE.md) and the [submission guide](docs/SUBMISSION.md).

## What actually runs

- Public workspace registration with isolated starter policies/inventory, scrypt password hashes, expiring server sessions, role checks, CSRF protection and token revocation.
- Employee and vendor profiles, strict validation, organization-scoped duplicate identifiers and idempotent creation.
- A shared deterministic execution registry with persisted policy snapshots, dependencies, step attempts, bounded failure retries and audit events.
- Transactional laptop selection using `FOR UPDATE SKIP LOCKED`, backed by unique active-assignment constraints.
- Internal identity records and application grants enforced by actual portal workspace routes.
- Internal payroll setup, approved CTC in integer minor units, and an explicit incomplete compensation breakdown.
- Downloadable PDFs generated from approved database templates, immutable previous versions and explicit portal acknowledgements.
- Internal orientation scheduling with serialized collision checks and persistent internal communications.
- Profile editing with optimistic revision checks, impact preview and downstream reconciliation.
- Scoped, expiring, revocable employee/vendor portal invitations; private uploads and authorized extraction evidence.
- Vendor activation controlled by missing information, document evidence, organization review, approval thresholds and current agreement acceptance.
- Fifteen real MCP tools using the official TypeScript SDK 2.4.0, remote Streamable HTTP, OAuth authorization code + PKCE, dynamic client registration, refresh rotation and resource-bound tokens.
- Focused navigation for Overview, Employees, Vendors, Workflows, Policies, Integrations, Audit Logs and Settings. Documents, assets, access, payroll, orientation and notifications remain within profile sections. No hardcoded dashboard operation statistics.

There is **no internal model, inference endpoint, AI worker or AI API key**. Notifications marked `recorded` are internal database records. Internal identities are not external mailboxes. Payroll setup does not move money. A laptop reservation does not confirm physical receipt.

## Try your own workspace

Open `/signup` on the running application. Anyone can create an independent workspace with a password of at least 8 characters (no additional complexity rules), then connect its `/mcp` endpoint and approve OAuth access with their own account. Starter managers, policies and inventory are synthetic; review them before real onboarding. Email verification and password-reset delivery are not configured. Set `PUBLIC_SIGNUP_ENABLED=false` to close registration. Never share the local `test@example.com` password as a public administrator credential.

## Quick local setup

Requires Node.js 20.9+ (Node 22 recommended) and npm. Run commands from this repository directory.

```sh
npm ci
npm run setup:local
npm run db:start
```

Keep PostgreSQL running in that terminal. In a second terminal:

```sh
npm run db:migrate
npm run db:seed
npm run dev
```

Open [the local application](http://localhost:3000). The synthetic owner email defaults to `owner@brightwave.example`. The seed script generates a random password and saves a development-only handoff at `.local/reviewer-credentials.txt` with owner-only file permissions. This file is ignored by Git and excluded from delivery archives. Authentication stores only a scrypt hash in PostgreSQL. You may instead set `SEED_OWNER_PASSWORD` to a strong secret before first seeding. Re-running seed does not reset passwords or duplicate data.

`db:start` launches genuine PostgreSQL using a bundled development binary; it is not an in-memory database. Data remains in `.local/postgres` after shutdown. The bundled development PostgreSQL package is a prerelease; production should use a managed stable PostgreSQL release. Docker is an alternative:

```sh
# Set POSTGRES_PASSWORD securely in your shell, without committing it.
docker compose up -d postgres
# Update DATABASE_URL in .env to match, then migrate and seed.
```

Do not use both PostgreSQL launch methods on port 55432. On a shared/public machine, remove the local credential handoff after retrieving it and provision individual accounts.

### Keep the local app running when Codex closes (macOS)

After setup, migration and seed, stop any foreground `db:start` / `dev` processes, then run:

```sh
npm run local:start
npm run local:status
```

This starts the app and persistent local PostgreSQL as a macOS background job independent of Codex. It survives closing or restarting Codex, but does not install an automatic login item; run `local:start` again after logging out or rebooting. Logs are in `.local/services.stdout.log` and `.local/services.stderr.log`. Stop both services with `npm run local:stop`. Do not combine this mode with Docker or another process using ports 3000/55432. Other operating systems can keep the two foreground terminals open.

## Flagship Shiva demo

1. Sign in and choose **Onboard employee → Load Shiva demo**.
2. The synthetic approved values are Product Engineer, Hyderabad, December 15, 2026 and INR 12,00,000 annual CTC. The form displays rupees; API/MCP values use paise (`120000000`). A clearly synthetic compensation approval reference is included.
3. Choose **Create & execute onboarding**. Inspect the created employee, Engineering department/manager, reserved laptop, internal identity/grants, payroll record, six actual PDFs, orientation, portal invitation, internal notification and execution history.
4. Missing email, phone and employee documents remain missing. The automated setup can be ready while employment formalities are outstanding.
5. Open the profile, choose **Profile**, change joining date to `2026-12-20`, preview affected operations, then **Save and reconcile**.
6. Inspect rescheduled orientation, updated payroll effective date, new PDF versions, revised instructions and audit history. Previously accepted PDFs remain intact; new versions need acceptance.
7. Create a secure portal link and open it in a fresh browser session. New invitations identify the person: `/portal/employees/<id>/shiva#<invitation>` or `/portal/vendors/<id>/sri-lakshmi-technologies#<invitation>`. The invitation credential is removed from the address bar; the personal path remains after refresh. The path alone grants no access. Older `/portal#<invitation>` links still work. Submit contact information or documents and review agreements. Claude is unnecessary for these actions.

If Shiva already exists, open the existing record. Duplicate prevention intentionally rejects creating the same person again. For another demonstration, use an explicitly different synthetic name and a new idempotency key.

## Vendor demonstration

Use **Onboard vendor → Load synthetic vendor demo**, or attach the three files in [docs/demo](docs/demo) to Claude. Structured source references are persisted; original files are stored only when actually uploaded to the application.

The seeded IT Equipment policy assigns Net 30 and requires business/tax/bank information, evidence for three document kinds, bank/tax organization reviews, agreement acceptance and a commercial approval above its threshold (or when contract value is missing). Owner or permitted finance/procurement administrators record actual review attestations in **Reviews**. These are labeled human organization reviews, never independent bank or government verification. The vendor accepts the latest agreement in its portal. Only then can policy-controlled activation complete. Activation grants no financial transaction permissions.

Changing the vendor category reapplies payment terms, regenerates the agreement and invalidates review eligibility by profile revision. A policy requiring independent verification stays blocked because no external verification provider is configured.

## Architecture

```mermaid
flowchart LR
  Claude[External Claude / Codex] --> MCP[OAuth + Streamable HTTP MCP]
  Web[Organization web app] --> API[Authenticated routes]
  Portal[Employee / vendor portal] --> API
  MCP --> Services[Shared business services]
  API --> Services
  Services --> Policy[Versioned organization policy]
  Policy --> Engine[Deterministic operation registry]
  Engine --> PG[(PostgreSQL + forced RLS)]
  Engine --> PDF[Deterministic PDF templates]
  PDF --> PG
```

The repository uses Next.js App Router, React, TypeScript, Zod, `pg`, `pdf-lib`, Lucide and the official MCP server/client SDKs. CSS follows the supplied white/indigo enterprise visual requirements. No separate assignment PDF or screenshot was available in the retrieved attachment, so visual fidelity to those unavailable references is unverified.

### Repository map

| Path | Responsibility |
|---|---|
| `src/lib/workflows.ts` | Creation, operation registry, execution, reconciliation, evidence |
| `src/lib/services.ts` | Shared organization modules, authorization and portal actions |
| `src/lib/auth.ts`, `security.ts`, `oauth.ts` | Sessions, encryption, rate limits, OAuth |
| `src/lib/mcp.ts` | All fifteen registered MCP tools |
| `src/lib/documents.ts` | PDF generation and private uploads |
| `src/app/api/[...path]/route.ts` | Authenticated web/portal API |
| `src/app/mcp/route.ts` | Remote MCP endpoint |
| `src/components` | Management app, profile editor, integrations and portals |
| `migrations` | Versioned PostgreSQL schema and access controls |
| `scripts` | Local database, setup, migration, seed and member provisioning |
| `tests` | Real PostgreSQL, HTTP/OAuth/MCP and browser tests |

### Database design

Organizations and members scope a normalized relational execution model: departments, managers, policies, templates, profiles (`entities` with a strict employee/vendor discriminator and validated JSON fields), workflows, steps, execution events, assets/assignments, internal accounts, applications/grants, payroll profiles, calendar events, documents, extracted evidence, approvals, invitations, notifications and audits. Profiles share one table rather than duplicating service logic. Files are private `bytea` records in PostgreSQL, not serverless filesystem files or public object URLs. Authentication and OAuth data reside in private tables outside the tenant role.

UUID keys, composite tenant foreign keys, organization-scoped identifiers, unique idempotency keys and partial unique indexes protect referential and concurrency invariants. Vendor bank/tax information is AES-256-GCM encrypted and masked in normal responses. The encryption key must remain stable and separately backed up. Its loss prevents decryption; changing it without data migration is unsupported.

Every business transaction explicitly switches to `onboardflow_tenant`, a `NOSUPERUSER NOBYPASSRLS` role, and sets a server-derived organization scope. Forced RLS protects all business tables. Supabase anonymous/authenticated/service roles receive no direct table grants. Keep the connection URL server-side. A least-privilege runtime account can be provisioned using [the runtime role example](docs/runtime-role.sql).

### Execution and recovery

Creation first commits a validated entity, policy snapshot, workflow and queued steps. Execution locks the entity/workflow and runs a bounded registry in a database transaction. Each operation has a savepoint: a failed operation rolls back its partial writes, is recorded as failed and does not stop independent operations. A process crash rolls back the execution transaction and leaves the previously committed workflow resumable. Successful operations are not repeated by ordinary retries. Persistent uniqueness constraints provide the final duplicate protection.

This MVP executes internal operations synchronously within one bounded request. There is no background AI or detached task. Resume persisted work from the application or `execute_workflow`. No claim is made that an HTTP request spawns a durable external job; external long-running providers are outside scope. Three failed attempts exhaust the automatic retry budget; fix the cause and reconcile or use an authorized operator recovery. Blocked operations can retry after their conditions change.

`setup_status` tracks eligible administrative setup. Overall workflow status includes evidence, consent, approvals, asset handover and orientation attendance. Attendance cannot be recorded before the scheduled event. Original accepted documents are never mutated.

## Environment configuration

Copy `.env.example` or run `setup:local`. All secret variables are server-side, without `NEXT_PUBLIC_` prefixes.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL direct/session-pooler connection |
| `DATABASE_SSL` | `true` for managed TLS connections, with certificate verification |
| `DATABASE_SSL_CA` | Provider root certificate PEM, required for Supabase private CA |
| `PUBLIC_SIGNUP_ENABLED` | `true` enables independent workspace registration; `false` closes registration |
| `APP_URL` | Exact application origin; public production requires HTTPS |
| `DATA_ENCRYPTION_KEY` | 64 hex characters, generated with `openssl rand -hex 32` |
| `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD` | Optional first-run synthetic owner credentials |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Optional server-side validation of supplied Supabase Auth bearer tokens |

Default authentication is application-owned authentication, not Supabase Auth UI. Optional Supabase bearer validation requires an administrator to link a verified Supabase user UUID in `users.supabase_user_id` and provision organization membership. Supabase Storage is not used; database-private files are implemented instead.

Provision additional roles with environment variables `MEMBER_EMAIL`, `MEMBER_NAME`, `MEMBER_PASSWORD`, `MEMBER_ORG_ID` and `MEMBER_ROLE`, then `npm run member:create`. Supply secrets through a secure environment, not command arguments. Roles are owner, HR, IT, finance, procurement and reviewer. Existing users’ passwords are not overwritten. Employee/vendor access uses scoped portal invitations; it never grants organization administration.

## Deployment

See [deployment instructions](docs/DEPLOYMENT.md). Supported packaging: Vercel/Node hosting or the supplied Dockerfile, with persistent PostgreSQL or Supabase PostgreSQL. Local/Docker builds produce standalone Next.js; Vercel uses its platform build. Run migrations separately before starting production. Public registration initializes each workspace, so the global BrightWave seed is optional.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run build
npm start
```

Do not deploy `.local`, `.env`, generated local credentials or the development PostgreSQL binary/data. Do not run tests against a customer database. Reviewer accounts should be individual, synthetic and disposable. The current public deployment is https://onboardflow-platform.vercel.app; Git-to-Vercel automatic deployment remains unconfigured.

## Connect Claude

The Integrations page starts with Claude Code terminal commands, then offers the Claude connector setup as an alternative:

```sh
claude mcp add --transport http --scope user onboardflow https://onboardflow-platform.vercel.app/mcp
claude mcp login onboardflow
claude
```

Sign in and approve your workspace when the login command opens the browser. In Claude Code, use `/mcp` to inspect the server; older versions can also authenticate from that menu. These commands follow the [official Claude Code MCP documentation](https://code.claude.com/docs/en/mcp). No actual Claude account session has been verified.

Current official documentation was checked during implementation:

- [Build an MCP server for Claude](https://claude.com/docs/connectors/building/index)
- [Add a custom connector](https://claude.com/docs/connectors/custom/add-unlisted)
- [Claude connector authentication](https://claude.com/docs/connectors/building/authentication)
- [Official SDK and web-standard HTTP serving](https://ts.sdk.modelcontextprotocol.io/v2/serving/web-standard.html)

1. Deploy to a stable public HTTPS origin and configure `APP_URL` exactly.
2. In Claude’s Connectors, add a custom connector with `https://YOUR-ORIGIN/mcp`.
3. Choose OAuth sign-in and **Register automatically**. This server supports DCR; Claude’s published client metadata identity method is not implemented.
4. Sign in to your OnboardFlow organization and approve access. The permitted hosted callback is `https://claude.ai/api/mcp/auth_callback`; loopback callbacks support compatible CLI clients.
5. Enable the connector in a chat and ask for organization context before executing the flagship prompt on the Integrations page.
6. Verify actual MCP audit events, PostgreSQL records and portal behavior. The Integrations page reports recorded MCP activity and deliberately does not claim that an unverified client was Claude.

Discovery lives at `/.well-known/oauth-protected-resource/mcp` and `/.well-known/oauth-authorization-server`. Tokens are resource-bound to the exact `/mcp` endpoint. Access tokens last one hour, refresh tokens rotate and last thirty days. Authorizations can be revoked in Integrations. Static organization tokens last seven days and can be revoked; fixed-header configuration in Claude is limited by account availability and is not a universal substitute for OAuth.

### Connect Codex locally

Start the app and database first; on macOS use `npm run local:start`. In Codex Settings → MCP servers, add an HTTP server named `onboardflow` with URL `http://localhost:3000/mcp`. Sign in through OAuth and approve organization access. No AI API key is required. CLI users can run:

```sh
codex mcp add onboardflow --url http://localhost:3000/mcp
codex mcp login onboardflow --oauth-client-registration dcr
```

If `codex` is not on your terminal's PATH, use Settings instead, or the executable bundled with your installed Codex app. After saving the server, use Codex's offered Restart action to load its tools. An enabled registration alone does not prove that the server is reachable. If tools are unavailable, check `npm run local:status` before restarting Codex; services launched inside a Codex task can stop when that app closes. See [official Codex MCP setup](https://developers.openai.com/codex/mcp/).

Test in a fresh local Codex chat: “Using only OnboardFlow MCP tools, retrieve organization context, list onboardings, then retrieve Shiva's onboarding status. Do not modify data.” Expected tools are `get_organization_context`, `list_onboardings`, and `get_onboarding_status`. Find Shiva's ID in the list before requesting his status. A remote/cloud client cannot reach your Mac's localhost.

On November 28, 2026, the installed Codex MCP client authenticated with the local server and discovered all 15 tools. A subsequent chat exposed those tools and successfully called `get_organization_context`. The public server also passed official SDK OAuth and onboarding tests. These checks do not establish a live Claude account connection. Static organization token configuration shown in Integrations is an alternative for compatible clients.

### MCP tools

`get_organization_context`, `get_onboarding_policy`, `onboard_employee`, `onboard_vendor`, `list_pending_documents`, `get_document_content`, `save_extracted_fields`, `update_employee`, `update_vendor`, `execute_workflow`, `retry_failed_operations`, `get_onboarding_status`, `list_onboardings`, `get_available_assets`, `get_execution_history`.

Creation requires a caller-generated idempotency key. The same key/input replays safely; changed input conflicts. Updates require the latest profile revision. Unknown or privileged extra arguments are rejected. Source text is untrusted data and never changes policy or authorization.

Text uploads can be returned as text through MCP. PDFs/images remain private downloads; the tool instructs the user to attach unsupported content directly to Claude. No OCR, background inference or automatic Claude invocation occurs. Original attachments are not claimed as stored when only extracted source references were received. Portal invitation credentials are returned only on issuance and are not persisted in plaintext; status reads do not recover old invitation secrets. Reissue a scoped link from the profile when needed.

## Verification

Start a local server and PostgreSQL before HTTP/browser tests:

```sh
npm run typecheck
npm test
npm run test:browser
npm run build
```

Service and browser tests create isolated synthetic organizations in the configured database, so repeated runs do not collide with BrightWave demo identities. HTTP tests use the running app at `APP_URL`. Run tests against a disposable database. The Playwright configuration defaults to installed Chrome on macOS; set `PLAYWRIGHT_CHROMIUM_PATH` to an installed Chromium executable on other systems. Traces on failure can contain synthetic portal credentials: keep them local and do not publish them.

See [the acceptance report](docs/ACCEPTANCE.md) and [demo script](docs/DEMO.md). Test results distinguish executed, blocked and unverified checks.

## Limits and roadmap

- Public Vercel/Supabase deployment and remote OAuth/MCP behavior are verified. Actual Claude account login and a Claude-initiated natural-language demonstration remain unverified.
- No external mailbox provisioning, transactional email delivery, bank/government verification, electronic signature provider, external calendar or payroll disbursement. Integration status is explicit.
- Portal acknowledgement is an authenticated invitation-holder assertion, not verified legal identity or a qualified electronic signature.
- PDF generation uses built-in Latin fonts and deterministic transliteration; full multilingual typography requires embedded approved fonts.
- Private database file storage suits this bounded MVP. Large-scale storage scanning, retention, backup/restore drills, encryption-key rotation, object storage and an operational queue need production hardening.
- Profiles use conservative normalized-name duplicate blocking; an authorized operator must review legitimate same-name people rather than silently merging them.
- Member provisioning is an operator action; advanced team invitations, password recovery and multi-organization switching are not exposed as unfinished UI.
- No actual customer traction, measured time savings, billing or partnerships are claimed. INR 49/workflow, INR 1,499/month and INR 4,999/month are unvalidated commercial hypotheses from the specification. Infrastructure cost remains account/plan-dependent; internal AI inference cost is zero. No paid services were purchased.

Future adapters can implement external identity, email, calendar, HRMS, ERP and Volopay capabilities after explicit authorization and live tests. They are future scope, not connected integrations.
