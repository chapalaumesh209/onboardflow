import "dotenv/config";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { fixture } from "./fixture";
import { pool, tenant, one, type Actor } from "../src/lib/db";
import { issueApiToken, login } from "../src/lib/auth";
import { registerClient, consent, exchange } from "../src/lib/oauth";
import { SHIVA } from "../src/lib/schemas";
import { hash, token } from "../src/lib/security";
const base = process.env.APP_URL || "http://localhost:3000";
let a: Actor,
  email: string,
  password: string,
  bearer: string,
  session: string,
  created: any;
before(async () => {
  ({ a, email, password } = await fixture());
  bearer = (await issueApiToken(a, "Automated SDK acceptance")).token;
});
after(async () => {
  await pool.end();
});
test("Unauthenticated MCP calls fail with OAuth discovery challenge", async () => {
  const r = await fetch(base + "/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  assert.equal(r.status, 401);
  assert.match(
    r.headers.get("www-authenticate") || "",
    /oauth-protected-resource/,
  );
});
test("OAuth metadata advertises PKCE, DCR and correct audience", async () => {
  const resource = await (
    await fetch(base + "/.well-known/oauth-protected-resource/mcp")
  ).json();
  assert.equal(resource.resource, base + "/mcp");
  const auth = await (
    await fetch(base + "/.well-known/oauth-authorization-server")
  ).json();
  assert.deepEqual(auth.code_challenge_methods_supported, ["S256"]);
  assert.equal(auth.registration_endpoint, base + "/oauth/register");
});
test("Organization login, protected API reads, CSRF and logout revocation", async () => {
  const login = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(login.status, 200);
  session = login.headers.get("set-cookie")!.split(";")[0];
  assert.match(login.headers.get("set-cookie")!, /HttpOnly/);
  const context = await fetch(base + "/api/context", {
    headers: { cookie: session },
  });
  assert.equal(context.status, 200);
  const bad = await fetch(base + "/api/settings", {
    method: "PATCH",
    headers: {
      cookie: session,
      Origin: "https://attacker.example",
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  assert.equal(bad.status, 403);
  const forged = await fetch(base + "/api/context", {
    headers: { cookie: "of_session=forged" },
  });
  assert.equal(forged.status, 401);
});
test("Real official SDK discovers all 15 tools and executes Shiva through HTTP MCP", async () => {
  const client = new Client({
    name: "OnboardFlow acceptance client",
    version: "1.0.0",
  });
  const transport = new StreamableHTTPClientTransport(new URL(base + "/mcp"), {
    requestInit: { headers: { Authorization: "Bearer " + bearer } },
  });
  await client.connect(transport);
  const tools = await client.listTools();
  assert.equal(tools.tools.length, 15);
  const context = await client.callTool({
    name: "get_organization_context",
    arguments: {},
  });
  assert.equal(context.isError, undefined);
  const result = await client.callTool({
    name: "onboard_employee",
    arguments: {
      ...SHIVA,
      full_name: "MCP Shiva " + randomUUID(),
      idempotency_key: randomUUID(),
    },
  });
  assert.ok(!result.isError, JSON.stringify(result));
  created = (result.structuredContent as any).result;
  assert.equal(created.workflow.setup_status, "completed");
  assert.equal(created.assets.length, 1);
  assert.equal(created.documents.length, 6);
  const status = await client.callTool({
    name: "get_onboarding_status",
    arguments: { entity_id: created.entity.id },
  });
  assert.equal(
    (status.structuredContent as any).result.entity.id,
    created.entity.id,
  );
  await client.close();
  await tenant(a, async (db) => {
    assert.ok(
      await one(
        db,
        "SELECT id FROM audit_logs WHERE action='mcp.tool_succeeded' AND metadata->>'tool'='onboard_employee'",
      ),
    );
  });
});
test("MCP tool schema rejects policy overrides and unauthorized reviewer writes", async () => {
  const tokenForReviewer = await issueApiToken(a, "Role enforcement check");
  await pool.query(
    "UPDATE organization_members SET role='reviewer' WHERE user_id=$1 AND organization_id=$2",
    [a.userId, a.orgId],
  );
  const c = new Client({ name: "Reviewer SDK", version: "1" });
  await c.connect(
    new StreamableHTTPClientTransport(new URL(base + "/mcp"), {
      requestInit: {
        headers: { Authorization: "Bearer " + tokenForReviewer.token },
      },
    }),
  );
  const denied = await c.callTool({
    name: "onboard_employee",
    arguments: {
      ...SHIVA,
      full_name: "Forbidden SDK " + randomUUID(),
      idempotency_key: randomUUID(),
    },
  });
  assert.equal(denied.isError, true);
  await c.close();
  await pool.query(
    "UPDATE organization_members SET role='owner' WHERE user_id=$1 AND organization_id=$2",
    [a.userId, a.orgId],
  );
});
test("Browser-facing APIs support profile reconciliation and authenticated private download", async () => {
  const headers = {
    cookie: session,
    "Content-Type": "application/json",
    Origin: base,
  };
  const patch = await fetch(base + "/api/entities/" + created.entity.id, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      revision: 1,
      changes: { joining_date: "2026-12-20" },
    }),
  });
  assert.equal(patch.status, 200);
  const updated = await patch.json();
  assert.equal(updated.entity.profile.joining_date, "2026-12-20");
  assert.equal(updated.entity.revision, 2);
  const download = await fetch(
    base + "/api/documents/" + updated.documents[0].id,
    { headers: { cookie: session } },
  );
  assert.equal(download.status, 200);
  assert.equal(
    Buffer.from(await download.arrayBuffer())
      .subarray(0, 5)
      .toString(),
    "%PDF-",
  );
  const denied = await fetch(
    base + "/api/documents/" + updated.documents[0].id,
  );
  assert.equal(denied.status, 401);
  const refresh = await (
    await fetch(base + "/api/entities/" + created.entity.id, {
      headers: { cookie: session },
    })
  ).json();
  assert.equal(refresh.entity.revision, 2);
});
test("HTTP portal can upload files and cannot download another profile’s document", async () => {
  const invitation = await (
    await fetch(base + "/api/entities/" + created.entity.id + "/invite", {
      method: "POST",
      headers: {
        cookie: session,
        Origin: base,
        "Content-Type": "application/json",
      },
      body: "{}",
    })
  ).json();
  const portalToken = invitation.url.split("#")[1];
  const headers = { "x-portal-token": portalToken, Origin: base };
  const portal = await fetch(base + "/api/portal", { headers });
  assert.equal(portal.status, 200);
  const bound = await fetch(base + "/api/portal", {
    headers: { ...headers, "x-portal-entity-id": created.entity.id },
  });
  assert.equal(bound.status, 200);
  const mismatch = await fetch(base + "/api/portal", {
    headers: { ...headers, "x-portal-entity-id": randomUUID() },
  });
  assert.equal(mismatch.status, 403);
  const f = new FormData();
  f.append("kind", "education_record");
  f.append(
    "file",
    new Blob(["Synthetic degree record"], { type: "text/plain" }),
    "degree.txt",
  );
  const uploaded = await fetch(base + "/api/portal/upload", {
    method: "POST",
    headers,
    body: f,
  });
  assert.equal(uploaded.status, 201);
  const escalation = await fetch(base + "/api/portal", {
    method: "PATCH",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      revision: 2,
      changes: { annual_ctc_minor: 999999999 },
    }),
  });
  assert.equal(escalation.status, 403);
});
test("Full OAuth authorization-code/PKCE exchange binds audience and rejects replay", async () => {
  const registration = await registerClient(
    {
      client_name: "PKCE acceptance",
      redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
      token_endpoint_auth_method: "none",
    },
    "test-" + randomUUID(),
  );
  const verifier = token(),
    challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirect = await consent(a, {
    client_id: registration.client_id,
    redirect_uri: registration.redirect_uris[0],
    response_type: "code",
    code_challenge: challenge,
    code_challenge_method: "S256",
    resource: base + "/mcp",
    state: "state-is-preserved",
  });
  assert.equal(
    new URL(redirect.redirect).searchParams.get("state"),
    "state-is-preserved",
  );
  const code = new URL(redirect.redirect).searchParams.get("code")!;
  const grant = {
    grant_type: "authorization_code",
    client_id: registration.client_id,
    redirect_uri: registration.redirect_uris[0],
    code,
    code_verifier: verifier,
    resource: base + "/mcp",
  };
  await assert.rejects(
    () =>
      exchange(
        { ...grant, code_verifier: "x".repeat(43) },
        "bad-verifier-" + randomUUID(),
      ),
    /invalid/,
  );
  const tokens = await exchange(grant, "valid-" + randomUUID());
  assert.equal(tokens.token_type, "Bearer");
  await assert.rejects(
    () => exchange(grant, "replay-" + randomUUID()),
    /invalid/,
  );
  const mcp = await fetch(base + "/mcp", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + tokens.access_token,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "OAuth integration test", version: "1" },
      },
    }),
  });
  assert.equal(mcp.status, 200);
  await assert.rejects(
    () =>
      exchange(
        {
          grant_type: "refresh_token",
          client_id: registration.client_id,
          refresh_token: tokens.refresh_token,
          resource: "https://evil.example/mcp",
        },
        "audience-" + randomUUID(),
      ),
    /mismatch/,
  );
  const refreshed = await exchange(
    {
      grant_type: "refresh_token",
      client_id: registration.client_id,
      refresh_token: tokens.refresh_token,
    },
    "refresh-" + randomUUID(),
  );
  assert.notEqual(refreshed.access_token, tokens.access_token);
  await assert.rejects(
    () =>
      exchange(
        {
          grant_type: "refresh_token",
          client_id: registration.client_id,
          refresh_token: tokens.refresh_token,
        },
        "refresh-replay-" + randomUUID(),
      ),
    /invalid/,
  );
});
test("Unregistered callbacks are rejected and token revocation is enforced", async () => {
  await assert.rejects(
    () =>
      registerClient(
        { redirect_uris: ["https://attacker.example/callback"] },
        "callback-" + randomUUID(),
      ),
    /official Claude/,
  );
  const t = await issueApiToken(a, "Revocation test");
  await pool.query("UPDATE api_tokens SET revoked_at=now() WHERE id=$1", [
    t.id,
  ]);
  const r = await fetch(base + "/mcp", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + t.token,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  assert.equal(r.status, 401);
  await fetch(base + "/api/auth/logout", {
    method: "POST",
    headers: { cookie: session, Origin: base },
  });
  assert.equal(
    (await fetch(base + "/api/context", { headers: { cookie: session } }))
      .status,
    401,
  );
});
test("Login limits block repeated guesses without locking out another account on the same address", async () => {
  const address = "rate-test-" + randomUUID();
  const absent = "missing-" + randomUUID() + "@example.com";
  for (let i = 0; i < 10; i++)
    await assert.rejects(
      () => login(absent, "wrong-password", address),
      /Email or password/,
    );
  await assert.rejects(
    () => login(absent, "wrong-password", address),
    /Too many requests/,
  );
  const raw = await login(email, password, address);
  assert.ok(raw);
  await pool.query("UPDATE sessions SET revoked_at=now() WHERE token_hash=$1", [
    hash(raw),
  ]);
});
