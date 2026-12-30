import { expect, type Locator, type Page, type Request } from "@playwright/test";

/* What tests wait for instead of a fixed time: something that has really happened. */

/** Until this device has kept `text` (localStorage or IndexedDB): the tool's own delay before saving is over. */
export async function kept(page: Page, text: string) {
  // (`waitForFunction` would take the promise itself for a yes.)
  await expect
    .poll(
      () => page.evaluate(async (t) => {
      if (Object.values({ ...localStorage }).some((v) => v.includes(t))) return true;
      for (const { name } of await indexedDB.databases()) {
        const db = await new Promise<IDBDatabase | null>((done) => {
          const r = indexedDB.open(name!);
          r.onsuccess = () => done(r.result);
          r.onerror = () => done(null);
        });
        if (!db) continue;
        try {
          for (const store of db.objectStoreNames) {
            const rows = await new Promise<unknown[]>((done) => {
              const r = db.transaction(store).objectStore(store).getAll();
              r.onsuccess = () => done(r.result);
              r.onerror = () => done([]);
            });
            // Files are left out: only the words around them are looked through.
            if (JSON.stringify(rows, (_, v) => (ArrayBuffer.isView(v) || v instanceof ArrayBuffer || v instanceof Blob ? null : v)).includes(t)) return true;
          }
        } finally {
          db.close();
        }
      }
      return false;
      }, text),
      { message: `kept on the device: ${text}`, intervals: [100], timeout: 15_000 },
    )
    .toBe(true);
}

/** Until it stands still (a window has slid in), so that it can be measured. */
export async function still(what: Locator) {
  // What moves it (a sheet sliding in) has come to its end first; two pictures alike could also be the moment before it starts.
  await drawn(what.page());
  await what.page().evaluate(() => Promise.all(document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)).map((a) => a.finished.catch(() => {}))));
  await (await what.elementHandle())!.waitForElementState("stable");
}

/** Two pictures of the screen later: whatever a scroll or a tap does at once has been done. */
export const drawn = (page: Page) => page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

const open = new WeakMap<Page, { now: Set<Request>; last: number }>();
/** Counts the page's requests from now on, for `quiet`. */
export function watch(page: Page) {
  if (open.has(page)) return;
  const s = { now: new Set<Request>(), last: Date.now() };
  open.set(page, s);
  page.on("request", (r) => (s.now.add(r), (s.last = Date.now())));
  const over = (r: Request) => (s.now.delete(r), (s.last = Date.now()));
  page.on("requestfinished", over);
  page.on("requestfailed", over);
  page.on("framenavigated", (f) => f === page.mainFrame() && (s.now.clear(), (s.last = Date.now())));
}
/** Until the page asks for nothing more (Playwright's own "networkidle" always waits half a second, on every page). */
export async function quiet(page: Page, still = 150) {
  const s = open.get(page);
  if (!s) throw new Error("watch(page) comes before the page is opened");
  const end = Date.now() + 15_000;
  while (Date.now() < end && (s.now.size || Date.now() - s.last < still)) await new Promise((r) => setTimeout(r, 25));
}
