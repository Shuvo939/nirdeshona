/*
 * Takes the course screens shown in the feature guide and tour (public/images/ict-tour/*.webp).
 * Needs the site on BASE (default http://localhost:3000) and a signed-in, enrolled learner's Playwright
 * state in AUTH. Never point it at the live site. Run: AUTH=state.json npx tsx scripts/ict/tour-shots.mts [id …]
 */
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://localhost:3000";
if (!/localhost|127\.0\.0\.1/.test(base)) throw new Error("local only");
const only = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const ctx = await b.newContext({ storageState: process.env.AUTH, viewport: { width: 360, height: 480 }, deviceScaleFactor: 2, colorScheme: "light" });

const lesson = "/bn/ict/ict-world-bangladesh/virtual-reality";
const top = (p: Page, sel: string, gap = 74) => p.evaluate(([s, g]) => { const e = document.querySelector(s as string); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - (g as number)); }, [sel, gap] as const);
const SHOTS: Record<string, [string, (p: Page) => Promise<unknown>]> = {
  lesson: [lesson, async () => {}],
  check: [lesson, (p) => top(p, '[aria-labelledby="ict-check"]')],
  tests: ["/bn/ict/tests", async () => {}],
  labs: ["/bn/ict/number-system-digital-device/half-adder", (p) => p.evaluate(() => { const s = [...document.querySelectorAll("main svg")].sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0]; scrollTo(0, s.getBoundingClientRect().top + scrollY - 80); })],
  code: ["/bn/ict/lab/c", (p) => top(p, ".cm-editor", 130)],
  tutor: [lesson, (p) => p.evaluate(() => window.dispatchEvent(new CustomEvent("nd:ict-tutor", { detail: {} }))).then(() => p.locator("textarea").last().fill("ভার্চুয়াল রিয়েলিটি সহজ উদাহরণ দিয়ে বোঝাও")) ],
  qa: [lesson, (p) => p.evaluate(() => window.dispatchEvent(new CustomEvent("nd:course-panel", { detail: { kind: "qa" } })))],
  notes: [lesson, (p) => p.evaluate(() => window.dispatchEvent(new CustomEvent("nd:course-panel", { detail: { kind: "notes" } })))],
  study: ["/bn/ict", (p) => p.evaluate(() => window.dispatchEvent(new CustomEvent("nd:ict-tool", { detail: "study" })))],
};
const run = async (id: string) => {
  const [path, act] = SHOTS[id];
  const p = await ctx.newPage();
  await p.goto(base + path, { waitUntil: "load" });
  await p.waitForTimeout(2500);
  await act(p);
  await p.waitForTimeout(2000);
  // No dev badge, no unread count of the test account.
  await p.evaluate(() => {
    document.querySelector("nextjs-portal")?.remove();
    document.querySelectorAll("header button[aria-label] > span, header button > span.absolute").forEach((e) => /^[0-9০-৯+]+$/.test(e.textContent ?? "") && getComputedStyle(e).position === "absolute" && e.remove());
  });
  const png = await p.screenshot();
  const out = await sharp(png).webp({ quality: 72 }).toFile(`public/images/ict-tour/${id}.webp`);
  console.log(id, Math.round(out.size / 1024), "KB");
  await p.close();
};
for (const id of Object.keys(SHOTS).filter((x) => !only.length || only.includes(x))) await run(id);
await b.close();
