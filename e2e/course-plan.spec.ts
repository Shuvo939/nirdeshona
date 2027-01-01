import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* The study plan of a course (/english-2nd/plan): today's list, the way to the exam, the notebook of mistakes. */

test.describe("a visitor", () => {
  test("is asked in, and sees no plan", async ({ page }) => {
    await page.goto("/bn/english-2nd/plan");
    await expect(page.getByRole("heading", { level: 1, name: "পড়ার পরিকল্পনা" })).toBeVisible();
    await expect(page.locator("[data-enrol-wall]")).toBeVisible();
    await expect(page.getByRole("tab")).toHaveCount(0);
  });
});

test.describe("a learner", () => {
  test.use({ storageState: authFile("student") });

  test("a mistake made in a set is in the notebook with its reason, and the day and the weeks follow the choices", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/bn/english-2nd/plan");
    const wall = page.locator("[data-enrol]");
    const tabs = page.getByRole("tab");
    await expect(wall.or(tabs.first()).first()).toBeVisible({ timeout: 45_000 });
    if (await wall.count()) await wall.first().click();
    await expect(tabs).toHaveCount(4, { timeout: 45_000 });

    // A set with every gap wrong, as the set's own page would hand it in.
    const r = await page.evaluate(async () => (await fetch("/api/course/eng2/sets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: "articles-01", given: ["zz", "zz", "zz", "zz", "zz", "zz", "zz", "zz", "zz", "zz"] }) })).json());
    expect(r.saved).toBe(true);
    // Looking at it again keeps nothing: no new try.
    const look = await page.evaluate(async () => (await fetch("/api/course/eng2/sets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: "articles-01", given: ["zz"], look: true }) })).json());
    expect(look.slips.length).toBeGreaterThan(0);
    expect(look.me).toBeUndefined();

    await page.goto("/bn/english-2nd/plan#mistakes");
    await expect(page.getByRole("tab", { name: "ভুলের খাতা" })).toHaveAttribute("aria-selected", "true", { timeout: 45_000 });
    const row = page.getByRole("listitem").filter({ hasText: "Articles 1" }).first();
    await row.getByRole("button", { name: "কী ভুল হয়েছিল" }).click();
    await expect(row.getByText("ঠিক উত্তর:").first()).toBeVisible();
    await expect(row.getByRole("link", { name: "পাঠটি দেখো" }).first()).toHaveAttribute("href", /\/bn\/english-2nd\/articles\//);

    await page.getByRole("tab", { name: "আজ" }).click();
    await expect(page.locator("[data-task]").first()).toBeVisible();
    await page.getByRole("tab", { name: "পথ" }).click();
    await page.getByRole("button", { name: "৩০ দিন পরে" }).click();
    await expect(page.getByText("আর ৩০ দিন").first()).toBeVisible();
    await expect(page.getByRole("tabpanel").getByRole("listitem").last()).toContainText("মডেল টেস্ট");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
});
