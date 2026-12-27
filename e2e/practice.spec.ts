import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

// All of it is one student's sets, saved questions and Trash.
test.describe.configure({ mode: "default" });
const me = ACCOUNTS.student.id;

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
}
/** Answers every question of a learning set with the first option. */
async function answerAll(page: Page) {
  for (let k = 0; k < 40; k++) {
    if (await page.getByText("প্র্যাকটিস শেষ").isVisible()) return;
    const option = page.locator("[data-option]").first();
    if (await option.count()) {
      await option.click();
      await page.getByRole("button", { name: "যাচাই করুন" }).click();
      await expect(page.locator("[data-feedback]")).toBeVisible();
      await page.getByRole("button", { name: /পরের প্রশ্ন|ফল দেখুন/ }).click();
    } else await page.getByRole("button", { name: "বাদ দিন" }).click();
  }
}

test.describe("signed in", () => {
  test.use({ storageState: authFile("student") });
  test.beforeAll(async () => {
    const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
    await sql`delete from practice_sets where user_id = ${me}`;
    await sql`delete from question_folders where user_id = ${me}`;
    await sql`delete from question_bookmarks where user_id = ${me}`;
    // Five questions saved from the exam the set-up made.
    await sql`insert into question_bookmarks (user_id, question_id)
      select ${me}, aa.question_id from attempt_answers aa join exam_attempts ea on ea.id = aa.attempt_id join exams e on e.id = ea.exam_id
      where e.slug = 'e2e-practised' and ea.user_id = ${me} order by aa.question_id limit 5`;
    await sql.end();
  });

  test("own practice: learn, mistakes to revision, a kept set, the last one again, then an exam", async ({ page }) => {
    await open(page, "/bn/exams/practice");
    await expect(page.locator("[data-last-practice]")).toHaveCount(0);
    await page.locator('[data-mode="learn"]').click();
    await expect(page.locator("[data-written]")).toHaveCount(0); // AI marks written answers: never while learning
    await page.locator('[data-preset="quick"]').click();
    await expect(page.locator("[data-option], input[aria-label='আপনার উত্তর']").first()).toBeVisible();
    await answerAll(page);
    const keep = page.locator("[data-missed-revision] button");
    if (await keep.count()) {
      await keep.click();
      await expect(page.locator("[data-missed-revision]").getByRole("link")).toBeVisible();
    }

    // The choice is kept under a name, survives a reload, and the last practice waits on top.
    await open(page, "/bn/exams/practice");
    await expect(page.locator("[data-last-practice]")).toBeVisible();
    await page.locator('[data-mode="exam"]').click();
    await page.locator("[data-builder] select").nth(-2).selectOption("5");
    await expect(page.locator("[data-practice-sum]")).toContainText("৫টি প্রশ্ন");
    await page.locator("[data-keep-set]").click();
    await page.getByLabel("সেটের নাম").fill("ই-সেট");
    await page.getByRole("button", { name: "রাখুন" }).click();
    await expect(page.locator("[data-my-sets] li")).toHaveCount(1);
    await open(page, "/bn/exams/practice");
    await expect(page.locator("[data-practice-sum]")).toContainText("৫টি প্রশ্ন");
    await page.locator("[data-my-sets]").getByRole("button", { name: "মুছুন: ই-সেট" }).click();
    await page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: "মুছুন" }).click();
    await expect(page.locator("[data-my-sets] li")).toHaveCount(0);

    await page.locator("[data-start-practice]").click();
    await page.waitForURL(/\/exams\/attempt\//);
  });

  test("saved questions: covered answers, a collection, cards, revision, the Trash and back, an exam", async ({ page }) => {
    await open(page, "/bn/dashboard/saved?tab=questions");
    const items = page.locator("[data-saved-item]");
    await expect(items).toHaveCount(5);
    await expect(page.locator("[data-saved-item] .bg-success-soft")).toHaveCount(0);
    await items.first().locator("[data-show-answer]").click();
    await expect(items.first().locator(".bg-success-soft").first()).toBeVisible();

    // Two into a new collection.
    await page.locator("[data-select]").click();
    await items.nth(0).getByRole("checkbox").click();
    await items.nth(1).getByRole("checkbox").click();
    await page.locator("[data-bulk-actions]").click();
    await page.getByRole("dialog").getByRole("button", { name: "সংগ্রহে রাখুন" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "নতুন সংগ্রহ" }).click();
    await page.getByRole("dialog").getByLabel("সংগ্রহের নাম").fill("ই-সংগ্রহ");
    await page.getByRole("dialog").getByRole("button", { name: "বানান" }).click();
    await page.locator("[data-folders]").getByRole("button", { name: /ই-সংগ্রহ/ }).click();
    await expect(items).toHaveCount(2);

    // As cards.
    await page.locator("[data-saved-flash]").click();
    await page.locator("[data-flip]").click();
    await expect(page.locator("[data-card-back]")).toBeVisible();
    await page.keyboard.press("Escape");

    // Off the list (asked first), and back from the Trash.
    await items.first().getByRole("button", { name: "তালিকা থেকে বাদ" }).click();
    await page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: "সরান" }).click();
    await expect(items).toHaveCount(1);
    await open(page, "/bn/dashboard/trash");
    await page.locator("li").filter({ hasText: "সংরক্ষিত প্রশ্ন" }).getByRole("button", { name: "ফিরিয়ে আনুন" }).first().click();
    await expect(page.getByText("সংরক্ষিত প্রশ্ন", { exact: true })).toHaveCount(0);
    await open(page, "/bn/dashboard/saved?tab=questions");
    await expect(items).toHaveCount(5);

    await page.locator("[data-saved-actions]").click();
    await page.getByRole("dialog").getByRole("button", { name: "রিভিশনে যোগ" }).click();
    await expect(page.getByText("৫টি প্রশ্ন রিভিশনে গেছে")).toBeVisible();
    await page.locator("[data-saved-exam]").click();
    await page.waitForURL(/\/exams\/attempt\//);
  });
});

test("a guest sees the real counts and is asked to log in to start", async ({ page }) => {
  await open(page, "/bn/exams/practice");
  await expect(page.locator("[data-guest-note]")).toBeVisible();
  await expect(page.locator("[data-practice-sum]")).toContainText("প্রশ্ন");
  await page.locator("[data-start-practice]").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect((await page.request.post("/api/exams/practice/draw", { data: { count: 5, locale: "bn" } })).status()).toBeGreaterThanOrEqual(401);
});
