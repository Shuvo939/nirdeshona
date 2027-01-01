import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* HSC ICT tests are taken, submitted and reviewed without leaving the course. */
test.use({ storageState: authFile("student") });

const inside = /\/bn\/ict\/tests\/[0-9a-f-]{36}(\?chapter=[1-6])?$/;

test("a board paper is taken inside the course", async ({ page }) => {
  await page.goto("/bn/ict/tests");
  await page.screenshot({ path: "e2e/shots/ict-tests-1280.png", fullPage: true });
  await page.getByRole("tab", { name: "বোর্ড" }).click();
  await page.screenshot({ path: "e2e/shots/ict-tests-board-1280.png", fullPage: true });
  await page.locator("li", { hasText: "ঢাকা বোর্ড ২০১৯ (MCQ)" }).getByRole("button", { name: "শুরু" }).click();
  await page.waitForURL(inside);
  await expect(page.getByRole("radio").first()).toBeAttached();
  // No keys or explanations before submission.
  expect(await page.content()).not.toMatch(/isCorrect|correctIds|IEEE 802\.16 স্ট্যান্ডার্ডের/);
  await page.locator("label", { has: page.getByRole("radio") }).first().click();
  for (const width of [360, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `e2e/shots/ict-run-${width}.png` });
  }
  const id = page.url().split("/").pop();
  await page.request.post(`/api/attempts/${id}/submit`, { headers: { origin: new URL(page.url()).origin } });
  await page.reload();
  await expect(page).toHaveURL(inside);
  await expect(page.getByRole("link", { name: "পরীক্ষার তালিকা" })).toBeVisible();
  await expect(page.getByText("ঢাকা বোর্ড").first()).toBeVisible();
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `e2e/shots/ict-result-${width}.png`, fullPage: true });
  }
});

test("a chapter's board test starts inside the course", async ({ page }) => {
  await page.goto("/bn/ict/tests");
  await page.goto("/bn/ict/ict-world-bangladesh");
  await page.screenshot({ path: "e2e/shots/ict-chapter.png", fullPage: true });
  await page.getByRole("tab", { name: "পরীক্ষা" }).click();
  await page.locator("li", { hasText: "বোর্ড প্রশ্ন" }).getByRole("button", { name: "শুরু" }).click();
  await page.waitForURL(inside);
  await expect(page.getByRole("radio").first()).toBeAttached();
});

test("a creative board paper is taken inside the course and shows model answers", async ({ page }) => {
  await page.goto("/bn/ict/tests");
  await page.getByRole("tab", { name: "সৃজনশীল" }).click();
  await page.locator("li", { hasText: "ঢাকা বোর্ড ২০১৯ (সৃজনশীল)" }).getByRole("button", { name: "শুরু" }).click();
  await page.waitForURL(inside);
  await expect(page.getByRole("textbox").first()).toBeVisible();
  // Model answers stay on the server until the paper is handed in.
  expect(await page.content()).not.toMatch(/নিয়ন্ত্রণ, পরিচালনা ও প্রয়োগ নিয়ে|স্ট্যান্ডার্ড IEEE 802\.15|ভিত্তি 2।|আনকোডেড ডেটাকে|File Transfer Protocol|মেমোরির যে স্থানের|Fourth Generation|ফিল্ডগুলোর সমষ্টিকে/);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `e2e/shots/ict-cq-run-${width}.png`, fullPage: true });
  }
  await page.request.post(`/api/attempts/${page.url().split("/").pop()}/submit`, { headers: { origin: new URL(page.url()).origin } });
  await page.reload();
  const model = page.locator("summary", { hasText: "আদর্শ উত্তর" });
  await expect(model).toHaveCount(20);
  for (let i = 0; i < 4; i++) await model.nth(i).click();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: "e2e/shots/ict-cq-result-360.png", fullPage: true });
});

test("the course home and a chapter on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/bn/ict");
  await expect(page.getByRole("link", { name: /শুরু করো|চালিয়ে যাও/ }).first()).toBeVisible();
  await page.screenshot({ path: "e2e/shots/ict-home-390.png", fullPage: true });
  await page.goto("/bn/ict/ict-world-bangladesh#assessment");
  await expect(page.getByRole("tab", { name: "পরীক্ষা" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("li", { hasText: "অধ্যায় টেস্ট" })).toBeVisible();
  await page.goto("/bn/ict/tests");
  await page.screenshot({ path: "e2e/shots/ict-tests-390.png", fullPage: true });
});

test("one creative question: chosen from the list, answered in parts, marked by its points, then the next", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/bn/ict/tests#items");
  const item = page.locator("[data-item=cq3]");
  const start = item.locator('[data-start="cq3-01"]');
  await expect(async () => {
    if ((await item.locator("> button").getAttribute("aria-expanded")) !== "true") await item.locator("> button").click();
    await expect(start).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  await start.click();
  await expect(page).toHaveURL(/\/ict\/tests\/hall\?id=/, { timeout: 45_000 });
  await expect(page.locator("[data-part]")).toHaveCount(4, { timeout: 45_000 });
  await page.locator("[data-part] textarea").first().fill("এটি আমার উত্তর।");
  await page.getByRole("button", { name: "উত্তর মেলাও" }).first().click();
  const result = page.locator("[data-parts-result]");
  await expect(result).toContainText("এটি আমার উত্তর।", { timeout: 30_000 });
  await result.locator("ul button").first().click();
  await expect(page.locator("[data-self]")).toContainText("১/১০");
  const id = new URL(page.url()).searchParams.get("id")!;
  await page.locator("[data-next-question]").last().click();
  await expect(page).not.toHaveURL(new RegExp(id), { timeout: 45_000 });
  await expect(page.locator("[data-part]")).toHaveCount(4, { timeout: 45_000 });
});
