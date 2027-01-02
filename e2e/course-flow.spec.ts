import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* The HSC ICT course as one line (lessons, the chapter's check, the next chapter) and the course page's tabs. */

test.use({ storageState: authFile("student") });

const shot = (page: import("@playwright/test").Page, n: string) => page.screenshot({ path: `e2e/shots/flow-${n}.png` });
const fits = async (page: import("@playwright/test").Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);

test("the last lesson leads to the chapter's check and on to the next chapter", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/bn/ict/ict-world-bangladesh");
  const last = page.getByRole("tabpanel").first().locator('ol li a:not([href$="/test"]):not([href$="/notes"])').last();
  await page.goto((await last.getAttribute("href"))!);
  const bar = page.locator("nav[data-bottom-bar]");
  await bar.getByRole("link", { name: "অধ্যায় মূল্যায়ন" }).click();
  await expect(page).toHaveURL(/\/ict-world-bangladesh\/test$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("অধ্যায় ১ যাচাই");
  await fits(page);
  await shot(page, "check-360");
  // The contents: this chapter's page and check around its lessons, every other chapter one tap away.
  await page.getByRole("button", { name: "পাঠ্যক্রম" }).click();
  const box = page.getByRole("dialog");
  await expect(box.getByRole("link", { name: "অধ্যায় ১ যাচাই" })).toHaveAttribute("aria-current", "page");
  await shot(page, "contents-360");
  await box.getByRole("button", { name: /কমিউনিকেশন/ }).click();
  await expect(box.locator('a[href="/bn/ict/communication-networking"]')).toBeVisible();
  await expect(box.locator('a[href="/bn/ict/communication-networking/test"]')).toBeAttached();
  await page.keyboard.press("Escape");
  await bar.getByRole("link", { name: "অধ্যায় ২ শুরু করো" }).click();
  await expect(page).toHaveURL(/\/communication-networking$/, { timeout: 40_000 });
  // The last chapter's check ends at the model tests.
  await page.goto("/bn/ict/database-management/test");
  await expect(page.locator("main").getByRole("link", { name: /মডেল টেস্টে যাও/ }).first()).toHaveAttribute("href", "/bn/ict/tests");
});

test("the course page has tabs, and the way to every chapter's page", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/bn/ict");
  const { course } = await page.evaluate(() => fetch("/api/ict/me").then((r) => r.json()));
  for (const [w, h] of [[360, 780], [1280, 800]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`/bn/courses/${course.slug}`);
    const tabs = page.getByRole("tablist", { name: "কোর্সের অংশ" });
    await expect(tabs.getByRole("tab").first()).toHaveAttribute("aria-selected", "true");
    await fits(page);
    await tabs.scrollIntoViewIfNeeded();
    await shot(page, `course-mine-${w}`);
    await tabs.getByRole("tab", { name: "বিষয়বস্তু" }).click();
    await expect(page.locator("details[open]").getByRole("link", { name: /যা যা থাকছে/ })).toBeVisible();
    await shot(page, `course-content-${w}`);
    await tabs.getByRole("tab", { name: "ঘোষণা" }).click();
    await expect(page).toHaveURL(/#news$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await tabs.getByRole("tab", { name: /রিভিউ/ }).click();
    await shot(page, `course-reviews-${w}`);
    await tabs.getByRole("tab", { name: "পরিচিতি" }).click();
    await expect(page.getByRole("heading", { name: "সাধারণ প্রশ্ন" })).toBeVisible();
    await fits(page);
  }
  // A link straight to a tab.
  await page.goto(`/bn/courses/${course.slug}#reviews`);
  await expect(page.getByRole("tab", { name: /রিভিউ/ })).toHaveAttribute("aria-selected", "true");
});

test("a chapter's check is saved without counting as a lesson, and its timed test leads back to it", async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  await page.goto("/bn/ict/number-system-digital-device/test");
  const me = () => page.evaluate(() => fetch("/api/ict/me").then((r) => r.json()));
  const before = await me();
  const r = await page.request.post("/api/ict/progress", { headers: { origin: baseURL! }, data: { lesson: "ch3/test", score: 20, total: 30, done: true } });
  expect(r.ok()).toBe(true);
  const after = await me();
  expect(after.lessons["ch3/test"]).toMatchObject({ done: true, last: 20, total: 30 });
  expect(after.done).toBe(before.done);
  await page.locator("li", { hasText: "দ্রুত যাচাই" }).getByRole("button", { name: "শুরু করো" }).click();
  await expect(page).toHaveURL(/\/tests\/[0-9a-f-]{36}\?chapter=3$/);
  await page.request.post(`/api/attempts/${new URL(page.url()).pathname.split("/").pop()}/submit`, { headers: { origin: baseURL! } });
  await page.reload();
  await expect(page.locator("main").getByRole("link", { name: "অধ্যায় ৩ যাচাই" })).toHaveAttribute("href", "/bn/ict/number-system-digital-device/test");
  await expect(page.locator("main").getByRole("link", { name: "অধ্যায় ৪ শুরু করো" })).toBeVisible();
});

test("on a computer a lesson sits between the course's lessons and its own tools", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto("/bn/ict/number-system-digital-device/binary-arithmetic");
  const left = page.getByRole("complementary", { name: "কোর্সের পাঠ্যক্রম" });
  await expect(left.locator('[aria-current="page"]')).toBeInViewport();
  // The course's rooms are in the bar under the page, not over the lessons.
  await expect(left.getByRole("link", { name: "ল্যাব", exact: true })).toHaveCount(0);
  await expect(page.locator("[data-desk-bar]:visible").getByRole("link", { name: "ল্যাব", exact: true })).toHaveAttribute("href", "/bn/ict/lab");
  const right = page.getByRole("complementary", { name: "টুল" });
  await expect(right.getByRole("navigation", { name: "এই পাতায়" }).getByRole("link").first()).toBeVisible();
  // The tools are in the column, so the header does not repeat them; without the column it has them.
  const notes = page.locator("[data-site-header]").getByRole("button", { name: "নোট", exact: true });
  await expect(notes).toBeHidden();
  await fits(page);
  await shot(page, "lesson-1366");
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(right).toBeHidden();
  await expect(notes).toBeVisible();
  await fits(page);
});

test("a finished lesson isn't lost without a connection, and small things go together", async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on("request", (r) => void (r.url().endsWith("/progress") && r.method() === "POST" && sent.push(r.postData() ?? "")));
  await page.request.post("/api/ict/progress", { headers: { origin: baseURL! }, data: { seen: "ch1/global-village" } });
  await page.clock.install();
  await page.goto("/bn/ict/ict-world-bangladesh/gv-communication");
  const me = () => page.evaluate(() => fetch("/api/ict/me").then((r) => r.json()));
  await expect.poll(async () => (await me()).enrolled).toBe(true);
  const { lessons } = await me();
  test.skip(!!lessons["ch1/gv-communication"]?.done, "finished by an earlier try");
  await page.route("**/api/ict/progress", (r) => r.abort());
  await page.locator("main").getByRole("button", { name: "পাঠ শেষ — চিহ্নিত করো" }).first().click();
  await expect(page.getByText("সংযোগ ফিরলে নিজে থেকেই জমা হবে")).toBeVisible();
  expect((await me()).lessons["ch1/gv-communication"]?.done ?? false).toBe(false);
  // Back online, on the next visit.
  await page.unroute("**/api/ict/progress");
  await page.reload();
  await expect.poll(async () => (await me()).lessons["ch1/gv-communication"]?.done).toBe(true);
  // "I am here" waits for half a minute and goes in one request.
  sent.length = 0;
  await page.clock.fastForward(31_000);
  await expect.poll(() => sent.filter((b) => b.includes("batch")).length).toBe(1);
  expect(sent.join()).toContain('"seen":"ch1/gv-communication"');
});
