import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

// Both work on the same student's routine.
test.describe.configure({ mode: "default" });

/** The page streams in: until React swaps a part into place a hidden copy of it is in the DOM too. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
}

test.describe("signed in", () => {
  test.use({ storageState: authFile("student") });

  test("study planner: a routine made from subjects, a task, ticks, moving, the goal", async ({ page }) => {
    await open(page, "/bn/study/planner");
    const dialog = page.getByRole("dialog");

    // The routine is shown first and starts only when accepted.
    await page.locator("[data-auto-routine]").first().click();
    await dialog.getByPlaceholder("বিষয়ের নাম").fill("চিত্রকলা");
    await dialog.getByRole("button", { name: "যোগ করুন" }).click();
    await dialog.getByRole("button", { name: "রুটিন দেখুন" }).click();
    await expect(dialog.getByText("রুটিনটি দেখে নিন")).toBeVisible();
    await dialog.getByRole("button", { name: "এই রুটিন চালু করুন" }).click();
    await expect(dialog).toBeHidden();
    const views = page.locator("[data-plan-view]");
    await expect(views).toBeVisible();

    // A task for today, early so that it is the first.
    const task = `ই-টাস্ক ${test.info().retry}`;
    await page.locator("[data-add-task]").filter({ visible: true }).click();
    await dialog.getByText("একবার", { exact: true }).click();
    await dialog.locator("input[name=title]").fill(task);
    await dialog.locator("input[name=time]").fill("23:50");
    await dialog.getByRole("button", { name: "রাখুন" }).click();
    await expect(dialog.getByRole("alert")).toBeVisible(); // it can't run past midnight
    await dialog.locator("input[name=time]").fill("05:00");
    await dialog.getByRole("button", { name: "রাখুন" }).click();
    await expect(dialog).toBeHidden();
    const row = page.locator("[data-day] li").filter({ hasText: task });
    await expect(row).toHaveCount(1);

    // Ticked, and still ticked after a reload.
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
    await row.getByRole("button", { name: "হয়ে গেলে টিক দিন" }).click();
    await saved;
    await page.reload();
    await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
    await expect(row.getByRole("button", { name: "টিক তুলে নিন" })).toHaveCount(1);

    // Moved to tomorrow without dragging.
    await row.getByText(task).click();
    await dialog.getByRole("button", { name: "সরান" }).click();
    await dialog.locator("li button").nth(1).click();
    await expect(row).toHaveCount(0);

    // Every session of the week is in the calendar file; the views show the same routine.
    await page.getByRole("tab", { name: "মাস" }).click();
    await expect(page.locator('[data-plan-view="month"]')).toBeVisible();
    await page.getByRole("tab", { name: "দিন" }).click();
    const ics = await page.request.get("/api/study/calendar");
    expect(ics.status()).toBe(200);
    const text = await ics.text();
    expect(text.match(/RRULE:FREQ=WEEKLY/g)!.length).toBeGreaterThanOrEqual(6);

    // An exam date counts down.
    await page.getByRole("button", { name: /লক্ষ্য|পরীক্ষার তারিখ/ }).first().click();
    await page.locator("input[type=date]").filter({ visible: true }).fill("2099-01-01");
    await page.getByRole("button", { name: "রাখুন" }).filter({ visible: true }).click();
    await expect(page.getByText(/আর [০-৯,]+ দিন/).first()).toBeVisible();
  });

  test("coach: today's job, and a chapter's mistakes on tap", async ({ page }) => {
    await open(page, "/bn/study/coach");
    await expect(page.locator("[data-urgent]")).toBeVisible();
    await page.locator("[data-topic]").first().click();
    await expect(page.locator("[data-topic-detail]")).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("link", { name: "অনুশীলন" }).first()).toBeVisible();
  });
});

test("guests see a sample of both, and changing something asks them to log in", async ({ page }) => {
  await open(page, "/bn/study/planner");
  await expect(page.locator("[data-guest-note]")).toBeVisible();
  await page.locator("[data-add-task]").filter({ visible: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await open(page, "/bn/study/coach");
  await expect(page.locator("[data-guest-note]")).toBeVisible();
  await page.locator('[data-topic="weak"]').first().click();
  await expect(page.locator("[data-topic-detail]")).toBeVisible();
});
