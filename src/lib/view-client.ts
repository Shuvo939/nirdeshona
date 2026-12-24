/*
 * Browser side of view counting. Pages and feed cards call queueView(); views are sent in small
 * batches (one request for many cards) and on leaving the page with sendBeacon. The server still
 * decides what is a new unique view (one per visitor per item per day); this only avoids sending
 * the same item twice from one browser on one day.
 */

type Item = { type: "article" | "thread" | "tuition" | "tutor" | "help"; id: string };

const pending = new Map<string, Item>();
let timer: number | undefined;
let hooked = false;

const today = () => new Date().toDateString();
const key = (i: Item) => `nd.v:${i.type}:${i.id}:${today()}`;

/** True when this browser already reported the item today. */
export function viewedToday(i: Item): boolean {
  try {
    return localStorage.getItem(key(i)) === "1";
  } catch {
    return false;
  }
}

function send(items: Item[], beacon: boolean) {
  if (!items.length) return;
  const body = JSON.stringify({ items });
  if (beacon && navigator.sendBeacon?.("/api/view", new Blob([body], { type: "text/plain" }))) return;
  fetch("/api/view", { method: "POST", keepalive: true, headers: { "content-type": "text/plain" }, body }).catch(() => {});
}

function flush(beacon = false) {
  window.clearTimeout(timer);
  timer = undefined;
  const items = [...pending.values()];
  pending.clear();
  for (let i = 0; i < items.length; i += 20) send(items.slice(i, i + 20), beacon);
}

/** Report a view. Returns true when it is the first time today from this browser (so the UI may add one). */
export function queueView(i: Item): boolean {
  if (typeof window === "undefined" || navigator.webdriver) return false;
  if (viewedToday(i)) return false;
  try {
    localStorage.setItem(key(i), "1");
  } catch {}
  pending.set(`${i.type}:${i.id}`, i);
  if (!hooked) {
    hooked = true;
    // Forget earlier days' marks so storage doesn't grow.
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith("nd.v:") && !k.endsWith(today())) localStorage.removeItem(k);
    } catch {}
    addEventListener("pagehide", () => flush(true));
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush(true));
  }
  if (pending.size >= 20) flush();
  else if (!timer) timer = window.setTimeout(() => flush(), 2500);
  return true;
}
