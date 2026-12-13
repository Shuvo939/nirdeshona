import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

const isPdf = (path: string) => readFileSync(path).subarray(0, 5).toString() === "%PDF-";

test("anyone can download a competition's merit list as a PDF", async ({ page }) => {
  await page.goto("/bn/exams/e2e-competition/merit");
  await expect(page.getByText("তাসনিম জাহান")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "PDF ডাউনলোড" }).first().click()]);
  expect(file.suggestedFilename()).toMatch(/^ই-টু-ই-বিজ্ঞান-অলিম্পিয়াড-merit\.pdf$/);
  expect(isPdf(await file.path())).toBe(true);
  // The phone number never reaches the public page.
  expect(await page.content()).not.toContain("01700000000");
});

test.describe("staff", () => {
  test.use({ storageState: authFile("admin") });

  test("an admin downloads the full results PDF", async ({ page }) => {
    await page.goto(`/bn/admin/exams?q=${encodeURIComponent("ই-টু-ই বিজ্ঞান অলিম্পিয়াড")}`);
    await page.getByRole("link", { name: "ই-টু-ই বিজ্ঞান অলিম্পিয়াড" }).first().click();
    await expect(page.getByText(/6.*registered/)).toBeVisible();
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Results PDF" }).click()]);
    expect(file.suggestedFilename()).toMatch(/-results\.pdf$/);
    expect(isPdf(await file.path())).toBe(true);
  });
});

test("the merit list ranks institutions by average, without names", async ({ page }) => {
  await page.goto("/bn/exams/e2e-competition/merit");
  const section = page.locator("section[aria-labelledby=inst-rank]");
  await expect(section.getByRole("heading", { name: "প্রতিষ্ঠানভিত্তিক র‍্যাংকিং" })).toBeVisible();
  const items = section.locator("ol > li");
  await expect(items).toHaveCount(2);
  // (9 + 6 + 7) / 30 = 73.3% beats (7 + 4 + 5) / 30 = 53.3%; loosely typed names are grouped.
  await expect(items.nth(0)).toContainText("রাজশাহী ক্যাডেট কলেজ");
  await expect(items.nth(0)).toContainText("৭৩.৩%");
  await expect(items.nth(1)).toContainText(/dhaka college/i);
  await expect(items.nth(1)).toContainText("৫৩.৩%");
  // Entrants without a merit certificate are counted, never named.
  await expect(section).not.toContainText("Entrant");
  const [file] = await Promise.all([page.waitForEvent("download"), section.getByRole("button", { name: "PDF ডাউনলোড" }).click()]);
  expect(file.suggestedFilename()).toMatch(/-institutions\.pdf$/);
  expect(isPdf(await file.path())).toBe(true);
});
