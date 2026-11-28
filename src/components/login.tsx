"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Layers3, ShieldCheck, ArrowLeft } from "lucide-react";
import { api, ErrorBox, Busy, type Row } from "./common";
export function Login() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <div className="brand">
          <Layers3 />
          OnboardFlow
        </div>
        <div>
          <h1>
            One prompt.
            <br />
            Complete onboarding.
          </h1>
          <p>
            Turn a selected candidate or supplier into real records, reserved
            assets and a ready-to-use portal.
          </p>
          <div className="auth-proof">
            <ShieldCheck />
            <span>Organization policy governs every operation.</span>
          </div>
        </div>
        <p className="auth-footer">
          Employee & vendor onboarding · BrightWave demo
        </p>
      </section>
      <section className="auth-form">
        <div>
          <h2>Welcome back</h2>
          <p className="text-muted">Sign in to your organization workspace.</p>
          <ErrorBox message={error} />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              const f = new FormData(e.currentTarget);
              try {
                await api("auth/login", {
                  method: "POST",
                  body: JSON.stringify({
                    email: String(f.get("email") || "").trim(),
                    password: f.get("password"),
                  }),
                });
                const next = new URLSearchParams(window.location.search).get(
                  "next",
                );
                const destination = new URL(
                  next || "/app",
                  window.location.origin,
                );
                const permitted =
                  destination.origin === window.location.origin &&
                  (destination.pathname === "/app" ||
                    destination.pathname.startsWith("/app/") ||
                    destination.pathname === "/connect");
                window.location.assign(
                  permitted
                    ? destination.pathname +
                        destination.search +
                        destination.hash
                    : "/app",
                );
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
                placeholder="you@company.com"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            <button className="button primary full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <p className="fine">
            Local demo credentials are generated during database seeding. See
            the README for reviewer access.
          </p>
          <a href="/portal" className="text-link">
            Have an employee or vendor invitation?
          </a>
        </div>
      </section>
    </main>
  );
}
export function Connect() {
  const search = useSearchParams(),
    [request, setRequest] = useState<Row | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const body = Object.fromEntries(search.entries());
  useEffect(() => {
    api("oauth/request", { method: "POST", body: JSON.stringify(body) })
      .then(setRequest)
      .catch((e) => setError(e.message));
  }, [search]);
  return (
    <main className="consent">
      <div className="brand">
        <Layers3 />
        OnboardFlow
      </div>
      <h1>Connect your organization</h1>
      <ErrorBox message={error} />
      {!request && !error ? (
        <Busy />
      ) : (
        request && (
          <>
            <p>
              <strong>{request.client_name}</strong> is requesting access to
              OnboardFlow.
            </p>
            <dl className="facts">
              <dt>Permissions</dt>
              <dd>
                Your existing organization role, including its permitted
                onboarding operations
              </dd>
              <dt>Callback</dt>
              <dd className="break">{request.redirect_uri}</dd>
              <dt>Scope</dt>
              <dd>onboardflow</dd>
            </dl>
            <p>
              Only approve if you started this connection. The client can read
              business records and execute operations allowed by your role.
            </p>
            <div className="actions">
              <a href="/app/integrations" className="button secondary">
                <ArrowLeft size={16} />
                Cancel
              </a>
              <button
                className="button primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const r = await api("oauth/consent", {
                      method: "POST",
                      body: JSON.stringify(body),
                    });
                    window.location.assign(r.redirect);
                  } catch (e) {
                    setError((e as Error).message);
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Connecting…" : "Approve connection"}
              </button>
            </div>
          </>
        )
      )}
    </main>
  );
}
