import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

/*
 * Every page of every course, opened by a learner who is in it: errors, sideways scroll, words that stay "loading", closed doors,
 * empty pages and dead links. Hundreds of pages, so only when asked for:
 *   gh workflow run ci.yml --ref <branch> -f every_page=true
 */
test.skip(!process.env.EVERY_PAGE, "asked for by hand");
test.use({ storageState: authFile("student"), viewport: { width: 360, height: 780 } });

const PARTS = 8;
const COURSES = ["/ict", "/english-1st", "/english-2nd"];
const WAITING = /(খুলছে|আসছে|আনছি|লোড হচ্ছে|Loading|Opening)…/;

async function look(page: Page, url: string): Promise<{ bad: string[]; links: string[] }> {
  const bad = new Set<string>();
  const onError = (e: Error) => void bad.add(`error ${e.message.slice(0, 160)}`);
  const onAnswer = (r: import("@playwright/test").Response) => void (r.status() >= 400 && new URL(r.url()).host === new URL(page.url() || "http://x").host && bad.add(`${r.status()} ${new URL(r.url()).pathname}`));
  page.on("pageerror", onError);
  page.on("response", onAnswer);
  let links: string[] = [];
  try {
    await page.setViewportSize({ width: 360, height: 780 });
    const r = await page.goto(url, { timeout: 45_000 });
    if (r?.status() !== 200) bad.add(`status ${r?.status()}`);
    const main = () => page.evaluate(() => (document.querySelector("main") ?? document.body).innerText);
    const settled = await expect.poll(async () => WAITING.test(await main()) || (await main()).length < 100 || (await page.locator("[data-enrol-wall]:visible").count()) > 0, { timeout: 15_000, intervals: [300, 500, 1000] }).toBe(false).then(() => true, () => false);
    if (!settled) bad.add(`stays closed or waiting: ${(await main()).match(WAITING)?.[0] ?? ((await main()).length < 100 ? "nearly empty" : "enrol")}`);
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 780 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 1) bad.add(`${over}px too wide at ${width}`);
    }
    const seen = await page.evaluate(() => {
      const main = document.querySelector("main") ?? document.body;
      return {
        h1: document.querySelectorAll("h1").length,
        odd: main.innerText.match(/\bundefined\b(?! (?:reference|symbol))|\[object |\bNaN\b|\{[a-z]\}/)?.[0],
        nameless: [...main.querySelectorAll("button, a[href]")].filter((b) => (b as HTMLElement).offsetParent && !(b.textContent?.trim() || b.getAttribute("aria-label") || b.getAttribute("title") || b.querySelector("img[alt]:not([alt=''])"))).length,
        links: [...main.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href")!.split("#")[0]),
      };
    });
    if (seen.h1 !== 1) bad.add(`${seen.h1} main headings`);
    if (seen.odd) bad.add(`says "${seen.odd}"`);
    if (seen.nameless) bad.add(`${seen.nameless} buttons or links without a name`);
    links = seen.links;
  } catch (e) {
    bad.add(`not opened: ${String(e).slice(0, 160)}`);
  }
  page.off("pageerror", onError);
  page.off("response", onAnswer);
  return { bad: [...bad], links };
}

for (let part = 0; part < PARTS; part++)
  test(`course pages ${part + 1} of ${PARTS}`, async ({ page, request, baseURL }) => {
    test.setTimeout(15 * 60_000);
    for (const c of COURSES) {
      await page.goto(`/bn${c}/plan`);
      const wall = page.locator("[data-enrol]").first();
      await expect(wall.or(page.getByRole("tab").first()).first()).toBeVisible({ timeout: 45_000 });
      if (await wall.isVisible()) await wall.click();
      await expect(page.getByRole("tab").first()).toBeVisible({ timeout: 45_000 });
    }
    const map = await (await request.get("/sitemap/courses-1.xml")).text();
    const all = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    // All Bangla pages, and every fifth English one.
    const urls = [...all.filter((u) => u.startsWith("/bn/")), ...all.filter((u) => u.startsWith("/en/")).filter((_, i) => i % 5 === 0)];
    expect(urls.length).toBeGreaterThan(400);
    const found: string[] = [];
    const links = new Set<string>();
    for (const u of urls.filter((_, i) => i % PARTS === part)) {
      const { bad, links: on } = await look(page, u);
      if (bad.length) found.push(`${u}: ${bad.join(" | ")}`);
      on.forEach((l) => links.add(l));
    }
    const known = new Set(all);
    for (const l of links) {
      if (known.has(l) || l.startsWith("/api/")) continue;
      const r = await request.get(new URL(l, baseURL).href, { maxRedirects: 3 }).catch(() => null);
      if (!r || r.status() >= 400) found.push(`dead link ${l} (${r?.status() ?? "no answer"})`);
    }
    expect(found, found.join("\n")).toEqual([]);
  });
