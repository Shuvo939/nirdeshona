import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

/*
 * A wrong answer of Disha, all the way: the reader reports it, an editor fixes it, the same
 * question gets the new answer, and the reader is told.
 */

const Q = "Can I take an exam without logging in?";
const RIGHT = "Checked by the team: guests can try practice, but exams need an account.";

async function clean() {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  await sql`delete from disha_reports where question = ${Q}`;
  await sql`delete from sathi_answers where question = ${Q}`;
  await sql`delete from disha_tests where question = ${Q}`;
  await sql`delete from notifications where user_id = ${ACCOUNTS.student.id} and href like '%sathi=%'`;
  await sql.end();
}
// One after another: they share the rows that are cleaned before and after.
test.describe.configure({ mode: "default" });
test.beforeAll(clean);
test.afterAll(clean);

const log = (page: Page) => page.getByRole("log", { name: "Disha" });

test("report, fix, new answer, notification", async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const reader = await (await browser.newContext({ storageState: authFile("student"), baseURL })).newPage();
  await reader.goto(`/en/help?sathi=${encodeURIComponent(Q)}`);
  const down = log(reader).getByRole("button", { name: "Not helpful" }).last();
  await expect(down).toBeVisible({ timeout: 40_000 });
  await down.click();
  await expect(down).toHaveAttribute("aria-pressed", "true");
  await reader.getByRole("radio", { name: "Wrong facts" }).click();
  await reader.getByLabel("What should the right answer be? (optional)").fill(RIGHT);
  await reader.getByRole("button", { name: "Send report" }).click();
  await expect(log(reader).getByText("Report sent.", { exact: false })).toBeVisible();

  const editor = await (await browser.newContext({ storageState: authFile("editor"), baseURL })).newPage();
  await editor.goto("/en/admin/disha/reports");
  await editor.getByRole("link", { name: Q }).click();
  // What the reader wrote is the first draft.
  await expect(editor.getByLabel("Version 1")).toHaveValue(RIGHT);
  await editor.waitForLoadState("networkidle");
  await editor.getByRole("button", { name: "Publish and tell the readers" }).click();
  await editor.waitForURL(/\/disha\/reports$/);

  await reader.goto("/en/dashboard/notifications");
  await reader.locator('main a[href*="sathi="]').first().click();
  await expect(log(reader).getByText(RIGHT).last()).toBeVisible({ timeout: 40_000 });
});

test("a student stays out of the admin's part", async ({ browser, baseURL }) => {
  const c = await browser.newContext({ storageState: authFile("student"), baseURL });
  expect((await c.request.get("/api/admin/disha/export")).status()).toBeGreaterThanOrEqual(400);
});
