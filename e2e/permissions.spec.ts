import { expect, type Page, test } from "@playwright/test";
import postgres from "postgres";

import { authFile, OWN_EXAMS } from "./global-setup";

/*
 * Permission boundaries end to end, through the real pages and server actions:
 * instructors change only their own work (even with a tampered form), students stay out of
 * Studio and the staff queues, and staff pages keep their role levels.
 */

const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
test.afterAll(async () => sql.end());

async function exam(slug: string) {
  const [row] = await sql<{ id: string; title: string }[]>`select id, title from exams where slug = ${slug}`;
  if (!row) throw new Error(`e2e: exam ${slug} missing (global-setup)`);
  return row;
}

const NOT_YOURS = "এটা আপনার বানানো নয়, তাই বদলানো যাবে না।";

/** The Studio exam setup form (hidden exam id + title), once the page has settled. */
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

