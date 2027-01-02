import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* One-page notes of a chapter (/<course>/<chapter>/notes): for those in the course, and its PDF is one A4 page. */

test.describe("in the course", () => {
  test.use({ storageState: authFile("student") });

  // The fullest chapters of each course.
  for (const path of ["ict/programming-language", "english-1st/relationships", "english-2nd/right-form-of-verbs"])
    test(`${path}: the notes print on one page`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.addInitScript(() => {
        window.print = () => void document.documentElement.setAttribute("data-printed", "");
      });
      await page.goto(`/bn/${path}/notes`);
      const pdf = page.getByRole("button", { name: "PDF নামাও" });
      const wall = page.locator("[data-enrol]");
      await expect(wall.or(pdf).first()).toBeVisible({ timeout: 45_000 });
      if (await wall.count()) await wall.first().click();
      await expect(pdf).toBeVisible({ timeout: 45_000 });
      // The sheet closes by itself after a moment on phones; here it stays open to be counted.
      await page.evaluate(() => {
        const later = window.setTimeout.bind(window);
        window.setTimeout = ((f: TimerHandler, ms?: number) => (ms === 1500 ? 0 : later(f, ms))) as typeof window.setTimeout;
      });
      await pdf.click();
      await expect(page.locator("html[data-printed]")).toBeAttached({ timeout: 15_000 });
      const file = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1");
      expect(file.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(1);
    });
});

test("a visitor is asked to enrol, and the page holds no line of the notes", async ({ page, request }) => {
  await page.goto("/bn/english-2nd/articles/notes");
  await expect(page.locator("[data-enrol-wall]")).toBeVisible();
  expect(await (await request.get("/bn/english-2nd/articles/notes")).text()).not.toContain("ফাঁকের পরের শব্দ থেকে শুরু করে");
});
