import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";
import { quiet, watch } from "./wait";

/*
 * A member is never asked to log in or to open an account, and no page shows a raw value. Fixed
 * addresses, plus one page of every other kind found by following the lists' own links.
 */
const GROUPS: Record<string, string[]> = {
  "home and account": ["", "/me", "/account", "/pricing", "/search?q=ict", "/contact", "/about", "/work-with-us", "/notices", "/circulars", "/surveys", "/institutions", "/leaderboard"],
  dashboard: ["/dashboard", "/dashboard/certificates", "/dashboard/comments", "/dashboard/courses", "/dashboard/customize", "/dashboard/notes", "/dashboard/notifications", "/dashboard/plan", "/dashboard/points", "/dashboard/profile", "/dashboard/results", "/dashboard/review", "/dashboard/saved", "/dashboard/studio", "/dashboard/trash", "/messages/disha", "/messages/settings"],
  learning: ["/exams", "/exams/join", "/exams/practice", "/courses", "/study", "/study/coach", "/study/pdf", "/study/planner", "/study/quiz-maker", "/study/tutor", "/study/writing", "/tools"],
  "HSC ICT": ["/ict", "/ict/challenges", "/ict/code", "/ict/lab", "/ict/progress", "/ict/tests"],
  "reading and community": ["/blog", "/blog/mine", "/community", "/community/groups", "/community/groups?all=1", "/community/mine", "/quotes", "/documents", "/education"],
};
/** Lists whose own pages are visited too (the first link of each shape). */
const FOLLOW = /^\/(notices|circulars|surveys|courses|exams|tools|ict|blog|community|quotes|documents|education|u)(\/|$)/;
/** Words that only a guest should read, on a button or in a line of its own. */
const ASKS = /লগইন (করুন|করো|করে|করলে)|নিবন্ধন করলেই|অ্যাকাউন্ট খুলুন|\b(log|sign) in to\b|\bsign up\b|create (a |an )?(free )?account/i;

async function wrong(page: Page): Promise<string[]> {
  return page.evaluate((asks) => {
    const re = new RegExp(asks, "i");
    const seen = (el: Element) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.getBoundingClientRect().width > 1 && !el.closest("[inert]");
    const out: string[] = [];
    for (const a of document.querySelectorAll("a[href]")) if (seen(a) && /\/(login|signup)(\?|$)/.test(a.getAttribute("href")!)) out.push(`link to ${a.getAttribute("href")!.split("?")[0]}: ${a.textContent!.trim().slice(0, 60)}`);
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.textContent!.trim();
      const el = n.parentElement;
      // Not what people wrote (posts, lessons, code).
      if (!text || !el || el.closest("script, style, code, pre, textarea, .prose, [data-user-text]") || !seen(el)) continue;
      if (text.length < 220 && re.test(text)) out.push(`asks: ${text.slice(0, 120)}`);
      if (/\bundefined\b|\bNaN\b|\[object Object\]|^\{[a-z]+\}$/.test(text)) out.push(`raw value: ${text.slice(0, 120)}`);
    }
    return [...new Set(out)];
  }, ASKS.source);
}

test.describe("a member is not treated as a guest", () => {
  test.use({ storageState: authFile("student") });
  for (const lang of ["bn", "en"] as const)
    for (const [name, paths] of Object.entries(GROUPS))
      test(`${name} (${lang})`, async ({ page }) => {
        test.setTimeout(180_000);
        watch(page);
        const shapes = new Set<string>();
        const more: string[] = [];
        const visit = async (path: string, follow: boolean) => {
          const res = await page.goto(`/${lang}${path}`, { waitUntil: "load" });
          expect.soft(res?.status(), `/${lang}${path}`).toBeLessThan(500);
          await expect.soft(page.locator("html"), `/${lang}${path} knows its member`).toHaveAttribute("data-account", "in");
          await quiet(page);
          expect.soft(await wrong(page), `/${lang}${path}`).toEqual([]);
          if (!follow) return;
          const links = await page.$$eval("main a[href]", (all) => all.map((a) => (a as HTMLAnchorElement).pathname));
          for (const l of links) {
            const p = l.replace(/^\/(bn|en)(?=\/)/, "");
            const parts = p.split("/");
            const shape = `${parts.slice(1, -1).join("/")}|${parts.length}`;
            if (!FOLLOW.test(p) || paths.includes(p) || shapes.has(shape) || more.length > 14) continue;
            shapes.add(shape);
            more.push(p);
          }
        };
        for (const p of paths) await visit(p, true);
        for (const p of more) await visit(p, false);
      });

  test("the log-in page sends a member on to where they were going", async ({ page }) => {
    await page.goto("/bn/login?next=%2Fbn%2Fpricing");
    await expect(page).toHaveURL(/\/bn\/pricing$/);
    await page.goto("/bn/signup");
    await expect(page).toHaveURL(/\/bn\/dashboard/);
  });

  test("a hiccup of the account check does not sign the page out", async ({ page }) => {
    watch(page);
    await page.goto("/bn/pricing");
    await expect(page.locator("html")).toHaveAttribute("data-account", "in");
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.route("**/api/me", (r) => r.fulfill({ status: 503, body: "{}" }));
    const refused = page.waitForResponse("**/api/me");
    await page.reload();
    await refused;
    await quiet(page);
    await expect(page.locator("html")).toHaveAttribute("data-account", "in");
    await expect(page.locator('main a[href*="/signup"]:visible')).toHaveCount(0);
  });
});
