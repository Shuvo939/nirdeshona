import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

const isPdf = (path: string) => readFileSync(path).subarray(0, 5).toString() === "%PDF-";

test("anyone can download a competition's merit list as a PDF", async ({ page }) => {
  await page.goto("/bn/exams/e2e-competition/merit");
  await expect(page.getByText("তাসনিম জাহান")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "PDF ডাউনলোড" }).click()]);
  expect(file.suggestedFilename()).toMatch(/^ই-টু-ই-বিজ্ঞান-অলিম্পিয়াড-merit\.pdf$/);
  expect(isPdf(await file.path())).toBe(true);
  // The phone number never reaches the public page.
  expect(await page.content()).not.toContain("01700000000");
});

test.describe("staff", () => {
  test.use({ storageState: authFile("admin") });

  test("an admin downloads the full results PDF", async ({ page }) => {
    await page.goto("/bn/admin/exams");
    await page.getByRole("link", { name: "ই-টু-ই বিজ্ঞান অলিম্পিয়াড" }).first().click();
    await expect(page.getByText(/2.*registered/)).toBeVisible();
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Results PDF" }).click()]);
    expect(file.suggestedFilename()).toMatch(/-results\.pdf$/);
    expect(isPdf(await file.path())).toBe(true);
  });
});
