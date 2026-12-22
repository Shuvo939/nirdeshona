import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

/*
 * Page sweep, at desktop and phone width: every page opens, has its heading, throws no script
 * error and never scrolls sideways.
 */

const PUBLIC = [
  "/bn",
  "/en",
  "/bn/education",
  "/bn/blog/education",
  "/bn/blog/ssc",
  "/bn/blog",
  "/bn/documents",
  "/bn/quotes",
  "/bn/exams",
  "/bn/exams/ssc-demo-practice",
  "/bn/courses",
  "/bn/study",
  "/bn/study/planner",
  "/bn/tools",
  "/bn/tools/gpa-calculator",
  "/bn/community",
  "/bn/docs",
  "/en/docs/learners/results-revision",
  "/bn/pricing",
  "/bn/about",
  "/bn/faq",
  "/bn/help",
  "/bn/community/groups",
  "/bn/login",
  "/bn/search?q=%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE",
];
const SIGNED_IN = ["/bn/dashboard", "/bn/account", "/bn/dashboard/points", "/bn/dashboard/results", "/bn/dashboard/review", "/bn/study/planner", "/en/study"];

async function check(page: Page, path: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto(path, { waitUntil: "load" });
  expect(res?.status(), `${path} status`).toBeLessThan(400);
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForLoadState("networkidle").catch(() => {});
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${path} scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(1);
  // Phone full-width cards (globals.css `.nd-phone-edge`): a card may reach the screen edge, never past it.
  const pastEdge = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    return [...document.querySelectorAll("main .bg-card, main .hero-pattern")]
      .filter((el) => !el.closest(".overflow-x-auto, .snap-x, .nd-rail, [role=dialog], .fixed"))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.left < -1 || r.right > vw + 1);
      }).length;
  });
  expect(pastEdge, `${path} cards past the screen edge`).toBe(0);
  expect(errors, `${path} script errors`).toEqual([]);
}

test.describe("public pages", () => {
  for (const path of PUBLIC) test(path, ({ page }) => check(page, path));
});

test.describe("signed-in pages", () => {
  test.use({ storageState: authFile("student") });
  for (const path of SIGNED_IN) test(path, ({ page }) => check(page, path));
});
