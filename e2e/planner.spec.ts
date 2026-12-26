import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

test.use({ storageState: authFile("student") });

test("study planner: build a routine, add today's session, tick it, set a goal", async ({ page }) => {
  await page.goto("/bn/study/planner");
  await expect(page.getByRole("heading", { name: "সাপ্তাহিক রুটিন" })).toBeVisible();
  // The page streams in: until React swaps the last part into place a hidden copy of it is in the DOM too.
  await expect(page.locator("textarea").filter({ visible: true })).toHaveCount(1);
  await expect(page.locator("textarea")).toHaveCount(1);
  // The weekly routine only (the exam routine beside it lists the student's registered exams).
  const week = page.locator("section", { has: page.getByRole("heading", { name: "সাপ্তাহিক রুটিন" }) });

  // Build a routine from subjects (Saturday–Thursday by default). It replaces whatever is there
  // (global setup empties it; a retry finds the last run's routine and confirms the replacement).
  await page.locator("textarea").fill("বাংলা\nগণিত");
  await page.getByRole("button", { name: "রুটিন বানান" }).click();
  const replace = page.getByRole("button", { name: "হ্যাঁ, নতুন রুটিন" });
  if (await replace.isVisible().catch(() => false)) await replace.click();
  const built = 12; // 2 a day × 6 days
  await expect(week.locator("ol button")).toHaveCount(built);
  await expect(week.locator("ol button", { hasText: "গণিত" })).toHaveCount(6);

  // Add a session for today (the dialog defaults to today)
  await page.getByRole("button", { name: "সেশন যোগ করুন" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input").first().fill("ইংরেজি");
  await dialog.locator("input[type=time]").fill("06:00");
  await dialog.getByRole("button", { name: "সংরক্ষণ করুন" }).click();
  await expect(dialog).toBeHidden();
  await expect(week.locator("ol button")).toHaveCount(built + 1);

  // A session can't run past midnight
  await page.getByRole("button", { name: "সেশন যোগ করুন" }).click();
  await dialog.locator("input").first().fill("রাত");
  await dialog.locator("input[type=time]").fill("23:30");
  await dialog.locator("select").nth(1).selectOption("60");
  await dialog.getByRole("button", { name: "সংরক্ষণ করুন" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByRole("button", { name: "বাতিল" }).first().click();

  // Tick today's session; it stays ticked after a reload
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await page.getByRole("button", { name: "হয়ে গেলে টিক দিন" }).first().click();
  await expect(page.getByRole("button", { name: "টিক তুলে নিন" })).toHaveCount(1);
  await saved;
  await page.reload();
  await expect(page.getByRole("button", { name: "টিক তুলে নিন" })).toHaveCount(1);

  // Goal with a date shows a countdown
  await expect(page.locator("input[type=date]").filter({ visible: true })).toHaveCount(1); // streamed in after the reload
  await expect(page.locator("input[type=date]")).toHaveCount(1);
  const goal = page.locator("section").filter({ has: page.locator("input[type=date]") });
  await goal.locator("input").first().fill("এইচএসসি");
  await goal.locator("input[type=date]").fill("2099-01-01");
  await goal.getByRole("button", { name: "লক্ষ্য রাখুন" }).click();
  await expect(page.locator("span", { hasText: /^\s*আর [০-৯]+ দিন\s*$/ })).toBeVisible();

  // Delete the added session
  await week.locator("ol button", { hasText: "ইংরেজি" }).click();
  await dialog.getByRole("button", { name: "মুছুন", exact: true }).click();
  await dialog.getByRole("button", { name: "হ্যাঁ, মুছুন" }).click();
  await expect(week.locator("ol button")).toHaveCount(built);

  // The calendar file has every session (weekly events; registered exams are one-off events)
  const ics = await page.request.get("/api/study/calendar");
  expect(ics.status()).toBe(200);
  expect((await ics.text()).match(/RRULE:FREQ=WEEKLY/g)?.length).toBe(built);
});
