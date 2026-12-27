import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
}

test.describe("results", () => {
  test.use({ storageState: authFile("student") });

  test("the list: progress, filters, and an unfinished result kept out of the averages", async ({ page }) => {
    await open(page, "/bn/dashboard/results");
    const trend = page.locator("section", { hasText: "সময়ের সঙ্গে উন্নতি" }).last();
    await expect(trend.getByRole("link", { name: /ই-টু-ই দুবার দেওয়া: ৬০%/ })).toBeVisible();
    await expect(trend.getByRole("link", { name: /ই-টু-ই অসম্পূর্ণ/ })).toHaveCount(0);
    await page.getByPlaceholder("পরীক্ষার নাম খুঁজুন…").fill("ই-টু-ই");
    await page.getByLabel("সব ধরন").selectOption("live");
    const cards = page.locator("li", { has: page.getByRole("button", { name: "মুছুন" }) });
    await expect(cards).toHaveCount(3);
    const waiting = cards.filter({ hasText: "ই-টু-ই অসম্পূর্ণ" });
    await expect(waiting).toContainText("অপেক্ষায় ১");
    await expect(waiting).toContainText("গড়ে ধরা হয়নি");
    await page.getByLabel("সব সময়ের").selectOption("7");
    await expect(cards).toHaveCount(2);
    await page.getByLabel("সব ধরন").selectOption("own");
    await page.getByPlaceholder("পরীক্ষার নাম খুঁজুন…").fill("ই-টু-ই দুবার");
    await page.getByRole("button", { name: "ফিল্টার তুলে দিন" }).click();
    await expect(cards.first()).toBeVisible();
  });

  test("a result: compared with last time, lost chapters, only the mistakes, revision and Disha", async ({ page }) => {
    await open(page, "/bn/dashboard/results");
    await page.getByPlaceholder("পরীক্ষার নাম খুঁজুন…").fill("দুবার");
    await page.getByRole("link", { name: "ফলাফল দেখুন" }).first().click();
    await expect(page.getByText("আগেরবার ৪০%, এবার ৬০%: ২০% বেড়েছে")).toBeVisible();
    await page.getByRole("button", { name: /^ভুল [০-৯]/ }).click();
    const wrong = page.locator("article");
    await expect(wrong).toHaveCount(1);
    await wrong.getByRole("button", { name: "রিভিশনে রাখুন" }).click();
    await expect(wrong.getByRole("button", { name: "রিভিশনে আছে" })).toBeVisible();
    await wrong.getByRole("button", { name: "দিশাকে জিজ্ঞেস করুন" }).click();
    // The question waits in the box: nothing is sent before the student presses send.
    await expect(page.locator("textarea").filter({ hasText: "এই প্রশ্নটা বুঝিয়ে দাও।" })).toBeVisible();
  });
});
