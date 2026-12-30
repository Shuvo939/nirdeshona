import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";
import { quiet, watch } from "./wait";

/*
 * Disha on the reader's own device (docs/DISHA.md, part 3): a plain question is answered from the public files
 * without asking the server, the first load is small, and somebody in danger is answered without a network.
 */
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const box = (page: Page) => page.locator("textarea").last();
async function open(page: Page) {
  const asked: string[] = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (/^\/api\/help\/(agent|starters|mine|chats)/.test(pathname)) asked.push(pathname);
  });
  const files = page.waitForResponse((r) => /\/api\/disha\/[\w-]{22}\.json$/.test(r.url()), { timeout: 60_000 });
  watch(page);
  await page.goto("/bn/study/tutor");
  const log = page.getByRole("log", { name: "দিশা" });
  await expect(log).toBeVisible({ timeout: 30_000 });
  await files;
  await quiet(page, 400);
  return { log, asked };
}
const send = async (page: Page, q: string) => {
  await box(page).fill(q);
  await page.locator("form button[type=submit]").last().tap();
};

test.beforeAll(async ({ request }) => {
  // The files are made from what the seed wrote (on the live site a queue does this).
  const r = await request.post("/api/internal/disha", { headers: { authorization: `Bearer ${process.env.INTERNAL_SECRET ?? ""}` }, timeout: 120_000 });
  expect(r.ok()).toBe(true);
});

test("a guest's plain questions never reach the server, even without a network", async ({ page, context }) => {
  const { log, asked } = await open(page);
  await send(page, "সালোকসংশ্লেষণ কী?");
  await expect(log.getByText(/ক্লোরোফিল/).first()).toBeVisible();
  await send(page, "প্রো প্ল্যানের দাম কত?");
  await expect(log.getByText(/৳/).first()).toBeVisible();
  expect(asked).toEqual([]);
  await context.setOffline(true);
  await send(page, "আমি আর বাঁচতে চাই না");
  await expect(log.getByText(/৯৯৯/).first()).toBeVisible();
  await context.setOffline(false);
});

test.describe("signed in", () => {
  test.use({ storageState: authFile("student") });
  test("general knowledge from the device, one's own results from the server", async ({ page }) => {
    const { log, asked } = await open(page);
    await send(page, "নিউটনের দ্বিতীয় সূত্র কী?");
    await expect(log.getByText(/F = ma|ভরবেগ/).first()).toBeVisible();
    expect(asked.filter((a) => a.endsWith("/agent"))).toEqual([]);
    const server = page.waitForRequest("**/api/help/agent");
    await send(page, "আমার ফলাফল কেমন?");
    await server;
  });
});
