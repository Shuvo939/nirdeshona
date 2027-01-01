import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

/* Bookmarks (the card that leaves by itself, select and delete), search in the bottom bar, the feature tour and guide. */

test.use({ storageState: authFile("student"), viewport: { width: 360, height: 780 } });

const shot = (page: Page, n: string) => page.screenshot({ path: `e2e/shots/tools-${n}.png` });
const LESSONS = ["/bn/ict/ict-world-bangladesh/virtual-reality", "/bn/ict/ict-world-bangladesh/global-village"];

test("a bookmark's card goes by itself; removing always asks, one or several", async ({ page }) => {
  test.setTimeout(120_000);
  // Start without bookmarks, whatever an earlier try left behind.
  await page.goto("/bn/ict");
  await page.evaluate(async () => {
    const { prefs } = await fetch("/api/ict/me").then((r) => r.json());
    if (prefs) await fetch("/api/ict/prefs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...prefs, marks: {} }) });
    for (const k of Object.keys(localStorage)) if (k.includes("ict")) localStorage.removeItem(k);
  });
  await page.clock.install();
  for (const path of LESSONS) {
    await page.goto(path);
    await page.waitForResponse((r) => r.url().endsWith("/api/ict/me"));
    await page.locator("main").getByRole("button", { name: "পাঠটি বুকমার্ক করো" }).click();
    const card = page.locator("main").getByRole("group", { name: "বুকমার্ক" });
    await expect(card).toBeVisible();
    if (path === LESSONS[0]) {
      await shot(page, "card-360");
      await card.getByRole("button", { name: "কঠিন" }).click();
      await expect(card.getByRole("button", { name: "কঠিন" })).toHaveAttribute("aria-pressed", "true");
      await expect(card).toBeHidden({ timeout: 4000 });
      // Back from the same button; "remove" asks first.
      await page.getByRole("button", { name: "বুকমার্কের লেবেল বদলাও বা সরাও" }).click();
      await card.getByRole("button", { name: "বুকমার্ক সরাও" }).click();
      await page.getByRole("button", { name: "বাতিল" }).last().click();
      await expect(page.getByRole("button", { name: "বুকমার্কের লেবেল বদলাও বা সরাও" })).toBeVisible();
    } else {
      await page.clock.fastForward(12_000); // it goes by itself
      await expect(card).toBeHidden();
    }
  }
  await page.locator("nav[data-bottom-bar]").getByRole("button", { name: "আরও" }).click();
  await expect(page.getByRole("dialog").getByText("খোঁজো", { exact: true })).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "বুকমার্ক" }).click();
  const box = page.getByRole("dialog", { name: "বুকমার্ক" });
  // Each row has its own menu; there is no "select" button, a long press starts selecting.
  await box.getByRole("button", { name: /^আরও কাজ/ }).first().click();
  await page.getByRole("dialog", { name: "আরও কাজ" }).getByRole("button", { name: "আবার পড়ব" }).click();
  await expect(box.getByRole("listitem").first()).toContainText("আবার পড়ব");
  await expect(box.getByRole("checkbox")).toHaveCount(0);
  const row = (await box.getByRole("listitem").first().boundingBox())!;
  await page.mouse.move(row.x + 60, row.y + 20);
  await page.mouse.down();
  await expect(box.getByRole("checkbox").nth(0)).toHaveAttribute("aria-checked", "true");
  await page.mouse.up();
  await expect(box.getByRole("checkbox").nth(0)).toHaveAttribute("aria-checked", "true");
  await box.getByRole("checkbox").nth(1).click();
  await shot(page, "marks-select-360");
  await box.getByRole("button", { name: "মুছো" }).click();
  await expect(page.getByText("২টি বুকমার্ক মুছবে?")).toBeVisible();
  await shot(page, "marks-confirm-360");
  await page.getByRole("button", { name: "মুছে দাও" }).click();
  await expect(box.getByText("এখনো কোনো পাঠ বুকমার্ক করোনি।", { exact: false })).toBeVisible();
});

test("what was skipped is listed, and a tap opens the exact place", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/bn/ict/web-design-html/html-lists");
  // Finished without its test; the lessons before it in the chapter were jumped over.
  expect(await page.evaluate(async () => (await fetch("/api/ict/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lesson: "ch4/html-lists", done: true }) })).status)).toBe(200);
  await page.goto("/bn/ict");
  await page.locator("main").getByRole("button", { name: /যা বাদ পড়েছে/ }).click();
  const box = page.getByRole("dialog", { name: "যা বাদ পড়েছে" });
  await expect(box.getByRole("link", { name: "পাঠটি পড়ো" }).first()).toBeVisible();
  await shot(page, "left-360");
  await box.locator('a[href$="/html-lists#do-written"]').click();
  await page.waitForURL(/html-lists#do-written/);
  const written = page.locator('[data-b="written"]');
  await expect(written).toBeInViewport({ timeout: 40_000 });
  const sent = page.waitForRequest((r) => (r.postData() ?? "").includes('"part":"written"'));
  await written.locator("summary").first().click();
  await sent;
  await expect(page.getByRole("heading", { name: /এই পাঠে .+ কাজ বাকি/ })).toBeVisible();
});

test("search is in the bottom bar; the tour shows every feature and opens one", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/bn/ict");
  const bar = page.locator("nav[data-bottom-bar]");
  // On a fast machine the first press comes before the page is awake: pressed again until the window is open.
  const search = page.getByRole("dialog", { name: "খোঁজো" });
  await expect(async () => {
    if (!(await search.isVisible())) await bar.getByRole("button", { name: "খোঁজো" }).click();
    await expect(search).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 30_000 });
  await page.keyboard.press("Escape");
  await bar.getByRole("button", { name: "আরও" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "ফিচার ট্যুর" }).click();
  const tour = page.getByRole("dialog", { name: "ফিচার ট্যুর" });
  await expect(tour.getByRole("heading", { name: "ধাপে ধাপে পাঠ" })).toBeVisible();
  await tour.locator("img").evaluate((i: HTMLImageElement) => i.decode());
  await shot(page, "tour-360");
  for (let i = 0; i < 2; i++) await tour.getByRole("button", { name: "পরেরটি" }).click();
  await shot(page, "tour-icon-360");
  await tour.getByRole("button", { name: "খুলে দেখো" }).click();
  await expect(page.getByRole("dialog", { name: "বুকমার্ক" })).toBeVisible();
});

test("a lesson shows how far it is scrolled, under the header", async ({ page }) => {
  await page.goto(LESSONS[0]);
  const bar = page.locator("[data-lesson-scroll]");
  const width = () => bar.evaluate((e) => e.getBoundingClientRect().width);
  expect(await width()).toBeLessThan(2);
  // Again and again: the rest of the lesson arrives after the page and makes it longer.
  await expect.poll(async () => { await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2)); return width(); }).toBeGreaterThan(120);
  await shot(page, "scroll-360");
  await expect.poll(async () => { await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); return width(); }).toBeGreaterThan(355);
  await page.goto("/bn/ict/ict-world-bangladesh");
  await expect(bar).toHaveCount(0);
  // A chapter's page has the lesson's bottom bar, not the tabs; the tests page keeps the tabs.
  const bottom = page.locator("nav[data-bottom-bar]:visible");
  await expect(bottom).toHaveCount(1);
  await expect(bottom.getByRole("button", { name: "প্রশ্নোত্তর" })).toBeVisible();
  await expect(bottom.getByRole("link", { name: "হোম" })).toHaveAttribute("href", "/bn/ict");
  await shot(page, "chapter-bar-360");
  await page.goto("/bn/ict/tests");
  await expect(bottom.getByRole("link", { name: "ল্যাব" })).toBeVisible();
});

test("the course page explains every feature", async ({ page }) => {
  await page.goto("/bn/courses/hsc-ict#features");
  await expect(page.getByRole("tab", { name: "ফিচার" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").locator("article")).toHaveCount(20);
  for (const [w, h] of [[360, 780], [1280, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const i of await page.getByRole("tabpanel").locator("img").all()) await i.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.getByRole("tabpanel").screenshot({ path: `e2e/shots/tools-features-${w}.png` });
  }
});

test("a lesson has one test card at the end: its own questions and the board's in tabs", async ({ page }) => {
  await page.goto(LESSONS[0]);
  // The rest of the lesson arrives after the page.
  await expect(page.locator("#ict-check")).toHaveCount(1, { timeout: 40_000 });
  const card = page.locator('[aria-labelledby="ict-check"]');
  await expect(card.getByRole("tab", { name: /পাঠের প্রশ্ন/ })).toHaveAttribute("aria-selected", "true");
  await card.scrollIntoViewIfNeeded();
  await shot(page, "check-own-360");
  await card.getByRole("tab", { name: /বোর্ড প্রশ্ন/ }).click();
  await expect(card.getByText(/বোর্ড ২০\d|বোর্ড, ২০|বোর্ড ২০/).first()).toBeVisible();
  await shot(page, "check-board-360");
  // No board question on this one: no tabs.
  await page.goto("/bn/ict/ict-world-bangladesh/gv-communication");
  await expect(page.locator('[aria-labelledby="ict-check"]').getByRole("tab")).toHaveCount(0);
});
