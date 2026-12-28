import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/** The staff side of quotes: a file is looked at before anything is written, and every page opens. */
test.describe("quotes admin", () => {
  test.use({ storageState: authFile("admin") });

  test("a CSV shows every row first and comes in as drafts", async ({ page }) => {
    const mark = `t${Date.now()}`;
    await page.goto("/en/admin/quotes/import");
    const csv = `quote,author,source,checked\n"A line of ${mark}, with a comma",Writer ${mark},Book 1,yes\nBroken ${mark},,Book 2,\n`;
    await page.getByLabel("CSV file").setInputFiles({ name: "quotes.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await expect(page.getByText("No author")).toBeVisible();
    await page.getByRole("button", { name: "Add 1 as drafts" }).click();
    await expect(page.getByText("1 added as drafts")).toBeVisible();
    await page.goto(`/en/admin/quotes?q=${mark}&status=draft`);
    await expect(page.getByText(`A line of ${mark}, with a comma`)).toBeVisible();
    await expect(page.getByText("source checked", { exact: true })).toBeVisible();
    await page.goto(`/en/admin/quotes/authors?q=${mark}`);
    await page.getByRole("link", { name: new RegExp(`Writer ${mark}`) }).click();
    await page.getByLabel("Name in Bangla").fill(`লেখক ${mark}`);
    await page.getByRole("button", { name: "Save author" }).click();
    await expect(page.getByText("Saved ✓")).toBeVisible();
  });

  test("every page of it opens", async ({ page }) => {
    for (const [to, title] of [["", "Quotes (বাণী)"], ["/sources", "Check sources"], ["/tags", "Quote tags"], ["/daily?q=a", "Quote of the day"], ["/repeats", "Repeated quotes"], ["/numbers", "Quote numbers"]]) {
      await page.goto(`/en/admin/quotes${to}`);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
  });
});
