import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, task: "gpa" | "cgpa") => {
  await page.goto(`/bn/tools/results/${task}`);
  await page.locator("[data-results][data-ready]").waitFor();
};

test("SSC and HSC: marks out of each subject's total, the fourth subject, and the way to a wished GPA", async ({ page }) => {
  await page.clock.install();
  await open(page, "gpa");
  await page.getByRole("button", { name: "HSC", exact: true }).click();
  await expect(page.locator("[data-subject]")).toHaveCount(7);
  const marks: Record<string, string> = { bangla: "১৩০", english: "158", ict: "80", physics: "160", chemistry: "160", biology: "160", "higher-math": "120" };
  for (const [slug, mark] of Object.entries(marks)) await page.locator(`[data-subject=${slug}] [data-mark]`).fill(mark);
  await expect(page.locator("[data-result]")).toContainText("৪.৮৩");
  await page.locator("[data-goal]").fill("৫");
  await expect(page.locator("[data-way=steps]")).toContainText("ইংরেজি: A থেকে A+");
  await expect(page.locator("[data-way=steps]")).toContainText("আরও ২ নম্বর");
  // A failed subject: no GPA, and it says which.
  await page.locator("[data-subject=physics] [data-mark]").fill("50");
  await expect(page.locator("[data-result]")).toContainText("পদার্থবিজ্ঞান");
  await page.getByRole("button", { name: "ফেরান" }).click();
  await expect(page.locator("[data-result]")).toContainText("৪.৮৩");
  await page.locator("[data-subject=ict] [data-mark]").fill("120");
  await expect(page.getByText("মোট নম্বরের চেয়ে বেশি")).toBeVisible();
  await page.locator("[data-subject=ict] [data-mark]").fill("80");
  await expect(page.locator("[data-result]")).toContainText("৪.৮৩");
  await page.clock.fastForward(2000); // longer than the save delay
  await page.reload();
  await expect(page.locator("[data-result]")).toContainText("৪.৮৩");
  await page.locator("[data-save-result]").click();
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /^ছবি/ }).click()]);
  expect(d.suggestedFilename()).toBe("HSC বিজ্ঞান.png");
  expect(readFileSync(await d.path()).subarray(1, 4).toString()).toBe("PNG");
});

test("CGPA: semesters by courses or only their result, another university's rule, and what the rest must bring", async ({ page }) => {
  await open(page, "cgpa");
  const grade = page.locator("[data-course] [data-grade]");
  await grade.nth(0).selectOption("A+");
  await grade.nth(1).selectOption("B");
  await expect(page.locator("[data-result]")).toContainText("৩.৫০");
  await page.locator("[data-add-total]").click();
  await page.locator("[data-sem-gpa]").fill("৩.০০");
  await page.locator("[data-sem-credits]").fill("6");
  await expect(page.locator("[data-result]")).toContainText("৩.২৫");
  await expect(page.getByRole("figure", { name: "সেমিস্টারভিত্তিক ফল" })).toBeVisible();
  await page.locator("[data-goal]").fill("3.5");
  await page.locator("[data-rest]").fill("12");
  await expect(page.locator("[data-need=need]")).toContainText("৩.৭৫");
  // The other rule has no A+: that course waits for a grade.
  await page.locator("[data-scale]").selectOption("nsu");
  await expect(page.locator("[data-result]")).toContainText("৩.০০");
  await grade.nth(0).selectOption("F");
  await page.locator("[data-count-f]").click();
  await expect(page.locator("[data-result]")).toContainText("৩.০০");
  await page.locator("[data-scale]").selectOption("own");
  await expect(page.locator("[data-own-rule]")).toBeVisible();
});
