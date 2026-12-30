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
    // The page streams in: for a moment its hidden copy stands beside the shown one.
    await expect(page.getByText(`A line of ${mark}, with a comma`).filter({ visible: true })).toBeVisible();
    await expect(page.getByText("source checked", { exact: true }).filter({ visible: true })).toBeVisible();
    await page.goto(`/en/admin/quotes/authors?q=${mark}`);
    await page.getByRole("link", { name: new RegExp(`Writer ${mark}`) }).click();
    await page.getByLabel("Name in Bangla").fill(`লেখক ${mark}`);
    await page.getByRole("button", { name: "Save author" }).click();
    await expect(page.getByText("Saved ✓")).toBeVisible();
  });

  test("publishing, deleting, undoing and editing happen without a reload", async ({ page }) => {
    const mark = `m${Date.now()}`;
    await page.goto("/en/admin/quotes");
    // A mark on the window is gone after any full page load.
    await page.evaluate(() => Object.assign(window, { stayed: true }));
    await page.getByRole("button", { name: "New quote" }).click();
    const form = page.getByRole("dialog", { name: "New quote" });
    await form.getByLabel("Quote", { exact: true }).fill(`A line of ${mark}`);
    await form.getByLabel("Author", { exact: true }).fill(`Writer ${mark}`);
    await form.getByLabel("Status").selectOption("draft");
    await form.getByRole("button", { name: "Add quote" }).click();
    await expect(form).toBeHidden();

    await page.locator("[data-filter-bar] input[name=q]").fill(mark);
    const card = page.locator("[data-quote]", { hasText: mark });
    await expect(page.locator("[data-quote]")).toHaveCount(1);
    await card.getByRole("button", { name: "Publish" }).click();
    await expect(card.getByRole("button", { name: "Take off the site" })).toBeVisible();

    await card.getByRole("button", { name: "Edit" }).click();
    const edit = page.getByRole("dialog", { name: "Edit quote" });
    await edit.locator("textarea[name=text]").fill(`A better line of ${mark}`);
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(card).toContainText("A better line");

    await card.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await expect(card).toHaveCount(0);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(card).toHaveCount(1);
    expect(await page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed)).toBe(true);
  });

  test("every page of it opens", async ({ page }) => {
    for (const [to, title] of [["", "Quotes (বাণী)"], ["/sources", "Check sources"], ["/tags", "Quote tags"], ["/daily?q=a", "Quote of the day"], ["/repeats", "Repeated quotes"], ["/numbers", "Quote numbers"]]) {
      await page.goto(`/en/admin/quotes${to}`);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
  });
});
