/**
 * Every HSC ICT lesson at 360 and 1280 px: status 200, no sideways overflow, no page errors,
 * no figure text that renders smaller than 8 px. Run against a production build (`npm run build && npm run start`).
 *
 *   npx tsx scripts/dev/ict-audit.mts            # all chapters
 *   CH=communication-networking npx tsx scripts/dev/ict-audit.mts
 *
 * Env: BASE (default http://localhost:3000), CHROME.
 */
import { chromium } from "playwright";

import { CHAPTERS } from "../../src/lib/ict/content";

const base = process.env.BASE ?? "http://localhost:3000";
const list = CHAPTERS.filter((c) => !process.env.CH || c.slug === process.env.CH).flatMap((c) => c.lessons.map((l) => `/bn/ict/${c.slug}/${l.slug}`));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const bad: unknown[] = [];
for (const w of [360, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  const errs: string[] = [];
  p.on("pageerror", (e) => errs.push(e.message));
  for (const path of list) {
    const r = await p.goto(base + path, { waitUntil: "load" });
    const res = await p.evaluate(() => {
      const over = document.documentElement.scrollWidth > innerWidth + 1;
      const tiny = [...document.querySelectorAll("figure svg text")].filter((t) => {
        const fs = parseFloat(getComputedStyle(t).fontSize);
        const m = (t as SVGGraphicsElement).getScreenCTM();
        const s = fs * (m ? Math.hypot(m.a, m.b) : 1);
        return s > 0 && s < 8;
      }).length;
      return { over, tiny };
    });
    if (r?.status() !== 200 || res.over || res.tiny) bad.push({ w, path, status: r?.status(), ...res });
  }
  if (errs.length) bad.push({ w, errors: [...new Set(errs)].slice(0, 5) });
  await p.close();
}
await b.close();
console.log(`${list.length} lessons checked.`, bad.length ? bad : "All clear.");
