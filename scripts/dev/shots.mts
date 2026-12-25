/**
 * Screenshots of any pages at 360, 390 and 1280 px (the widths CLAUDE.md asks for), plus a check
 * for sideways overflow and page errors. Run against `npm run start` (or dev) on BASE.
 *
 *   npx tsx scripts/dev/shots.mts /bn/ict /bn/ict/communication-networking/bluetooth
 *   AUTH=1 npx tsx scripts/dev/shots.mts /bn/me          # signed in (run login.ts first)
 *
 * Env: BASE (default http://localhost:3000), CHROME (path to Chrome if Playwright's own isn't installed).
 * Output: .tmp-local/shots/<width>-<path>.png
 */
import { mkdirSync } from "node:fs";

import { chromium } from "playwright";

const base = process.env.BASE ?? "http://localhost:3000";
const paths = process.argv.slice(2);
if (!paths.length) throw new Error("Give one or more paths, e.g. /bn/ict");
mkdirSync(".tmp-local/shots", { recursive: true });
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const w of [360, 390, 1280]) {
  const c = await b.newContext({ viewport: { width: w, height: 800 }, ...(process.env.AUTH ? { storageState: ".tmp-local/auth.json" } : {}) });
  const p = await c.newPage();
  const errs: string[] = [];
  p.on("pageerror", (e) => errs.push(e.message));
  for (const path of paths) {
    const r = await p.goto(base + path, { waitUntil: "networkidle" });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const file = `.tmp-local/shots/${w}${path.replace(/\W+/g, "-")}.png`;
    await p.screenshot({ path: file, fullPage: process.env.FULL === "1" });
    console.log(w, path, r?.status(), over > 1 ? `OVERFLOW ${over}px` : "ok", file);
  }
  if (errs.length) console.log(w, "page errors:", [...new Set(errs)]);
  await c.close();
}
await b.close();
