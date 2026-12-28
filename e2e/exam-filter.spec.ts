import { expect, test } from "@playwright/test";

/** /exams: class, group and subject are tabs of one card; the sorts of paper under it filter together. */
test("a visitor changes the subject and filters by sort of paper", async ({ page }) => {
  await page.goto("/bn/exams?level=hsc&group=science");
  const filter = page.locator("[data-list-filter]");
  const tabs = filter.locator("button[aria-controls=list-filter-panel]");
  await expect(tabs).toHaveCount(3);

  // The three tabs stand in one line (asked again until the page's styles are there).
  await expect.poll(() => tabs.evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size)).toBe(1);

  const panel = page.locator("#list-filter-panel");
  await expect(async () => {
    if ((await tabs.nth(2).getAttribute("aria-expanded")) !== "true") await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
  }).toPass();
  await panel.getByRole("link", { name: "ইংরেজি" }).click();
  await expect(page).toHaveURL(/subject=/);
  await expect(tabs.nth(2)).toContainText("ইংরেজি");
  await expect(tabs.nth(2)).toHaveAttribute("aria-expanded", "false");

  const chip = filter.getByRole("link", { name: /ব্যাকরণ/ });
  await chip.click();
  await expect(page).toHaveURL(/kind=grammar/);
  await expect(chip).toHaveAttribute("aria-current", "true");
  for (const title of await page.locator("h2[lang]").allTextContents()) expect(title).toMatch(/grammar/i);
  await chip.click();
  await expect(page).not.toHaveURL(/kind=/);
});
