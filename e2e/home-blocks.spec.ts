import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

test.use({ storageState: authFile("admin") });

test("an admin adds a notice, hides a section, then resets the homepage", async ({ page }) => {
  await page.goto("/bn/admin/home");
  await expect(page.getByRole("heading", { name: "Homepage" })).toBeVisible();
  // Start from the built-in homepage, whatever an earlier run left behind.
  await page.getByRole("button", { name: "Reset to default" }).click();
  await page.getByRole("button", { name: "Yes, reset" }).click();
  await expect(page.getByRole("button", { name: "Reset to default" })).toBeVisible(); // the reset has finished
  await expect(page.locator('li[data-block^="b-"]')).toHaveCount(0);

  await page.getByRole("button", { name: "Add a notice" }).click();
  await page.getByLabel("Title (বাংলা)").fill("ই-টু-ই নোটিশ");
  await page.getByLabel("Text (বাংলা)").fill("পরীক্ষার নতুন সময়সূচি দেখুন।");
  await page.getByLabel("Button label (বাংলা)").fill("দেখুন");
  await page.getByLabel("Button link").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Save homepage" }).click();
  await expect(page.getByText(/use a site path like \/exams/)).toBeVisible();

  await page.getByLabel("Button link").fill("/exams");
  await page.locator('li[data-block="stats"]').getByRole("button", { name: "Hide" }).click();
  await page.getByRole("button", { name: "Save homepage" }).click();
  await expect(page.getByText("Saved ✓")).toBeVisible();

  // The cached homepage is rebuilt on the first visit after a save, so look again until it shows.
  const notice = page.locator("main section[data-block]").first();
  await expect(async () => {
    await page.goto("/bn?view=public"); // signed in, /bn is the member's own page
    await expect(notice).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await expect(notice).toContainText("ই-টু-ই নোটিশ");
  await expect(notice.getByRole("link", { name: "দেখুন" })).toHaveAttribute("href", "/bn/exams");
  // The notice is right under the hero and the numbers strip is gone.
  await expect(page.locator("main > section").nth(1)).toHaveAttribute("data-block", /^b-/);
  await expect(page.getByText("চারটি মূল স্তম্ভ")).toBeVisible();

  await page.goto("/bn/admin/home");
  await page.getByRole("button", { name: "Reset to default" }).click();
  await page.getByRole("button", { name: "Yes, reset" }).click();
  await expect(page.locator('li[data-block^="b-"]')).toHaveCount(0);

  await expect(async () => {
    await page.goto("/bn?view=public"); // signed in, /bn is the member's own page
    await expect(page.locator("main section[data-block]")).toHaveCount(0, { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
});

test("a student cannot open the homepage editor", async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: authFile("student") });
  const page = await ctx.newPage();
  await page.goto("/bn/admin/home");
  await expect(page.getByRole("heading", { name: "Homepage" })).toHaveCount(0);
  await ctx.close();
});
