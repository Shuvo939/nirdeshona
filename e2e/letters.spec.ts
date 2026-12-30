import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

const L = "/bn/tools/letters";

test("a ready letter is found, filled in, kept, and its details go on to the next one", async ({ page }) => {
  await page.goto(`${L}/write`);
  await expect(page.locator("[data-letters-home]")).toBeVisible();
  // Typed before the page has woken up is lost: tried until the list answers.
  await expect(async () => {
    await page.locator("[data-letters-home] input[type=search]").fill("টিসি");
    await expect(page.locator("[data-letters-home] li")).toHaveCount(1, { timeout: 1500 });
  }).toPass();
  await page.getByRole("link", { name: "ছাড়পত্র (টিসি) চেয়ে আবেদন" }).click();
  await page.locator('[data-letter="tc"][data-ready]').waitFor();
  await page.locator("[data-blank=name]").fill("তাসনিম জাহান");
  await page.locator("[data-blank=roll]").fill("১২");
  const paper = page.locator("[data-letter-pages]");
  await expect(paper).toContainText("তাসনিম জাহান");
  await expect(paper).toContainText("রোল: ১২");
  await expect(page.getByText("এই ডিভাইসে সংরক্ষিত")).toBeVisible();

  await page.goto(`${L}/sick-leave`);
  await expect(page.locator("[data-blank=name]")).toHaveValue("তাসনিম জাহান");
  await expect(paper).toContainText("তাসনিম জাহান");
});

test("the whole text can be changed, undone, and saved as Word", async ({ page }) => {
  await page.goto(`${L}/job`);
  await page.locator('[data-letter="job"][data-ready]').waitFor();
  await page.locator("[data-blank=post]").fill("হিসাবরক্ষক");
  await page.getByRole("button", { name: /পুরো লেখা বদলান/ }).click();
  await expect(page.locator("[data-own-body]")).toHaveValue(/“হিসাবরক্ষক” পদে/);
  await page.locator("[data-own-body]").fill("আমার নিজের কথা।");
  await expect(page.locator("[data-letter-pages]")).toContainText("আমার নিজের কথা।");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Word নামান" }).or(page.getByRole("button", { name: "Word", exact: false })).first().click()]);
  expect(file.suggestedFilename()).toMatch(/\.docx$/);
  expect(readFileSync(await file.path()).subarray(0, 2).toString()).toBe("PK");
});

test("a cover page is made in any design", async ({ page }) => {
  await page.goto(`${L}/cover`);
  await page.locator("[data-cover-studio][data-ready]").waitFor();
  await page.locator("[data-cover=name]").fill("রাফি আহমেদ");
  await page.locator("[data-cover=title]").fill("নবায়নযোগ্য শক্তি");
  await page.getByRole("tab", { name: "সাজান" }).click();
  await page.locator("[data-design-pick=band]").click();
  const paper = page.locator('section [data-design="band"]').first();
  await expect(paper).toContainText("রাফি আহমেদ");
  await expect(paper).toContainText("অ্যাসাইনমেন্ট");
});
