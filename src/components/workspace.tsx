"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Layers3,
  LayoutDashboard,
  Users,
  Building2,
  Workflow,
  Files,
  Laptop,
  KeyRound,
  Wallet,
  CalendarDays,
  Bell,
  ShieldCheck,
  Plug,
  ScrollText,
  Settings,
  ChevronDown,
  LogOut,
  Plus,
  Search,
  CheckCircle2,
  Clock3,
  MoreHorizontal,
  PanelLeftClose,
} from "lucide-react";
import {
  api,
  useApi,
  Busy,
  ErrorBox,
  Badge,
  Empty,
  Progress,
  timestamp,
  human,
  type Row,
  Refresh,
} from "./common";
import { CreateForm, Detail } from "./profiles";
import { ModulePage, Integrations, Policies, SettingsPage } from "./modules";
const items = [
  ["", "Overview", LayoutDashboard],
  ["employees", "Employees", Users],
  ["vendors", "Vendors", Building2],
  ["workflows", "Workflows", Workflow],
  ["documents", "Documents", Files],
  ["assets", "Asset management", Laptop],
  ["access", "Access management", KeyRound],
  ["payroll", "Payroll setup", Wallet],
  ["calendar", "Calendar", CalendarDays],
  ["notifications", "Notifications", Bell],
  ["policies", "Organization policies", ShieldCheck],
  ["integrations", "Integrations", Plug],
  ["audit", "Audit logs", ScrollText],
  ["settings", "Settings", Settings],
] as const;
const employeeSectionModules = new Set([
  "documents",
  "assets",
  "access",
  "payroll",
  "calendar",
  "notifications",
]);
const navigationItems = items.filter(
  ([slug]) => !employeeSectionModules.has(slug),
);
export function Workspace({ path }: { path: string[] }) {
  const context = useApi<Row>("context"),
    [collapsed, setCollapsed] = useState(false);
  const section = path[0] || "";
  const title = items.find((i) => i[0] === section)?.[1] || "Workspace";
  return (
    <div className={"workspace " + (collapsed ? "compact" : "")}>
      <a href="#main" className="skip">
        Skip to main content
      </a>
      <aside className="sidebar">
        <Link href="/app" className="brand">
          <Layers3 size={26} />
          <span>OnboardFlow</span>
        </Link>
        <div className="org-switch">
          <span className="org-avatar">BW</span>
          <span>
            <strong>BrightWave</strong>
            <small>Technologies · Demo</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <nav aria-label="Main navigation">
          {navigationItems.map(([slug, name, Icon]) => (
            <Link
              key={slug}
              href={"/app" + (slug ? "/" + slug : "")}
              className={
                (section === slug ? "selected " : "") +
                (slug === "policies" ? "nav-divider" : "")
              }
              aria-current={section === slug ? "page" : undefined}
            >
              <Icon size={18} />
              <span>{name}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="avatar">BW</span>
          <span>
            <strong>Organization workspace</strong>
            <small>
              {context.data
                ? human(context.data.actor.role)
                : "Authentication required"}
            </small>
          </span>
          <button
            className="icon-button"
            aria-label="Sign out"
            onClick={async () => {
              await api("auth/logout", { method: "POST" });
              window.location.assign("/login");
            }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button"
              aria-label="Toggle sidebar"
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeftClose size={18} />
            </button>
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <span className="synthetic-label">Synthetic demo data</span>
            <Link
              href="/app/settings"
              className="avatar"
              aria-label="Organization settings"
            >
              BW
            </Link>
          </div>
        </header>
        <main id="main" className="main">
          <ErrorBox message={context.error} />
          {context.loading ? (
            <Busy />
          ) : context.data ? (
            <>
              {section === "employees" || section === "vendors" ? (
                path[1] === "new" ? (
                  <CreateForm
                    type={section === "employees" ? "employee" : "vendor"}
                    context={context.data}
                  />
                ) : path[1] ? (
                  <Detail id={path[1]} context={context.data} />
                ) : (
                  <EntityList
                    type={section === "employees" ? "employee" : "vendor"}
                  />
                )
              ) : section === "integrations" ? (
                <Integrations context={context.data} />
              ) : section === "policies" ? (
                <Policies context={context.data} />
              ) : section === "settings" ? (
                <SettingsPage context={context.data} reload={context.reload} />
              ) : section ? (
                <ModulePage module={section} title={title} />
              ) : (
                <Overview />
              )}
            </>
          ) : null}
        </main>
        <footer className="workspace-footer">
          OnboardFlow · Deterministic operations, backed by policy.
          <span>Internal services only</span>
        </footer>
      </div>
    </div>
  );
}
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
function Overview() {
  const state = useApi<Row>("overview"),
    list = useApi<Row[]>("entities");
  if (state.loading) return <Busy />;
  const d = state.data,
    m = d?.metrics;
  return (
    <>
      <PageHeader
        title="Overview"
        description="Every onboarding, from first instruction to final formality."
      >
        <Link href="/app/vendors/new" className="button secondary">
          <Building2 size={16} />
          Onboard vendor
        </Link>
        <Link href="/app/employees/new" className="button primary">
          <Plus size={17} />
          Onboard employee
        </Link>
      </PageHeader>
      <ErrorBox message={state.error} />
      {d && (
        <>
          <div className="metric-grid">
            {[
              ["Employees", m.employees, Users, "Persistent employee profiles"],
              [
                "Active onboardings",
                m.ongoing,
                Workflow,
                "Setup and formalities in progress",
              ],
              [
                "Automated setups ready",
                m.setups_completed,
                CheckCircle2,
                "Eligible internal setup completed",
              ],
              [
                "Available assets",
                m.available_assets,
                Laptop,
                "Ready for a policy-based reservation",
              ],
            ].map(([label, value, Icon, note]) => {
              const I = Icon as typeof Users;
              return (
                <div className="metric" key={String(label)}>
                  <div>
                    <span>{String(label)}</span>
                    <I size={18} />
                  </div>
                  <strong>{String(value)}</strong>
                  <small>{String(note)}</small>
                </div>
              );
            })}
          </div>
          <div className="overview-columns">
            <div className="primary-column">
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h2>Recent onboardings</h2>
                    <p>Real records. Live execution state.</p>
                  </div>
                  <Link href="/app/workflows" className="text-link">
                    View workflows
                  </Link>
                </div>
                <EntityTable rows={(list.data || []).slice(0, 6)} />
              </section>
              <section className="panel">
                <div className="panel-title">
                  <h2>Execution overview</h2>
                  <span className="fine">
                    Calculated from stored operations
                  </span>
                </div>
                <div className="execution-summary">
                  <div>
                    <strong>{m.operations}</strong>
                    <span>Operations completed</span>
                  </div>
                  <div>
                    <strong>{m.blocked}</strong>
                    <span>Blocked or failed steps</span>
                  </div>
                  <div>
                    <strong>{m.active_vendors}</strong>
                    <span>Active vendors</span>
                  </div>
                  <div>
                    <strong>
                      {m.average_completion_seconds == null
                        ? "—"
                        : m.average_completion_seconds + "s"}
                    </strong>
                    <span>Average completed workflow</span>
                  </div>
                </div>
                {d.breakdown.length > 0 ? (
                  <div className="breakdown">
                    {d.breakdown.map((r: Row) => (
                      <div key={r.entity_type + r.status}>
                        <span>
                          {human(r.entity_type)} · {human(r.status)}
                        </span>
                        <strong>{r.count}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted-pad">No workflow activity yet.</p>
                )}
              </section>
              <section className="demo-banner">
                <div className="demo-symbol">
                  <Workflow size={26} />
                </div>
                <div>
                  <h2>Start with Shiva’s onboarding</h2>
                  <p>
                    Create the flagship Product Engineer demo with approved
                    compensation, an eligible laptop and his own portal.
                  </p>
                </div>
                <Link
                  href="/app/employees/new?demo=shiva"
                  className="button secondary"
                >
                  Open demo form
                </Link>
              </section>
            </div>
            <aside className="secondary-column">
              <section className="panel">
                <div className="panel-title">
                  <h2>Execution feed</h2>
                  <Refresh
                    onClick={() => {
                      void state.reload();
                      void list.reload();
                    }}
                  />
                </div>
                {d.feed.length ? (
                  <div className="feed">
                    {d.feed.map((event: Row) => (
                      <div className="feed-item" key={event.id}>
                        <span
                          className={
                            "feed-icon " +
                            (event.status === "completed" ? "good" : "warn")
                          }
                        >
                          {event.status === "completed" ? (
                            <CheckCircle2 size={15} />
                          ) : (
                            <Clock3 size={15} />
                          )}
                        </span>
                        <div>
                          <Link
                            href={`/app/${event.type === "employee" ? "employees" : "vendors"}/${event.result?.entity_id || event.entity_id || list.data?.find((x) => x.code === event.code)?.id || ""}`}
                          >
                            <strong>{event.name}</strong>
                          </Link>
                          <p>{event.message}</p>
                          <time>{timestamp(event.created_at)}</time>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Empty title="Ready to execute">
                    Start an onboarding to see its real operation results here.
                  </Empty>
                )}
                <div className="feed-history">
                  <Link href="/app/workflows">View all execution history</Link>
                </div>
              </section>
              <section className="panel connection-panel">
                <Plug size={22} />
                <h2>Bring your own Claude</h2>
                <p>
                  Your AI understands the request. OnboardFlow executes the
                  approved operations.
                </p>
                <Link
                  href="/app/integrations"
                  className="button secondary full"
                >
                  Configure MCP connection
                </Link>
                <small>
                  Connection requires authentication and verification.
                </small>
              </section>
            </aside>
          </div>
        </>
      )}
    </>
  );
}
function EntityList({ type }: { type: "employee" | "vendor" }) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all");
  const state = useApi<Row[]>("entities?type=" + type);
  const rows = (state.data || []).filter(
    (e) =>
      (
        e.name +
        " " +
        e.code +
        " " +
        (e.profile.designation || e.profile.category)
      )
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "all" || (e.workflow_status || e.status) === filter),
  );
  return (
    <>
      <PageHeader
        title={type === "employee" ? "Employees" : "Vendors"}
        description={
          type === "employee"
            ? "Profiles, internal setup and employee formalities in one place."
            : "Registration, evidence, commercial reviews and activation."
        }
      >
        <Link
          href={`/app/${type === "employee" ? "employees" : "vendors"}/new`}
          className="button primary"
        >
          <Plus size={17} />
          Onboard {type}
        </Link>
      </PageHeader>
      <section className="panel">
        <div className="table-toolbar">
          <div className="tabs" role="group" aria-label="Status filter">
            {[
              ["all", "All profiles"],
              ["waiting_for_information", "Needs information"],
              ["active", "Active"],
              ["completed", "Completed"],
            ].map(([key, label]) => (
              <button
                key={key}
                className={filter === key ? "active" : ""}
                onClick={() => setFilter(key)}
              >
                {label}
                {key === "all" && <span>{state.data?.length || 0}</span>}
              </button>
            ))}
          </div>
          <Refresh onClick={() => void state.reload()} />
        </div>
        <div className="search-row">
          <label className="search">
            <Search size={17} />
            <input
              aria-label={`Search ${type}s`}
              placeholder={`Search by name, ID or ${type === "employee" ? "role" : "category"}`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <span className="fine">{rows.length} profiles</span>
        </div>
        <ErrorBox message={state.error} />
        {state.loading ? <Busy /> : <EntityTable rows={rows} />}
      </section>
    </>
  );
}
export function EntityTable({ rows }: { rows: Row[] }) {
  return rows.length ? (
    <div className="table-scroll">
      <table className="entity-table">
        <thead>
          <tr>
            <th>Profile</th>
            <th>Role / category</th>
            <th>Setup progress</th>
            <th>Status</th>
            <th>Source</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td>
                <Link
                  className="profile-cell"
                  href={`/app/${e.type === "employee" ? "employees" : "vendors"}/${e.id}`}
                >
                  <span
                    className={
                      "initials " + (e.type === "vendor" ? "vendor" : "")
                    }
                  >
                    {e.name
                      .split(" ")
                      .map((s: string) => s[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                  <span>
                    <strong>{e.name}</strong>
                    <small>{e.code}</small>
                  </span>
                </Link>
              </td>
              <td>
                {e.profile.designation || e.profile.category}
                <small className="cell-secondary">
                  {e.profile.location || e.type}
                </small>
              </td>
              <td>
                <Progress
                  value={e.progress || (e.status === "active" ? 100 : 0)}
                />
              </td>
              <td>
                <Badge status={e.workflow_status || e.status} />
              </td>
              <td>
                <span className="source-label">{human(e.source)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty title="No matching profiles">
      Create an onboarding or change your filters.
    </Empty>
  );
}
