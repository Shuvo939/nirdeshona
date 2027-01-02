import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

/*
 * What Disha learns from a talk (only a subject and a stuck chapter, never the words), how somebody wants her answers, and the
 * list of what she knows, where each thing can be deleted. The AI's answers are made up here.
 */
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: authFile("student") });
test.describe.configure({ mode: "serial" });

const me = ACCOUNTS.student.id;
const clean = async () => {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  await sql`delete from feed_interests where user_id = ${me}`;
  await sql`update profiles set prefs = prefs - 'disha' - 'learn' where user_id = ${me}`;
  await sql.end();
};
test.beforeAll(clean);
test.afterAll(clean);

async function open(page: Page) {
  await page.goto("/bn/study/tutor");
  const log = page.getByRole("log", { name: "দিশা" });
  await expect(log).toBeVisible({ timeout: 30_000 });
  return log;
}
const box = (page: Page) => page.locator("textarea").last();
const say = async (page: Page, text: string) => {
  await box(page).fill(text);
  await page.locator("form button[type=submit]").last().tap();
};
const leave = (page: Page) => page.evaluate(() => void window.dispatchEvent(new Event("pagehide")));

test("only the subject and the stuck chapter are learned, never the words, and never for somebody else", async ({ page }) => {
  await page.route("**/api/help/agent", (route) => route.fulfill({ contentType: "application/x-ndjson", body: `${JSON.stringify({ reply: { lang: "bn", job: "explain", text: "e2e উত্তর", suggestions: [], source: "ai", cost: 4 } })}\n` }));
  const told: string[] = [];
  let taken = 0;
  page.on("response", (r) => r.url().includes("/api/feed/events") && r.ok() && taken++);
  page.on("request", (r) => r.url().includes("/api/feed/events") && told.push(r.postData() ?? ""));
  const log = await open(page);
  const asked = async (q: string, n: number) => {
    await say(page, q);
    await expect(log.getByText("e2e উত্তর")).toHaveCount(n);
  };
  await asked("আমার ভাইয়ের জন্য ICT অধ্যায় ৩ বুঝি না, e2e", 1);
  await asked("ICT অধ্যায় ৩ e2e-গোপন কিছুই বুঝি না", 2);
  await asked("ICT অধ্যায় ৩ e2e-গোপন এখনো বুঝি না", 3);
  await page.waitForTimeout(500);
  await leave(page);
  await expect.poll(() => told.join("").match(/"stuck":"ict\/3"/g)?.length).toBe(2);
  expect(told.join("")).not.toContain("গোপন");
  // The next test reads what the account got.
  await expect.poll(() => taken).toBe(told.length);
});

test("how they want the answers is said in words and seen in the settings, and what she knows can be deleted", async ({ page }) => {
  const log = await open(page);
  await say(page, "এখন থেকে আমাকে তুমি করে বলো");
  await expect(log).toContainText("এখন থেকে “তুমি” করে বলব");
  await page.getByRole("button", { name: "মেনু", exact: true }).press("Enter");
  await page.getByRole("tab", { name: "সেটিংস" }).tap();
  const style = page.locator("[data-disha-style]");
  await expect(style.getByRole("button", { name: "তুমি", exact: true })).toHaveAttribute("aria-pressed", "true");
  const kept = page.waitForResponse((r) => r.url().endsWith("/api/help/me") && r.request().method() === "PUT");
  await style.getByRole("button", { name: "আগে ইঙ্গিত" }).tap();
  expect(await (await kept).json()).toEqual({ style: { length: "auto", address: "tumi", first: "hint" } });

  const known = page.locator("[data-disha-known]");
  const stuck = known.getByRole("button", { name: /^“আইসিটি: .+” মুছুন$/ });
  await expect(stuck).toBeVisible();
  const gone = page.waitForResponse((r) => r.url().includes("/api/help/me?key=") && r.request().method() === "DELETE");
  await stuck.tap();
  expect((await gone).status()).toBe(200);
  await expect(stuck).toHaveCount(0);

  const learn = known.getByRole("switch", { name: "আমার পড়া থেকে শেখা" });
  await learn.tap();
  await expect(learn).toHaveAttribute("aria-checked", "false");
  await expect(known).toContainText("শেখা বন্ধ আছে");
  await learn.tap();
  await expect(learn).toHaveAttribute("aria-checked", "true");
});
