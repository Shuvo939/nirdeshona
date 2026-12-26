import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* HSC ICT tests are taken, submitted and reviewed without leaving the course. */
test.use({ storageState: authFile("student") });

const inside = /\/bn\/ict\/tests\/[0-9a-f-]{36}$/;

test("a board paper is taken inside the course", async ({ page }) => {
  await page.goto("/bn/ict/tests");
  await page.screenshot({ path: "e2e/shots/ict-tests-1280.png", fullPage: true });
  await page.locator("article", { hasText: "ঢাকা বোর্ড ২০১৯" }).getByRole("button", { name: "শুরু" }).click();
  await page.waitForURL(inside);
  await expect(page.locator("[role=radio],[role=checkbox]").first()).toBeVisible();
  // No keys or explanations before submission.
  expect(await page.content()).not.toMatch(/isCorrect|correctIds|IEEE 802\.16 স্ট্যান্ডার্ডের/);
  await page.locator("[role=radio],[role=checkbox]").first().click();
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
  await page.getByRole("button", { name: /বোর্ড প্রশ্ন/ }).first().click();
  await page.waitForURL(inside);
  await expect(page.locator("[role=radio],[role=checkbox]").first()).toBeVisible();
});
