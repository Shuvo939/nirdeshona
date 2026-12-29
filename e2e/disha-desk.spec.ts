import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

/*
 * The study tools inside Disha: opened from the study page, from her window, from what is being written and
 * from the "+" menu. No AI is asked here.
 */
const ready = (page: Page) => page.waitForFunction(() => document.documentElement.dataset.heads !== undefined && !document.querySelector('div[hidden][id^="S:"]'));
const desk = (page: Page, tool: string) => page.locator(`[data-disha-desk=${tool}]`);

/** The card opens Disha once the page is awake; before that it is a plain link, so tap until she is there. */
async function fromHub(page: Page, tool: string) {
  await page.goto("/bn/study");
  await ready(page);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.locator(`[data-disha-card] [data-tool=${tool}]`).click();
  await expect(desk(page, tool)).toBeVisible();
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("a guest opens a tool in Disha; back returns to the talk, then to the page", async ({ page }) => {
    await fromHub(page, "writing");
    await expect(desk(page, "writing").locator("textarea").first()).toBeVisible();
    await expect(page).toHaveURL(/\/bn\/study$/);
    await expect(page.locator("html.nd-going")).toHaveCount(0);
    await page.goBack();
    await expect(page.locator("[data-disha-desk]")).toHaveCount(0);
    await expect(page.locator("[data-disha-start]")).toBeVisible();
    await page.goBack();
    await expect(page.locator("[data-disha-start]")).toBeHidden();
    await expect(page).toHaveURL(/\/bn\/study$/);
  });
});

test.describe("on a computer", () => {
  test.use({ storageState: authFile("student"), viewport: { width: 1280, height: 860 } });

  test("the tool and the talk stand side by side, and what is written suggests a tool", async ({ page }) => {
    await fromHub(page, "quiz");
    const box = page.getByPlaceholder("আপনার প্রশ্ন লিখুন…");
    await expect(box).toBeVisible();
    const [left, right] = [await desk(page, "quiz").boundingBox(), await box.boundingBox()];
    expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x);

    await box.fill("আমার জন্য পড়ার রুটিন বানিয়ে দাও");
    await page.locator("[data-disha-hints] button").first().click();
    await expect(desk(page, "planner")).toBeVisible();
    await expect(desk(page, "quiz")).toHaveCount(0);

    // A link to another tool inside this one opens here too.
    await desk(page, "planner").locator('a[href="/bn/study/coach"]').first().click();
    await expect(desk(page, "coach")).toBeVisible();
    await expect(page).toHaveURL(/\/bn\/study$/);

    // Closing the tool keeps the talk.
    await desk(page, "coach").getByRole("button", { name: "টুল বন্ধ করুন" }).click();
    await expect(page.locator("[data-disha-desk]")).toHaveCount(0);
    await expect(box).toBeVisible();
  });

  test("a PDF chosen under + opens in the PDF assistant beside the talk", async ({ page }) => {
    await fromHub(page, "coach");
    await page.locator('[data-disha-file="pdf"]').setInputFiles("public/samples/photosynthesis-en.pdf");
    await page.locator("[data-disha-acts]").getByRole("button", { name: "পড়ে সাহায্য করো" }).click();
    await expect(desk(page, "pdf")).toBeVisible();
    await expect(desk(page, "pdf").locator(".pdf-text span").first()).toBeVisible({ timeout: 60_000 });
  });
});
