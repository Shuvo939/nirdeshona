import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/** The quotes: a place of their own in the community's frame. Quotes come from the seed. */
const main = "#main";

test.describe("quotes, signed in", () => {
  test.use({ storageState: authFile("student") });

  test("own name and tabs in the header, menus on both sides", async ({ page, isMobile }) => {
    await page.goto("/bn/quotes");
    const header = page.locator("header").first();
    await expect(header.getByRole("link", { name: "বাণী", exact: true }).first()).toHaveAttribute("href", "/bn/quotes");
    for (const [name, to] of [["আপনার জন্য", "/bn/quotes"], ["সব বাণী", "/bn/quotes/all"], ["লেখক", "/bn/quotes/authors"], ["সংগ্রহ", "/bn/quotes/collections"]]) {
      await expect(page.locator(`a[href="${to}"]:visible`, { hasText: name }).first()).toBeVisible();
    }
    if (!isMobile) await expect(page.getByRole("heading", { name: "জনপ্রিয় লেখক" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test("the collections tab lists saved quotes, never a sign-in prompt", async ({ page }) => {
    await page.goto("/bn/quotes/collections");
    await expect(page.locator(main).getByRole("heading", { level: 1, name: "সংগ্রহ" })).toBeVisible();
    await expect(page.locator(main).locator('a[href*="/login"]:visible')).toHaveCount(0);
  });
});

test("an author's quotes open from the list, and old addresses still answer", async ({ page }) => {
  await page.goto("/bn/quotes/authors");
  const author = page.locator(main).locator('a[href*="/quotes/all?author="]:visible').first();
  await author.click();
  await expect(page).toHaveURL(/\/quotes\/all\?author=/);
  const quote = page.locator(main).locator("[data-quotes-feed] blockquote:visible").first();
  await expect(quote).toBeVisible();

  const one = await page.locator(main).locator("[data-quotes-feed] a[href]").evaluateAll((a) => a.map((x) => x.getAttribute("href")!).find((h) => /\/quotes\/[a-z-]+\/[0-9a-f-]{36}$/.test(h)));
  expect(one).toBeTruthy();
  for (const path of [one!, one!.replace(/\/[^/]+$/, "")]) expect((await page.request.get(path)).status(), path).toBe(200);
  expect((await page.request.get("/bn/quotes/no-such-topic")).status()).toBe(404);
});
