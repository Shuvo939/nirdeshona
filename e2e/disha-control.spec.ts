import { expect, test, type Browser } from "@playwright/test";
import postgres from "postgres";

import { authFile } from "./global-setup";

/*
 * The owner changes how Disha behaves: a draft, tested on the saved questions, published, seen by a
 * guest; then closed on one kind of page (switching it off altogether is in control.db.test.ts, so other
 * tests keep their Disha). An editor may test, but not change it.
 */

const Q = "How do I buy Pro?";
const sql = () => postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
async function clean() {
  const db = sql();
  await db`delete from disha_config`;
  await db`delete from disha_tests where question = ${Q}`;
  await db`delete from disha_test_runs`;
  await db.end();
}
// One after another: they share the rows that are cleaned before and after.
test.describe.configure({ mode: "default" });
test.beforeAll(clean);
test.afterAll(clean);

const guest = async (browser: Browser, baseURL?: string) => (await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } })).newPage();

test("draft, test, publish, and closed on a page", async ({ browser, baseURL }) => {
  test.setTimeout(280_000);
  const owner = await (await browser.newContext({ storageState: authFile("owner"), baseURL, viewport: { width: 1280, height: 900 } })).newPage();

  await owner.goto("/en/admin/disha/test");
  await owner.waitForLoadState("networkidle");
  await owner.locator("form").filter({ hasText: "Ask Disha" }).getByLabel("Question").fill(Q);
  await owner.getByRole("button", { name: "Ask Disha" }).click();
  await expect(owner.locator("[data-tried]")).toHaveAttribute("data-tried", "knowledge", { timeout: 40_000 });
  await expect(owner.locator("[data-tried]")).toContainText("kb:buy-pro");
  const save = owner.locator("form").filter({ hasText: "Save question" });
  await save.getByLabel("Question").fill(Q);
  await save.getByLabel("Language").selectOption("en");
  await save.getByRole("button", { name: "Save question" }).click();
  await expect(owner.getByRole("button", { name: `Delete: ${Q}` })).toBeVisible();

  await owner.goto("/en/admin/disha/behaviour");
  await owner.waitForLoadState("networkidle");
  await owner.getByLabel("Greeting, English").fill("Hello{name}, E2E Disha here.");
  await owner.getByLabel("Topics Disha doesn't talk about").fill("lottery");
  await owner.getByLabel("Reply for those topics, English").fill("Lottery is not my thing.");
  await owner.getByRole("button", { name: "Save as draft" }).click();
  await expect(owner.getByRole("heading", { name: "Draft, version 1" })).toBeVisible();
  await expect(owner.getByRole("button", { name: "Publish" })).toBeDisabled();
  await owner.getByRole("button", { name: /^Run \d+ saved/ }).click();
  await expect(owner.getByText("0 wrong")).toBeVisible({ timeout: 90_000 });
  await owner.getByRole("button", { name: "Publish" }).click();
  await owner.getByRole("dialog").getByRole("button", { name: "Publish" }).click();
  await expect(owner.getByRole("heading", { name: "Live now: version 1" })).toBeVisible();

  // Other isolates see it within a minute.
  await expect(async () => {
    const g = await guest(browser, baseURL);
    await g.goto("/en/messages/disha");
    await expect(g.getByText("Hello, E2E Disha here.")).toBeVisible({ timeout: 8000 });
    await g.context().close();
  }).toPass({ timeout: 90_000 });
  const reader = await guest(browser, baseURL);
  const said = await reader.request.post("/api/help/agent", { data: { message: "which lottery should I buy", locale: "en", history: [] }, headers: { origin: baseURL! } });
  expect((await said.json()).text).toBe("Lottery is not my thing.");

  await owner.goto("/en/admin/disha/settings");
  await owner.waitForLoadState("networkidle");
  await owner.getByRole("checkbox", { name: "Circulars" }).uncheck();
  await owner.getByRole("button", { name: "Save settings" }).click();
  await expect(owner.getByText("Saved ✓").or(owner.getByRole("heading", { name: "Changes" })).first()).toBeVisible();
  await expect(async () => {
    const r = await reader.request.post("/api/help/agent", { data: { message: Q, locale: "en", history: [], path: "/en/circulars" }, headers: { origin: baseURL! } });
    expect((await r.json()).text).toContain("doesn't answer on this page");
  }).toPass({ timeout: 90_000 });
});

test("an editor tests Disha but can't open its behaviour or settings", async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ storageState: authFile("editor"), baseURL })).newPage();
  await page.goto("/en/admin/disha/test");
  await expect(page.getByRole("heading", { name: "Test Disha" })).toBeVisible();
  await expect(page.getByText("Use the draft behaviour")).toHaveCount(0);
  for (const p of ["behaviour", "settings"]) {
    await page.goto(`/en/admin/disha/${p}`);
    await page.waitForURL((u) => !u.pathname.includes(`/disha/${p}`));
    await expect(page.getByRole("button", { name: /^Save/ })).toHaveCount(0);
  }
});
