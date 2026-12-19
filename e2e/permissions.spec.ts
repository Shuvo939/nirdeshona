import { expect, type Page, test } from "@playwright/test";
import postgres from "postgres";

import { authFile, OWN_COURSES, OWN_EXAMS, OWN_QUESTIONS } from "./global-setup";

/*
 * Permission boundaries end to end, through the real pages and server actions:
 * instructors change only their own work (even with a tampered form), students stay out of
 * Studio and the staff queues, and staff pages keep their role levels.
 */

// No afterAll(sql.end()): with fullyParallel a worker can run more tests of this file after a
// file-level afterAll. Idle connections close on their own, so workers still exit.
const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, idle_timeout: 5, onnotice: () => {} });

async function exam(slug: string) {
  const [row] = await sql<{ id: string; title: string }[]>`select id, title from exams where slug = ${slug}`;
  if (!row) throw new Error(`e2e: exam ${slug} missing (global-setup)`);
  return row;
}

async function course(slug: string) {
  const [row] = await sql<{ id: string; title: string }[]>`select id, title from courses where slug = ${slug}`;
  if (!row) throw new Error(`e2e: course ${slug} missing (global-setup)`);
  return row;
}

async function question(stem: string) {
  const [row] = await sql<{ id: string; updatedAt: Date }[]>`select id, updated_at as "updatedAt" from questions where stem = ${stem}`;
  if (!row) throw new Error(`e2e: question "${stem}" missing (global-setup)`);
  return row;
}

const NOT_YOURS = "এটা আপনার বানানো নয়, তাই বদলানো যাবে না।";
const NOT_YOUR_COURSE = "এটি আপনার কোর্স নয়।";
const NOT_YOUR_QUESTION = "এটা আপনার বানানো প্রশ্ন নয়, তাই বদলানো যাবে না।";

/** A Studio setup form (hidden id + title: exam or course), once the page has settled. */
async function examForm(page: Page) {
  await page.waitForLoadState("networkidle");
  const form = page
    .locator("form")
    .filter({ has: page.locator('input[type="hidden"][name="id"]') })
    .filter({ has: page.locator('input[name="title"]') })
    .first();
  return { form, title: form.locator('input[name="title"]'), submit: form.locator('button[type="submit"]') };
}

test.describe("instructor", () => {
  test.use({ storageState: authFile("teacherA") });
  // One after another: the edit test changes the exam the first test reads.
  test.describe.configure({ mode: "serial" });

  test("opens their own exam in Studio but not another instructor's", async ({ page }) => {
    const mine = await exam(OWN_EXAMS.teacherA);
    const theirs = await exam(OWN_EXAMS.teacherB);
    await page.goto(`/bn/dashboard/studio/exams/${mine.id}`);
    await expect((await examForm(page)).title).toHaveValue(mine.title);
    // The dashboard streams (it has a loading.tsx), so the status stays 200: the page shows the 404 view.
    await page.goto(`/bn/dashboard/studio/exams/${theirs.id}`);
    await expect(page.getByText("404", { exact: true })).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveCount(0);
    await expect(page.getByText(theirs.title)).toHaveCount(0);
  });

  test("a tampered form can't change another instructor's exam; their own still saves", async ({ page }) => {
    const mine = await exam(OWN_EXAMS.teacherA);
    const theirs = await exam(OWN_EXAMS.teacherB);
    await page.goto(`/bn/dashboard/studio/exams/${mine.id}`);
    const { form, title, submit } = await examForm(page);
    await expect(title).toHaveValue(mine.title);

    // Point the form's hidden id at B's exam, as a hand-crafted request would.
    await title.fill("Tampered by teacher A");
    await form.locator('input[type="hidden"][name="id"]').evaluate((el, id) => ((el as HTMLInputElement).value = id), theirs.id);
    await submit.click();
    await expect(page.getByText(NOT_YOURS)).toBeVisible();
    expect((await exam(OWN_EXAMS.teacherB)).title).toBe(theirs.title);

    // Control: the same form, untouched, saves the instructor's own exam.
    await page.reload();
    const again = await examForm(page);
    await again.title.fill(`${mine.title} (edited)`);
    await again.submit.click();
    await expect.poll(async () => (await exam(OWN_EXAMS.teacherA)).title).toBe(`${mine.title} (edited)`);
  });

  test("a tampered course form can't change another instructor's course; their own still saves", async ({ page }) => {
    const mine = await course(OWN_COURSES.teacherA);
    const theirs = await course(OWN_COURSES.teacherB);
    await page.goto(`/bn/dashboard/studio/courses/${theirs.id}?tab=details`);
    await expect(page.getByText(theirs.title)).toHaveCount(0);

    await page.goto(`/bn/dashboard/studio/courses/${mine.id}?tab=details`);
    const { form, title, submit } = await examForm(page);
    await expect(title).toHaveValue(mine.title);
    await title.fill("Tampered by teacher A");
    await form.locator('input[type="hidden"][name="id"]').evaluate((el, id) => ((el as HTMLInputElement).value = id), theirs.id);
    await submit.click();
    await expect(page.getByText(NOT_YOUR_COURSE)).toBeVisible();
    expect((await course(OWN_COURSES.teacherB)).title).toBe(theirs.title);

    await page.reload();
    const again = await examForm(page);
    await again.title.fill(`${mine.title} (edited)`);
    await again.submit.click();
    await expect.poll(async () => (await course(OWN_COURSES.teacherA)).title).toBe(`${mine.title} (edited)`);
  });

  test("a question save rewritten to another instructor's question is refused; their own still saves", async ({ page }) => {
    const mine = await question(OWN_QUESTIONS.teacherA);
    const theirs = await question(OWN_QUESTIONS.teacherB);
    await page.goto(`/bn/dashboard/studio/questions/${theirs.id}`);
    await expect(page.getByText(OWN_QUESTIONS.teacherB)).toHaveCount(0);

    // The editor sends the question as an object (no hidden field): rewrite the id in the
    // server-action request itself, as a hand-crafted request would.
    let rewritten = 0;
    await page.route("**/dashboard/studio/questions/**", async (route) => {
      const req = route.request();
      const body = req.postData();
      if (req.method() === "POST" && req.headers()["next-action"] && body?.includes(mine.id)) {
        rewritten++;
        return route.continue({ postData: body.replaceAll(mine.id, theirs.id) });
      }
      return route.continue();
    });
    await page.goto(`/bn/dashboard/studio/questions/${mine.id}`);
    await page.waitForLoadState("networkidle");
    const save = page.locator('form button[type="submit"]').last();
    await save.click();
    await expect(page.getByText(NOT_YOUR_QUESTION)).toBeVisible();
    expect(rewritten).toBeGreaterThan(0);
    expect((await question(OWN_QUESTIONS.teacherB)).updatedAt.getTime()).toBe(theirs.updatedAt.getTime());

    // Control: without the rewrite, the same save goes through for their own question.
    await page.unrouteAll({ behavior: "wait" });
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.locator('form button[type="submit"]').last().click();
    await expect.poll(async () => (await question(OWN_QUESTIONS.teacherA)).updatedAt.getTime()).toBeGreaterThan(mine.updatedAt.getTime());
  });

  test("is kept out of the admin console", async ({ page }) => {
    await page.goto("/bn/admin");
    await expect(page).not.toHaveURL(/\/admin/);
  });
});

test.describe("student", () => {
  test.use({ storageState: authFile("student") });

  test("can't open an instructor's exam in Studio or the staff queues", async ({ page }) => {
    const mine = await exam(OWN_EXAMS.teacherA);
    await page.goto(`/bn/dashboard/studio/exams/${mine.id}`);
    await expect(page).not.toHaveURL(new RegExp(mine.id));
    await expect(page.locator('input[name="title"]')).toHaveCount(0);
    await page.goto("/bn/dashboard/work");
    await expect(page).not.toHaveURL(/\/dashboard\/work/);
  });
});

test.describe("staff", () => {
  test.describe("editor", () => {
    test.use({ storageState: authFile("editor") });
    test("opens any instructor's exam in the console", async ({ page }) => {
      const theirs = await exam(OWN_EXAMS.teacherB);
      const res = await page.goto(`/bn/admin/exams/${theirs.id}`);
      expect(res?.status()).toBe(200);
      await expect(page).toHaveURL(new RegExp(`/admin/exams/${theirs.id}`));
    });
  });

  test.describe("admin", () => {
    test.use({ storageState: authFile("admin") });
    test("can't open the owner-only settings", async ({ page }) => {
      await page.goto("/bn/admin/settings");
      await expect(page).not.toHaveURL(/\/admin\/settings/);
    });
  });
});

