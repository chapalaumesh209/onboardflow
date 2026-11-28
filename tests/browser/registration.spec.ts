import { test, expect } from "./fixtures";
import { randomUUID } from "node:crypto";

// Each run has its own simulated client address so persisted signup throttles
// from earlier local runs do not consume this run's allowance.
test.use({
  extraHTTPHeaders: { "x-forwarded-for": `browser-signup-${randomUUID()}` },
});

test("A visitor can register, retain the workspace after refresh, and sign back in", async ({
  page,
}) => {
  const email = `browser-signup-${randomUUID()}@example.com`;
  const password = "Synthetic-Browser-Workspace-2026!";
  await page.goto("/login");
  await page.getByRole("link", { name: "Create your workspace" }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await page
    .getByLabel("Workspace name")
    .fill("Browser registration workspace");
  await page.getByLabel("Your name").fill("Browser Test Owner");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Create workspace", exact: true })
    .click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
  const organizationId = await page.evaluate(
    async () => (await (await fetch("/api/context")).json()).organization.id,
  );
  await page.reload();
  expect(
    await page.evaluate(
      async () => (await (await fetch("/api/context")).json()).organization.id,
    ),
  ).toBe(organizationId);
  await page.evaluate(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
  });
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/app$/);
  expect(
    await page.evaluate(
      async () => (await (await fetch("/api/context")).json()).organization.id,
    ),
  ).toBe(organizationId);
});

test("The OAuth consent destination survives login-to-registration navigation", async ({
  page,
}) => {
  const next = "/connect?client_id=synthetic-browser-return-check";
  await page.goto("/login?next=" + encodeURIComponent(next));
  await page.getByRole("link", { name: "Create your workspace" }).click();
  await page.getByLabel("Workspace name").fill("Consent return workspace");
  await page.getByLabel("Your name").fill("Consent Test Owner");
  await page
    .getByLabel("Email address")
    .fill(`consent-${randomUUID()}@example.com`);
  await page
    .getByLabel("Password", { exact: true })
    .fill("Synthetic-Consent-Password-2026!");
  await page
    .getByRole("button", { name: "Create workspace", exact: true })
    .click();
  await expect(page).toHaveURL(
    new RegExp("/connect\\?client_id=synthetic-browser-return-check$"),
  );
  await expect(
    page.getByRole("heading", { name: "Connect your organization" }),
  ).toBeVisible();
});
