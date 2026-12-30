import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* Step 8c: the groups' two tabs, search kept to one list, and the courses filter. */

test.describe("groups", () => {
  test.use({ storageState: authFile("student") });
  test("a member switches between their groups and more groups", async ({ page }) => {
    await page.goto("/bn/community/groups?all=1");
    const tabs = page.locator("#main [data-group-tabs]").first();
    const more = tabs.getByRole("tab", { name: "আরও গ্রুপ" });
    await expect(async () => {
      await more.click();
      await expect(more).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
    }).toPass();
    await expect(tabs.locator('[data-groups="more"]')).toBeVisible();
    await expect(tabs.locator('[data-groups="mine"]')).toBeHidden();
    await tabs.getByRole("tab", { name: "আপনার গ্রুপ" }).click();
    await expect(tabs.locator('[data-groups="mine"]')).toBeVisible();
  });
});

test("the box beside For you searches only that list", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "computers only");
  await page.goto("/bn/community/groups");
  // Streamed parts leave a hidden copy behind for a moment.
  const box = page.locator("[data-scope-search] input[name=q]:visible").first();
  await expect(box).toBeVisible();
  await box.fill("বিজ্ঞান");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/bn\/search\?.*in=groups/);
  await expect(page.locator("h1:visible").first()).toBeVisible();
});

test("courses are filtered with the exams page's card", async ({ page }) => {
  await page.goto("/bn/courses?level=hsc");
  await expect(page.locator("h1")).toBeVisible();
  const cards = page.locator("[data-list-filter]");
  // A choice of one is no choice: the card is there only with something to pick.
  if (await cards.count()) {
    const tabs = cards.locator("button[aria-controls=list-filter-panel]");
    const tops = await tabs.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBeLessThanOrEqual(1);
  }
  await expect(page.locator('#main a[href*="/courses/hsc-ict"]').first()).toBeVisible();
});
