"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Copy,
  FileDown,
  Plus,
  ShieldCheck,
  Plug,
  KeyRound,
  ExternalLink,
} from "lucide-react";
import {
  api,
  useApi,
  Busy,
  ErrorBox,
  Badge,
  Empty,
  human,
  money,
  timestamp,
  download,
  JsonView,
  Refresh,
  type Row,
} from "./common";
import { PageHeader } from "./workspace";
export function ModulePage({
  module,
  title,
}: {
  module: string;
  title: string;
}) {
  const state = useApi<Row[]>("modules/" + module),
    [error, setError] = useState(""),
    [search, setSearch] = useState(""),
    [releaseConfirmedId, setReleaseConfirmedId] = useState("");
  const rows = (state.data || []).filter((r) =>
    JSON.stringify(r).toLowerCase().includes(search.toLowerCase()),
  );
  const descriptions: Record<string, string> = {
    workflows:
      "Persisted execution state, dependencies and actual operation results.",
    documents:
      "Generated PDFs and private submissions across employee and vendor profiles.",
    assets:
      "Inventory availability, current reservations and physical allocations.",
    access: "Enforced permissions for OnboardFlow internal applications.",
    payroll: "Approved compensation and internal setup. No disbursement.",
    calendar:
      "Internal orientation schedules. All times shown in India Standard Time.",
    notifications: "Internal communications and their actual delivery state.",
    audit: "Organization-scoped changes and execution history.",
  };
  const columns: Record<string, string[]> = {
    workflows: [
      "Profile",
      "Type",
      "Setup",
      "Overall status",
      "Progress",
      "Action",
    ],
    documents: ["Document", "Profile", "Version", "Status", "Action"],
    assets: ["Asset", "Category / location", "Employee", "Status", "Action"],
    access: ["Employee", "Application", "Permission", "Status", "Action"],
    payroll: ["Employee", "Annual CTC", "Effective date", "Status"],
    calendar: ["Event", "Starts (IST)", "Ends (IST)", "Status", "Action"],
    notifications: ["Message", "Recipient", "Channel", "Status", "Action"],
    audit: ["Action", "Profile", "Actor / source", "Time", "Changes"],
  };
  async function action(path: string, method = "POST", body: Row = {}) {
    setError("");
    try {
      await api(path, { method, body: JSON.stringify(body) });
      await state.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const link = (r: Row) =>
    `/app/${r.entity_type === "vendor" || r.type === "vendor" ? "vendors" : "employees"}/${r.entity_id || r.employee_id}`;
  function cells(r: Row) {
    switch (module) {
      case "workflows":
        return (
          <>
            <td>
              <Link className="text-link" href={link(r)}>
                <strong>{r.name}</strong>
              </Link>
              <small className="cell-secondary">{r.code}</small>
            </td>
            <td>{human(r.entity_type)}</td>
            <td>
              <Badge status={r.setup_status} />
            </td>
            <td>
              <Badge status={r.status} />
            </td>
            <td>{r.progress}%</td>
            <td>
              <button
                className="button secondary small"
                onClick={() => void action("workflows/" + r.id)}
              >
                Resume
              </button>
            </td>
          </>
        );
      case "documents":
        return (
          <>
            <td>
              <strong>{r.title}</strong>
              <small className="cell-secondary">{r.filename}</small>
            </td>
            <td>
              <Link className="text-link" href={link(r)}>
                {r.name}
              </Link>
            </td>
            <td>v{r.version}</td>
            <td>
              <Badge status={r.status} />
            </td>
            <td>
              <button
                className="button secondary small"
                onClick={async () => {
                  try {
                    await download("documents/" + r.id, r.filename);
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                <FileDown size={14} />
                Download
              </button>
            </td>
          </>
        );
      case "assets":
        return (
          <>
            <td>
              <strong>
                {r.code} · {r.name}
              </strong>
              <small className="cell-secondary">{r.serial_number}</small>
              <details>
                <summary>Specifications</summary>
                <JsonView value={r.specifications} />
              </details>
            </td>
            <td>
              {human(r.category)}
              <small className="cell-secondary">
                {r.location} · {human(r.condition)}
              </small>
            </td>
            <td>
              {r.employee_id ? (
                <Link className="text-link" href={link(r)}>
                  {r.employee_name}
                </Link>
              ) : (
                "Unallocated"
              )}
            </td>
            <td>
              <Badge status={r.status} />
            </td>
            <td>
              {["reserved", "assigned"].includes(r.status) && (
                <div>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={releaseConfirmedId === r.id}
                      onChange={(event) =>
                        setReleaseConfirmedId(event.target.checked ? r.id : "")
                      }
                    />
                    {r.status === "assigned"
                      ? "Physical return confirmed"
                      : "Release reservation"}
                  </label>
                  <button
                    className="button secondary small"
                    disabled={releaseConfirmedId !== r.id}
                    onClick={async () => {
                      setReleaseConfirmedId("");
                      await action("assets/" + r.id + "/release");
                    }}
                  >
                    Release asset
                  </button>
                </div>
              )}
            </td>
          </>
        );
      case "access":
        return (
          <>
            <td>
              <Link className="text-link" href={link(r)}>
                {r.name}
              </Link>
              <small className="cell-secondary">{r.code}</small>
            </td>
            <td>{r.application}</td>
            <td>{human(r.permission_role)}</td>
            <td>
              <Badge status={r.status} />
            </td>
            <td>
              {r.status === "active" && (
                <button
                  className="button secondary small"
                  onClick={() =>
                    void action("access/" + r.id, "PATCH", {
                      status: "revoked",
                    })
                  }
                >
                  Revoke
                </button>
              )}
            </td>
          </>
        );
      case "payroll":
        return (
          <>
            <td>
              <Link className="text-link" href={link(r)}>
                {r.name}
              </Link>
              <small className="cell-secondary">{r.code}</small>
            </td>
            <td>{money(r.annual_ctc_minor, r.currency)}</td>
            <td>{String(r.effective_date).slice(0, 10)}</td>
            <td>
              <Badge status={r.setup_status} />
            </td>
          </>
        );
      case "calendar":
        return (
          <>
            <td>
              <strong>{r.title}</strong>
              <small className="cell-secondary">
                {r.code} · {r.resource}
              </small>
            </td>
            <td>{timestamp(r.start_time)}</td>
            <td>{timestamp(r.end_time)}</td>
            <td>
              <Badge status={r.status} />
            </td>
            <td>
              <Link className="text-link" href={link(r)}>
                Open profile
              </Link>
            </td>
          </>
        );
      case "notifications":
        return (
          <>
            <td className="message-cell">
              <strong>{r.subject}</strong>
              <p>{r.message}</p>
              <small>{timestamp(r.created_at)}</small>
            </td>
            <td>{r.name}</td>
            <td>{r.channel}</td>
            <td>
              <Badge status={r.delivery_status} />
              <small className="cell-secondary">
                {r.read_at ? "Read" : "Unread"}
              </small>
            </td>
            <td>
              {!r.read_at && (
                <button
                  className="button secondary small"
                  onClick={() => void action("notifications/" + r.id, "PATCH")}
                >
                  Mark read
                </button>
              )}
            </td>
          </>
        );
      case "audit":
        return (
          <>
            <td>
              <strong>{human(r.action)}</strong>
            </td>
            <td>
              {r.name || "Organization"}
              <small className="cell-secondary">{r.code}</small>
            </td>
            <td>
              {r.actor_type}
              <small className="cell-secondary">{r.actor_id.slice(0, 8)}</small>
            </td>
            <td>{timestamp(r.created_at)}</td>
            <td>
              <details>
                <summary>View change</summary>
                <JsonView value={r.metadata} />
              </details>
            </td>
          </>
        );
      default:
        return <td>Unsupported module.</td>;
    }
  }
  return (
    <>
      <PageHeader title={title} description={descriptions[module] || ""}>
        <Refresh onClick={() => void state.reload()} />
      </PageHeader>
      <section className="panel">
        <div className="search-row">
          <input
            className="module-search"
            aria-label={`Search ${title}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}`}
          />
          <span className="fine">{rows.length} records</span>
        </div>
        <ErrorBox message={state.error || error} />
        {state.loading ? (
          <Busy />
        ) : rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {(columns[module] || ["Record"]).map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>{cells(r)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </section>
      {module === "assets" && <AssetForm onSaved={state.reload} />}
    </>
  );
}
function AssetForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section className="panel form-panel">
      <h2>Add inventory</h2>
      <p className="text-muted">
        Available inventory can be reserved by the next eligible workflow.
      </p>
      <ErrorBox message={error} />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const form = e.currentTarget;
          try {
            const f = Object.fromEntries(new FormData(form));
            await api("assets", {
              method: "POST",
              body: JSON.stringify({
                ...f,
                specifications: {
                  model: f.model,
                  memory: f.memory,
                  storage: f.storage,
                },
              }),
            });
            form.reset();
            await onSaved();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          {[
            ["code", "Asset code"],
            ["name", "Asset name"],
            ["serial_number", "Serial number"],
            ["location", "Location"],
            ["model", "Model"],
            ["memory", "Memory"],
            ["storage", "Storage"],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <input name={k} required />
            </label>
          ))}
          <label>
            Asset category
            <select name="category">
              <option value="engineering_laptop">Engineering laptop</option>
              <option value="standard_laptop">Standard laptop</option>
            </select>
          </label>
        </div>
        <button className="button primary" disabled={busy}>
          <Plus size={16} />
          {busy ? "Adding…" : "Add available asset"}
        </button>
      </form>
    </section>
  );
}
export function Policies({ context }: { context: Row }) {
  const state = useApi<Row[]>("modules/policies"),
    [selected, setSelected] = useState<Row | null>(null),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  return (
    <>
      <PageHeader
        title="Organization policies"
        description="Backend-enforced rules. Claude and web forms use the same approved policy."
      />
      <ErrorBox message={state.error || error} />
      {success && (
        <p className="form-success" role="status">
          {success}
        </p>
      )}
      <section className="panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Policy</th>
                <th>Type</th>
                <th>Version</th>
                <th>Required documents</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {(state.data || context.policies).map((p: Row) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                  </td>
                  <td>{human(p.entity_type)}</td>
                  <td>v{p.version}</td>
                  <td>
                    {p.configuration.required_documents.map(human).join(", ")}
                  </td>
                  <td>
                    <button
                      className="button secondary small"
                      onClick={() => {
                        setSelected(p);
                        setText(JSON.stringify(p.configuration, null, 2));
                        setSuccess("");
                      }}
                    >
                      Inspect {context.actor.role === "owner" ? "& edit" : ""}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <section className="panel form-panel">
          <h2>
            {selected.name} · v{selected.version}
          </h2>
          <p>
            Only owners can save policy changes. Manager and department
            identifiers must refer to existing organization records.
          </p>
          <textarea
            aria-label="Policy configuration"
            className="code-input"
            rows={20}
            value={text}
            onChange={(e) => setText(e.target.value)}
            readOnly={context.actor.role !== "owner"}
          />
          <div className="actions">
            <button
              className="button secondary"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
            {context.actor.role === "owner" && (
              <button
                className="button primary"
                onClick={async () => {
                  setError("");
                  try {
                    const r = await api("policies/" + selected.id, {
                      method: "PATCH",
                      body: JSON.stringify({
                        version: selected.version,
                        configuration: JSON.parse(text),
                      }),
                    });
                    setSuccess(
                      `Policy version ${r.version} saved. ${r.existing_workflows}`,
                    );
                    setSelected(null);
                    await state.reload();
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Save policy version
              </button>
            )}
          </div>
          <details>
            <summary>Organization identifiers</summary>
            <JsonView
              value={{
                departments: context.departments,
                managers: context.managers,
                applications: context.applications,
              }}
            />
          </details>
        </section>
      )}
    </>
  );
}
const prompt =
  "Use only OnboardFlow MCP tools for this synthetic Volopay demo. Retrieve organization context first and continue only in a workspace named Volopay; otherwise ask me to select the correct workspace. If Shiva already exists, return his onboarding status instead of creating a duplicate. Otherwise onboard Shiva as a Product Engineer at Volopay, joining December 15, 2026 in Hyderabad, with approved annual CTC of INR 12,00,000 and approval reference SYNTHETIC-DEMO-CTC-APPROVAL-001. Retrieve the approved Product Engineer policy and execute every eligible operation. Leave unknown personal information blank. Return actual results, remaining formalities and his personal secure portal invitation.";
const vendorPrompt =
  "Use only OnboardFlow MCP tools for this synthetic Volopay vendor demo. Retrieve organization context first and continue only in a workspace named Volopay; otherwise ask me to select the correct workspace. Retrieve the approved IT Equipment vendor policy. If Sri Lakshmi Technologies already exists, return its onboarding status. Otherwise onboard Sri Lakshmi Technologies as an IT Equipment supplier to Volopay using these synthetic values: registration SYNTHETIC-REG-SLT-001; registered address Synthetic office, Hyderabad, Telangana; contact Demo Vendor Contact, supplier@example.com; GSTIN 36ABCDE1234F1Z5; PAN ABCDE1234F; bank account holder Sri Lakshmi Technologies; account reference 000012340001; IFSC DEMO0000001; annual contract INR 50,000. Execute eligible operations, generate draft documents and return its personal vendor portal invitation. Keep required source-document checks, bank/tax reviews, approval and agreement acceptance pending until actually completed. Do not claim independent verification or make payments. Return remaining actions.";
export function Integrations({ context }: { context: Row }) {
  const events = useApi<Row[]>("modules/audit"),
    tokens = useApi<Row[]>("tokens"),
    connections = useApi<Row[]>("oauth/connections");
  const [created, setCreated] = useState(""),
    [error, setError] = useState(""),
    [copied, setCopied] = useState("");
  const claudeCommands = `claude mcp add --transport http --scope user onboardflow ${context.mcp_endpoint}\nclaude mcp login onboardflow\nclaude`;
  const activity = (events.data || []).filter(
    (e) => e.action === "mcp.tool_succeeded",
  );
  async function copy(s: string, label: string) {
    try {
      await navigator.clipboard.writeText(s);
      setCopied(label);
    } catch {
      setError(
        "Clipboard access is unavailable. Select and copy the displayed text.",
      );
    }
  }
  return (
    <>
      <PageHeader
        title="Integrations"
        description="External reasoning. Deterministic execution. No inference keys in OnboardFlow."
      />
      <ErrorBox message={error} />
      <div className="integration-layout">
        <section className="panel form-panel">
          <h2>Connect with Claude Code</h2>
          <p>
            With Claude Code installed, run these commands in your terminal. The
            login command opens OnboardFlow: sign in and approve access.
          </p>
          <pre className="json" aria-label="Claude Code terminal commands">
            {claudeCommands}
          </pre>
          <button
            className="button secondary"
            onClick={() => void copy(claudeCommands, "claude-commands")}
          >
            <Copy size={15} />
            {copied === "claude-commands"
              ? "Copied"
              : "Copy Claude Code commands"}
          </button>
          <p>
            In Claude Code, enter <code>/mcp</code> to check OnboardFlow, then
            use either test prompt below. Older versions can authenticate from
            the <code>/mcp</code> menu.
          </p>
          <a
            className="text-link"
            href="https://code.claude.com/docs/en/mcp"
            target="_blank"
            rel="noreferrer"
          >
            Official Claude Code instructions
          </a>
          <h3>Employee test prompt</h3>
          <p className="fine">
            These examples use Volopay as the company. Use a workspace named
            Volopay; its company name can be set in{" "}
            <Link className="text-link" href="/app/settings">
              Settings
            </Link>
            .
          </p>
          <blockquote className="prompt">{prompt}</blockquote>
          <button
            className="button secondary"
            onClick={() => void copy(prompt, "prompt")}
          >
            <Copy size={15} />
            {copied === "prompt" ? "Copied" : "Copy employee prompt"}
          </button>
          <h3>Vendor test prompt</h3>
          <blockquote className="prompt">{vendorPrompt}</blockquote>
          <button
            className="button secondary"
            onClick={() => void copy(vendorPrompt, "vendor-prompt")}
          >
            <Copy size={15} />
            {copied === "vendor-prompt" ? "Copied" : "Copy vendor prompt"}
          </button>
          <div
            className="connection-divider"
            role="separator"
            aria-label="Or use a connector"
          >
            or
          </div>
          <div className="split">
            <h2>Claude, Codex &amp; MCP</h2>
            <Badge
              status={activity.length ? "activity_observed" : "not_verified"}
            />
          </div>
          <p>Remote Streamable HTTP endpoint</p>
          <div className="copy-field">
            <code>{context.mcp_endpoint}</code>
            <button
              className="button secondary small"
              onClick={() => void copy(context.mcp_endpoint, "endpoint")}
            >
              <Copy size={15} />
              {copied === "endpoint" ? "Copied" : "Copy"}
            </button>
          </div>
          <ol className="instructions">
            <li>
              Create a workspace or sign in. Each person connects using their
              own workspace account.
            </li>
            <li>
              In Claude, open Connectors and add a custom connector using this
              endpoint.
            </li>
            <li>
              Choose OAuth, then <strong>Register automatically</strong>. This
              server supports dynamic client registration and PKCE.
            </li>
            <li>
              Sign in to OnboardFlow and approve access for your existing
              organization role.
            </li>
            <li>
              Enable the connector in a chat. Ask for organization context, then
              run the Shiva prompt.
            </li>
          </ol>
          <a
            className="text-link"
            href="https://claude.com/docs/connectors/custom/add-unlisted"
            target="_blank"
            rel="noreferrer"
          >
            Official Claude connector instructions
          </a>
        </section>
        <aside>
          <section className="panel form-panel">
            <h2>Actual capabilities</h2>
            {Object.entries(context.capabilities).map(([name, status]) => (
              <div className="capability" key={name}>
                <span>{human(name)}</span>
                <Badge status={status} />
              </div>
            ))}
          </section>
        </aside>
      </div>
      <section className="panel form-panel">
        <h2>Organization MCP credentials</h2>
        <p>
          Tokens expire in 7 days and are shown once. OAuth is the recommended
          Claude connection. Header credentials depend on client support.
        </p>
        {context.actor.role === "owner" && (
          <button
            className="button secondary"
            onClick={async () => {
              setError("");
              try {
                const r = await api("tokens", {
                  method: "POST",
                  body: JSON.stringify({ label: "Reviewer MCP credential" }),
                });
                setCreated(r.token);
                await tokens.reload();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <KeyRound size={16} />
            Create short-lived credential
          </button>
        )}
        {created && (
          <div className="secret-once">
            <strong>
              Copy now. This credential will not be displayed again.
            </strong>
            <div className="copy-field">
              <input
                type="password"
                readOnly
                value={created}
                aria-label="New MCP token"
              />
              <button
                className="button secondary"
                onClick={() => void copy(created, "credential")}
              >
                {copied === "credential" ? "Copied" : "Copy token"}
              </button>
              <button
                className="button secondary"
                onClick={() => setCreated("")}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        {tokens.data?.map((t) => (
          <div className="record-row" key={t.id}>
            <div>
              <strong>{t.label}</strong>
              <p>Expires {timestamp(t.expires_at)}</p>
            </div>
            <Badge status={t.revoked_at ? "revoked" : "active"} />
            {!t.revoked_at && (
              <button
                className="button secondary small"
                onClick={async () => {
                  try {
                    await api("tokens/" + t.id, { method: "DELETE" });
                    await tokens.reload();
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Revoke
              </button>
            )}
          </div>
        ))}
      </section>
      <section className="panel form-panel">
        <h2>OAuth authorizations</h2>
        {connections.data?.length ? (
          connections.data.map((t) => (
            <div className="record-row" key={t.id}>
              <div>
                <strong>{t.name}</strong>
                <p>Issued {timestamp(t.created_at)}</p>
              </div>
              <Badge
                status={
                  t.revoked_at
                    ? "revoked"
                    : new Date(t.expires_at) < new Date()
                      ? "expired"
                      : "active"
                }
              />
              {!t.revoked_at && (
                <button
                  className="button secondary small"
                  onClick={async () => {
                    await api("oauth/connections/" + t.id, {
                      method: "DELETE",
                    });
                    await connections.reload();
                  }}
                >
                  Revoke
                </button>
              )}
            </div>
          ))
        ) : (
          <p>No OAuth grants recorded.</p>
        )}
      </section>
      <section className="panel form-panel">
        <h2>Recent authenticated MCP activity</h2>
        {activity.length ? (
          activity.slice(0, 12).map((e) => (
            <div className="record-row" key={e.id}>
              <strong>{e.metadata.tool}</strong>
              <span>{timestamp(e.created_at)}</span>
              <span className="fine">Client identity unverified</span>
            </div>
          ))
        ) : (
          <Empty title="No MCP tool calls recorded">
            Connect an authorized client and call get_organization_context to
            record real activity.
          </Empty>
        )}
        <h3>Troubleshooting</h3>
        <p>
          Use a public HTTPS origin, not localhost, for Claude’s hosted
          connector. If authentication fails, use automatic registration, verify
          the callback and resource audience, and confirm your organization
          membership is active. Private hosting gates must permit the OAuth
          discovery and MCP routes.
        </p>
      </section>
    </>
  );
}
export function SettingsPage({
  context,
  reload,
}: {
  context: Row;
  reload: () => Promise<void>;
}) {
  const [error, setError] = useState(""),
    [saved, setSaved] = useState(false),
    o = context.organization;
  return (
    <>
      <PageHeader
        title="Settings"
        description="Organization identity, working context and reviewer access."
      />
      <section className="panel form-panel">
        <h2>Organization profile</h2>
        <ErrorBox message={error} />
        {saved && (
          <p className="form-success" role="status">
            Organization profile saved.
          </p>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            try {
              await api("settings", {
                method: "PATCH",
                body: JSON.stringify(f),
              });
              setSaved(true);
              await reload();
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <div className="form-grid">
            <label>
              Organization name
              <input name="name" defaultValue={o.name} required />
            </label>
            <label>
              Company email domain
              <input
                name="email_domain"
                defaultValue={o.email_domain}
                required
              />
            </label>
            <label className="span-two">
              Registered address
              <textarea name="address" defaultValue={o.address} />
            </label>
          </div>
          <button
            className="button primary"
            disabled={context.actor.role !== "owner"}
          >
            Save organization
          </button>
        </form>
      </section>
      <section className="panel form-panel">
        <h2>Working context</h2>
        <dl className="facts">
          <dt>Currency</dt>
          <dd>{o.currency}</dd>
          <dt>Locations</dt>
          <dd>{o.settings.work_locations?.join(", ")}</dd>
          <dt>Working hours</dt>
          <dd>{o.settings.working_hours}</dd>
          <dt>Timezone</dt>
          <dd>{o.settings.timezone}</dd>
          <dt>Your role</dt>
          <dd>{human(context.actor.role)}</dd>
        </dl>
        <h3>Departments and approved managers</h3>
        {context.departments.map((d: Row) => (
          <div className="record-row" key={d.id}>
            <strong>{d.name}</strong>
            <span>
              {context.managers
                .filter((m: Row) => m.department_id === d.id)
                .map((m: Row) => m.full_name)
                .join(", ") || "No active manager"}
            </span>
          </div>
        ))}
        <p className="fine">
          This workspace uses synthetic data. Organization member provisioning
          is restricted to the database operator; public self-registration is
          disabled.
        </p>
      </section>
    </>
  );
}
