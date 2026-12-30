import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* Without enrolling only a course's demo lessons open; everything else asks to enrol, in a free course too (docs/DESKTOP_UI.md, F). */

const UNIT = "/bn/english-2nd/right-form-of-verbs";
const wall = "[data-enrol-wall]";

test("a guest gets the demo lesson whole, and only the start of the rest", async ({ page, request }) => {
  await page.goto("/bn/english-2nd");
  await page.getByRole("link", { name: "ডেমো পাঠ দেখো" }).click();
  await expect(page.locator("#ict-check, .ict-blocks").first()).toBeVisible({ timeout: 45_000 });
  await expect(page.locator(wall)).toHaveCount(0);
  await expect(page.getByText("এটি একটি ডেমো পাঠ")).toBeVisible();
  for (const path of [`${UNIT}/past-and-past-perfect`, "/bn/english-2nd/tests/verbs-01", "/bn/english-2nd/lab/verb", `${UNIT}/test`]) {
    await page.goto(path);
    await expect(page.locator(wall), path).toBeVisible({ timeout: 45_000 });
    await expect(page.locator("form input"), path).toHaveCount(0);
  }
  const html = await (await request.get("/bn/english-2nd/tests/verbs-01")).text();
  expect(html.replace(/A Day in Rahima/g, "")).not.toContain("Rahima");
  const r = await request.post("/api/course/eng2/sets", { headers: { origin: new URL(page.url()).origin }, data: { set: "verbs-01", given: [] } });
  expect([r.status(), await r.json()]).toEqual([403, { error: "enrol" }]);
});

test.describe("signed in", () => {
  test.use({ storageState: authFile("teacherB"), viewport: { width: 390, height: 844 } });
  test("one tap enrols and opens the lesson where they are", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(`${UNIT}/past-and-past-perfect`);
    const box = page.locator(wall);
    await expect(box).toBeVisible({ timeout: 45_000 });
    await page.screenshot({ path: "e2e/shots/enrol-wall-390.png" });
    await box.getByRole("button", { name: "ভর্তি হও" }).click();
    await expect(box).toHaveCount(0, { timeout: 45_000 });
    await expect(page.locator(".ict-blocks").first()).toBeVisible({ timeout: 45_000 });
    await page.goto("/bn/english-2nd/tests/verbs-01");
    await expect(page.locator("form input")).toHaveCount(10, { timeout: 45_000 });
  });
});
