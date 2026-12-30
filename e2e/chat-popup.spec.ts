import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

/*
 * On phones no chat is ever a page: Disha and private conversations open as a popup over the page,
 * whatever leads to them, and "back" returns to the same page at the same place.
 */

test.use({ storageState: authFile("student"), viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test.describe.configure({ mode: "serial" });

const CHAT = "e2ec0000-0000-4000-8000-000000000001";
const NOTE = "e2ec0000-0000-4000-8000-000000000002";
const GREETING = "e2e: কাল কি পড়তে বসবে?";

test.beforeAll(async () => {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  const [a, b] = [ACCOUNTS.editor, ACCOUNTS.student].map((x) => x.id).sort();
  await sql`delete from conversations where user_a = ${a} and user_b = ${b} and id <> ${CHAT}`;
  await sql`insert into conversations (id, user_a, user_b, started_by, last_sender_id, last_body) values (${CHAT}, ${a}, ${b}, ${ACCOUNTS.editor.id}, ${ACCOUNTS.editor.id}, ${GREETING}) on conflict (id) do nothing`;
  await sql`insert into messages (id, conversation_id, sender_id, body) values (${CHAT}, ${CHAT}, ${ACCOUNTS.editor.id}, ${GREETING}) on conflict (id) do nothing`;
  await sql`insert into notifications (id, user_id, kind, title, href) values (${NOTE}, ${ACCOUNTS.student.id}, 'message', 'e2e message', ${`/messages/${CHAT}`}) on conflict (id) do nothing`;
  await sql.end();
});

const sheet = (page: Page) => page.locator('[role="dialog"][aria-modal="true"]');
const disha = (page: Page) => sheet(page).getByRole("log", { name: "দিশা" });
const ready = (page: Page) => page.waitForFunction(() => document.documentElement.dataset.heads !== undefined);
const path = (page: Page) => new URL(page.url()).pathname;

test("Disha opens over the study page and back returns to the same place", async ({ page }) => {
  await page.goto("/bn/study");
  await ready(page);
  const card = page.locator('main a[href="/bn/study/tutor"]').first();
  await card.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  await card.tap();
  await expect(disha(page)).toBeVisible();
  expect(path(page)).toBe("/bn/study");
  await page.goBack();
  await expect(sheet(page)).toHaveCount(0);
  expect(path(page)).toBe("/bn/study");
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(5);
});

test("a notification and the messages tab open the conversation in the popup", async ({ page }) => {
  await page.goto("/bn/dashboard/notifications");
  await ready(page);
  await page.locator(`main a[href="/bn/messages/${CHAT}"]`).first().tap();
  await expect(sheet(page).getByText(GREETING)).toBeVisible();
  expect(path(page)).toBe("/bn/dashboard/notifications");
  await page.goBack(); // the list behind it
  await expect(sheet(page).getByRole("heading", { level: 2 }).first()).toBeVisible();
  // The settings are a step inside the popup.
  await sheet(page).getByRole("button", { name: /সেটিংস/ }).tap();
  await expect(sheet(page).getByRole("radio").first().or(sheet(page).getByRole("switch").first())).toBeVisible();
  await page.goBack();
  await expect(sheet(page).getByRole("searchbox").or(sheet(page).locator("label input")).first()).toBeVisible();
  await page.goBack();
  await expect(sheet(page)).toHaveCount(0);
  expect(path(page)).toBe("/bn/dashboard/notifications");
});

test("Disha from the search page", async ({ page }) => {
  await page.goto("/bn/search?q=zzqxv");
  await ready(page);
  await page.locator("main").getByRole("button", { name: /দিশা/ }).first().tap();
  await expect(disha(page)).toBeVisible();
  expect(path(page)).toBe("/bn/search");
});

test("chat addresses opened directly are popups too", async ({ page }) => {
  await page.goto("/bn/study/tutor");
  await expect(disha(page)).toBeVisible();
  await page.goBack();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.locator("#disha-intro")).toBeVisible();

  await page.goto(`/bn/messages/${CHAT}`);
  await expect(sheet(page).getByText(GREETING)).toBeVisible();
  await expect.poll(() => page.url()).not.toContain("chat=");
  expect(path(page)).not.toContain("/messages");

  await page.goto("/bn/messages/disha");
  await expect(disha(page)).toBeVisible();
  expect(path(page)).not.toContain("/messages");
});

test("someone else's conversation does not open", async ({ page }) => {
  await page.goto("/bn/study?chat=e2ec0000-0000-4000-8000-00000000dead");
  await expect(sheet(page)).toBeVisible();
  await expect(sheet(page).getByRole("textbox")).toHaveCount(0);
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("Disha still opens as a popup", async ({ page }) => {
    await page.goto("/bn/messages/disha");
    await expect(disha(page)).toBeVisible();
    expect(path(page)).toBe("/bn");
  });
});

test.describe("computers", () => {
  test.use({ viewport: { width: 1280, height: 665 }, isMobile: false, hasTouch: false });
  test("bubbles stand in a stack, the rest under a number, and the name opens the chat's menu", async ({ page }) => {
    // Eight chats kept in this browser: four on show, the other four behind the bottom bubble.
    const ids = [CHAT, ...Array.from({ length: 7 }, (_, i) => `e2ec0000-0000-4000-8000-0000000000b${i}`)];
    await page.addInitScript(([key, list]) => { if (!sessionStorage.getItem("e2e.heads")) { sessionStorage.setItem("e2e.heads", "1"); localStorage.setItem(key as string, JSON.stringify((list as string[]).map((id, i) => ({ id, name: `Chat ${i}`, image: null })))); } }, [`nd.chat.heads.v2:${ACCOUNTS.student.id}`, ids] as const);
    await page.goto("/bn/courses");
    const stack = page.locator("[data-head-stack]");
    await expect(stack.locator("[data-head]")).toHaveCount(4);
    await expect(stack.locator("[data-head-rest]")).toHaveAttribute("data-head-rest", "4");
    // The list from the header closes with its own button.
    await page.locator('header [data-tour="messages"]').click();
    const list = page.getByRole("dialog", { name: "বার্তা" }).first();
    await list.getByRole("button", { name: /বন্ধ/ }).first().click();
    await expect(list).toHaveCount(0);
    await stack.locator(`[data-head="${CHAT}"] button`).first().click();
    await page.getByRole("button", { name: /: আরও/ }).first().click();
    await expect(page.getByRole("menuitem").or(page.getByRole("button", { name: /ব্লক/ })).first()).toBeVisible();
  });
});
