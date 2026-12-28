import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/** The study page: tiles, the exams page's filter card, and one row of what to show. */
test.use({ storageState: authFile("student") });

test("three tiles in a row, then the class filter and what to show", async ({ page }) => {
  await page.goto("/bn/study");
  const main = page.locator("#main");
  await expect(main.locator("[data-review-link]").first()).toBeVisible();
  await expect(main.locator('[data-list-filter] button[aria-controls="list-filter-panel"]').first()).toBeVisible();
  await expect(main.locator("[data-disha-card]").first()).toBeVisible();

  await main.locator('[data-list-filter] nav a[href*="kind=courses"]').first().click();
  await expect(page).toHaveURL(/kind=courses/);
  await expect(main.locator("[data-disha-card]:visible")).toHaveCount(0);

  await main.locator('[data-list-filter] nav a[href*="kind=tools"]').first().click();
  await expect(main.locator("[data-disha-card]").first()).toBeVisible();
  await expect(main.locator("[data-study-exams]:visible")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("search looks in exams and courses", async ({ page }) => {
  await page.goto("/bn/study?q=" + encodeURIComponent("আইসিটি"));
  await expect(page.locator("#main input[name=q]").first()).toHaveValue("আইসিটি");
  await expect(page.locator("#main [data-disha-card]:visible")).toHaveCount(0);
});
