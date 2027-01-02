import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";
import { quiet, watch } from "./wait";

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
  "/bn/tools/results/gpa",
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
const SIGNED_IN = ["/bn/dashboard", "/bn/account", "/bn/dashboard/points", "/bn/dashboard/results", "/bn/dashboard/review", "/bn/study/planner", "/en/study",
  "/bn/dashboard/certificates", "/bn/dashboard/comments", "/bn/dashboard/courses", "/bn/dashboard/customize", "/bn/dashboard/notes", "/bn/dashboard/notifications",
  "/bn/dashboard/notifications/settings", "/bn/dashboard/plan", "/bn/dashboard/profile", "/bn/dashboard/profile/edit", "/bn/dashboard/saved", "/bn/dashboard/studio", "/bn/dashboard/trash",
  "/bn/messages/settings", "/bn/ict/progress", "/bn/ict/challenges", "/bn/courses/hsc-ict/progress",
];
/** The whole console, as the owner (some pages are the owner's only). */
const ADMIN = [
  "/bn/admin",
  "/bn/admin/activity",
  "/bn/admin/ads",
  "/bn/admin/applications",
  "/bn/admin/blog/new",
  "/bn/admin/blog",
  "/bn/admin/categories",
  "/bn/admin/circulars",
  "/bn/admin/comments",
  "/bn/admin/community",
  "/bn/admin/courses",
  "/bn/admin/courses/new",
  "/bn/admin/documents",
  "/bn/admin/documents/new",
  "/bn/admin/email",
  "/bn/admin/exams",
  "/bn/admin/exams/new",
  "/bn/admin/exams/patterns",
  "/bn/admin/exercises",
  "/bn/admin/exercises/new",
  "/bn/admin/help",
  "/bn/admin/home",
  "/bn/admin/courses/learning?course=eng2",
  "/bn/admin/inbox",
  "/bn/admin/insights",
  "/bn/admin/launch",
  "/bn/admin/media",
  "/bn/admin/moderation",
  "/bn/admin/notices",
  "/bn/admin/openings",
  "/bn/admin/plans",
  "/bn/admin/questions",
  "/bn/admin/questions/duplicates",
  "/bn/admin/questions/factory",
  "/bn/admin/questions/import",
  "/bn/admin/questions/new",
  "/bn/admin/questions/papers",
  "/bn/admin/questions/review",
  "/bn/admin/questions/starter",
  "/bn/admin/quotes",
  "/bn/admin/reports",
  "/bn/admin/review",
  "/bn/admin/roles",
  "/bn/admin/sathi",
  "/bn/admin/sathi/new",
  "/bn/admin/seo",
  "/bn/admin/settings",
  "/bn/admin/site",
  "/bn/admin/special-days",
  "/bn/admin/surveys",
  "/bn/admin/syllabus",
  "/bn/admin/trash",
  "/bn/admin/usage",
  "/bn/admin/users",
  "/bn/admin/writers",
];

async function check(page: Page, path: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  watch(page);
  const res = await page.goto(path, { waitUntil: "load" });
  expect(res?.status(), `${path} status`).toBeLessThan(400);
  await expect(page.locator("h1").first()).toBeVisible();
  await quiet(page);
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

test.describe("console pages", () => {
  test.use({ storageState: authFile("owner") });
  for (const path of ADMIN) test(path, ({ page }) => check(page, path));
});
