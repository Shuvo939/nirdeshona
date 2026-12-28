import { expect, test } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

/*
 * Selling by audience, all the way: the owner prices a course and makes a package, a learner asks for
 * it from the course page, the owner approves, and the course opens.
 */
const SLUG = "e2e-sold-course";
const PACK = "e2e-hsc-box";

async function clean(make = false) {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  await sql`delete from purchases where user_id = ${ACCOUNTS.student.id} and items::text like '%E2E sold%'`;
  await sql`delete from packages where slug = ${PACK}`;
  await sql`delete from courses where slug = ${SLUG}`;
  if (make) await sql`insert into courses (slug, title, status, access, category, published_at) values (${SLUG}, 'E2E sold course', 'published', 'pro', 'hsc', now())`;
  await sql.end();
}
test.beforeAll(() => clean(true));
test.afterAll(() => clean());

test("price, package, request, approval, open course", async ({ browser, baseURL }) => {
  test.setTimeout(180_000);
  const owner = await (await browser.newContext({ storageState: authFile("owner"), baseURL })).newPage();
  await owner.goto("/bn/admin/packages");
  await expect(owner.getByText("Locked, but nobody can buy:")).toContainText("Locked");
  const row = owner.locator(`#main [data-course-price="${SLUG}"]`); // #main: a hidden copy can be there while the page streams in
  await row.locator("summary").click();
  await row.getByLabel("Price (৳)").fill("500");
  await row.getByRole("button", { name: "Save" }).click();
  await expect(row.locator("summary")).toContainText("৳500, open for 1 year");

  await owner.getByRole("link", { name: "New package" }).click();
  await owner.getByLabel("Name (Bangla)").fill("E2E sold প্যাকেজ");
  await owner.getByLabel("Name (English)").fill("E2E sold box");
  await owner.getByLabel("Address").fill(PACK);
  await owner.getByRole("checkbox", { name: /E2E sold course/ }).check();
  await owner.getByLabel("Days of Pro").fill("60");
  await owner.getByRole("dialog").getByLabel("Price (৳)").fill("600");
  await expect(owner.getByText("Bought apart: ৳798.")).toBeVisible();
  await owner.getByRole("checkbox", { name: "On sale" }).check();
  await owner.getByRole("button", { name: "Create package" }).click();
  await expect(owner.getByText("HSC · ৳600")).toBeVisible();

  const reader = await (await browser.newContext({ storageState: authFile("student"), baseURL, viewport: { width: 390, height: 844 } })).newPage();
  await reader.goto(`/bn/courses/${SLUG}`);
  await reader.getByRole("link", { name: "কোর্সটি কিনুন" }).first().click();
  await reader.waitForURL(/pricing/, { timeout: 60_000 });
  const sheet = reader.getByRole("dialog");
  await expect(sheet.locator("[data-total]")).toHaveAttribute("data-total", "500");
  await reader.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  const box = reader.locator("[data-package]").filter({ hasText: "E2E sold প্যাকেজ" });
  await expect(box).toContainText("২ মাসের প্রো");
  await expect(box).toContainText("৳১৯৮ বাঁচে");
  await box.getByRole("button", { name: "কিনুন" }).click();
  await expect(sheet.locator("[data-total]")).toHaveAttribute("data-total", "600");
  await expect(sheet.getByText("প্যাকেজেই আছে")).toBeVisible();
  await sheet.getByRole("button", { name: "অনুরোধ পাঠান" }).click();
  await expect(sheet.getByText("অনুরোধ পাঠানো হয়েছে")).toBeVisible();

  await owner.goto("/bn/admin/purchases");
  const card = owner.locator("div").filter({ hasText: "E2E sold box" }).filter({ has: owner.getByRole("button", { name: "Approve" }) }).last();
  await card.getByRole("button", { name: "Approve" }).click();
  await owner.getByRole("button", { name: "Yes, ৳600 received" }).click();
  await expect(owner.getByText("E2E sold box")).toBeHidden();

  await reader.goto(`/bn/courses/${SLUG}`);
  await expect(reader.getByText("কোর্সটি কিনলে সব লেসন", { exact: false })).toHaveCount(0);
  await reader.goto("/bn/account?tab=usage");
  await expect(reader.locator("#main [data-my-courses]")).toContainText("E2E sold course");
});
