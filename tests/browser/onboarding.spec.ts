import { test, expect, type Page } from "./fixtures";
import { mkdir } from "node:fs/promises";
import { fixture } from "../fixture";
const name = "Browser Shiva " + Date.now();
let employeeId = "",
  vendorId = "",
  portalUrl = "",
  email = "",
  password = "";
test.beforeAll(async () => {
  const f = await fixture();
  email = f.email;
  password = f.password;
});
async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
}
test.describe.serial("Flagship browser acceptance", () => {
  test("fresh-session login, create employee and inspect persisted outputs", async ({
    page,
  }) => {
    await login(page);
    await page
      .getByRole("link", { name: "Onboard employee", exact: true })
      .click();
    await page.getByRole("button", { name: "Load Shiva demo" }).click();
    await page.getByLabel("Full name").fill(name);
    await page
      .getByRole("button", { name: "Create & execute onboarding" })
      .click();
    await expect(
      page.getByRole("heading", { name: name + " is ready for the next step" }),
    ).toBeVisible();
    portalUrl =
      (await page
        .getByRole("link", { name: "Open portal", exact: true })
        .getAttribute("href")) || "";
    await page.getByRole("link", { name: "Open employee profile" }).click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await page.waitForURL(/\/app\/employees\/[a-f0-9-]{36}$/);
    employeeId = page.url().split("/").pop()!;
    expect(portalUrl).toContain(`/portal/employees/${employeeId}/`);
    await page.getByRole("button", { name: "Execution", exact: true }).click();
    await expect(
      page.getByText("Payroll Setup", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Generate Documents", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Documents", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Document library" }),
    ).toBeVisible();
    expect(
      await page.getByRole("button", { name: "Download", exact: true }).count(),
    ).toBe(6);
  });
  test("human edit previews consequences and reconciles joining date; refresh preserves the change", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/app/employees/" + employeeId);
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await page.getByLabel("Joining date").fill("2026-12-20");
    await page.getByRole("button", { name: "Preview changes" }).click();
    await expect(
      page.getByRole("heading", {
        name: "These operations will be reconciled",
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save and reconcile" }).click();
    await expect(page.getByText("Revision 2.", { exact: false })).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.getByLabel("Joining date")).toHaveValue("2026-12-20");
    await page.getByRole("button", { name: "Documents", exact: true }).click();
    await expect(page.getByText("v2", { exact: true }).first()).toBeVisible();
  });
  test("employee portal works in a fresh session without an organization login", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const p = await context.newPage();
    await p.goto(portalUrl);
    await expect(
      p.getByRole("heading", { name: "Welcome, " + name + "." }),
    ).toBeVisible();
    await p.getByRole("button", { name: "Information", exact: true }).click();
    await p.getByLabel("Personal email").fill("browser-shiva@example.com");
    await p.getByLabel("Phone number").fill("+919000000123");
    await p.getByRole("button", { name: "Save and reconcile" }).click();
    await expect(p.getByText("Revision 3.", { exact: false })).toBeVisible();
    await p.goto(
      new URL(portalUrl).origin + "/portal" + new URL(portalUrl).hash,
    );
    await expect(p).toHaveURL(
      new URL(portalUrl).origin + new URL(portalUrl).pathname,
    );
    await p.reload();
    await expect(
      p.getByRole("heading", { name: "Welcome, " + name + "." }),
    ).toBeVisible();
    await p.getByRole("button", { name: "Workspaces", exact: true }).click();
    await p.getByRole("button", { name: "Open workspace" }).first().click();
    await expect(p.locator(".workspace-resource")).toBeVisible();
    await context.close();
  });
  test("all visible modules render real data; desktop and mobile captures have no page overflow", async ({
    page,
  }) => {
    await login(page);
    for (const [path, heading] of [
      ["employees", "Employees"],
      ["vendors", "Vendors"],
      ["workflows", "Workflows"],
      ["documents", "Documents"],
      ["assets", "Asset management"],
      ["access", "Access management"],
      ["payroll", "Payroll setup"],
      ["calendar", "Calendar"],
      ["notifications", "Notifications"],
      ["policies", "Organization policies"],
      ["integrations", "Integrations"],
      ["audit", "Audit logs"],
      ["settings", "Settings"],
    ]) {
      await page.goto("/app/" + path);
      await expect(
        page.getByRole("heading", { name: heading, exact: true }),
      ).toBeVisible();
      await expect(page.locator(".notice.error")).toHaveCount(0);
    }
    await mkdir(".impeccable/review", { recursive: true });
    await page.goto("/app");
    await expect(
      page.getByRole("heading", { name: "Overview", exact: true }),
    ).toBeVisible();
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    await page.screenshot({
      path: ".impeccable/review/desktop.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      page.getByRole("heading", { name: "Overview", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: ".impeccable/review/mobile.png",
      fullPage: true,
    });
  });
  test("synthetic vendor UI creates registration, masked bank information and pending review workflow", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/app/vendors/new");
    await page
      .getByRole("button", { name: "Load synthetic vendor demo" })
      .click();
    await page
      .getByRole("button", { name: "Create & execute onboarding" })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Sri Lakshmi Technologies is ready for the next step",
      }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Open vendor profile" }).click();
    await page.waitForURL(/\/app\/vendors\/[a-f0-9-]{36}$/);
    vendorId = new URL(page.url()).pathname.split("/").at(-1)!;
    await expect(page.getByText("•••• 0001", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Reviews", exact: true }).click();
    await page
      .getByLabel("Review evidence / reference")
      .fill("Synthetic bank proof reviewed by authorized demo owner.");
    await page
      .getByRole("button", { name: "Record review and evaluate activation" })
      .click();
    await expect(page.getByText("Bank Review", { exact: true })).toBeVisible();
  });
  test("Personal portals preserve identity, separate cached sessions and reject a mismatched invitation", async ({
    page,
    browser,
  }) => {
    await login(page);
    const origin = new URL(page.url()).origin;
    const issue = async (id: string) => {
      const r = await page.request.post(`/api/entities/${id}/invite`, {
        headers: { Origin: origin },
        data: {},
      });
      expect(r.status()).toBe(200);
      return (await r.json()).url as string;
    };
    const employeeInvite = new URL(await issue(employeeId));
    const vendorInvite = new URL(await issue(vendorId));
    const client = await browser.newContext();
    const p = await client.newPage();
    try {
      await p.goto(employeeInvite.href);
      await expect(
        p.getByRole("heading", { name: "Welcome, " + name + ".", exact: true }),
      ).toBeVisible();
      await expect(p).toHaveURL(origin + employeeInvite.pathname);
      await p.goto(vendorInvite.href);
      await expect(
        p.getByRole("heading", {
          name: "Welcome, Sri Lakshmi Technologies.",
          exact: true,
        }),
      ).toBeVisible();
      await expect(p).toHaveURL(origin + vendorInvite.pathname);
      await p.goto(origin + employeeInvite.pathname);
      await expect(
        p.getByRole("heading", { name: "Welcome, " + name + ".", exact: true }),
      ).toBeVisible();
      await p.goto(origin + employeeInvite.pathname + vendorInvite.hash);
      await expect(
        p
          .getByRole("alert")
          .filter({ hasText: "This invitation does not match this portal." }),
      ).toBeVisible();
      await expect(p.getByRole("heading", { name: /Welcome,/ })).toHaveCount(0);
      await p.reload();
      await expect(
        p.getByRole("heading", { name: "Welcome, " + name + ".", exact: true }),
      ).toBeVisible();
      await p.getByRole("button", { name: "Sign out", exact: true }).click();
      await p.goto(origin + employeeInvite.pathname);
      await expect(
        p.getByRole("alert").filter({ hasText: "Open the secure invitation" }),
      ).toBeVisible();
      await p.goto(origin + vendorInvite.pathname);
      await expect(
        p.getByRole("heading", {
          name: "Welcome, Sri Lakshmi Technologies.",
          exact: true,
        }),
      ).toBeVisible();
      await p.evaluate((raw) => {
        sessionStorage.clear();
        sessionStorage.setItem("of_portal", raw);
      }, employeeInvite.hash.slice(1));
      await p.goto(origin + "/portal");
      await expect(
        p.getByRole("heading", { name: "Welcome, " + name + ".", exact: true }),
      ).toBeVisible();
      await expect(p).toHaveURL(origin + employeeInvite.pathname);
    } finally {
      await client.close();
    }
  });
});
