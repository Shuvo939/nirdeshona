/*
 * Attention: decides when a reader has really seen something, so view counts mean "read", not
 * "scrolled past". Used by feed cards (many per screen) and by item pages.
 *
 * A card earns seen-time only while all of these hold:
 *   - it is in focus: at least half of it is on screen, or it fills at least 40 % of the screen,
 *     and it is not just a sliver at the very top or bottom edge;
 *   - the page is visible and the reader is not flinging (scrolling faster than about one
 *     screen per second) — a flick past a card is not reading it;
 *   - the reader was active recently (scroll, touch, key, mouse in the last 45 s): a phone left
 *     on the table does not keep counting.
 * Time adds up across short pauses, so stopping on a card twice for a second counts.
 * The time needed grows with the text, like real reading: at least 5 s, a long post up to 15 s
 * (Shuvo's rule, Dec 2026: a few seconds in the feed is not a view).
 * A deliberate action on the card itself (a real click or tap on a button: like, comment, see more)
 * counts at once, except on controls marked data-no-view (hide, report). Following a link does not:
 * opening the post counts it on its own page (ViewBeacon), once the page is really on screen.
 */

export type Box = { top: number; bottom: number; height: number };

/** Share of the element that is on screen (0–1) and share of the screen it fills. */
export function visibleShare(r: Box, viewport: number): { ofItem: number; ofScreen: number } {
  const shown = Math.max(0, Math.min(r.bottom, viewport) - Math.max(r.top, 0));
  return { ofItem: r.height > 0 ? shown / r.height : 0, ofScreen: viewport > 0 ? shown / viewport : 0 };
}

/** In the reader's focus: mostly on screen (or filling a good part of it), not only at an edge. */
export function inFocus(r: Box, viewport: number): boolean {
  const { ofItem, ofScreen } = visibleShare(r, viewport);
  if (ofItem < 0.5 && ofScreen < 0.4) return false;
  // The visible part must reach into the middle 80 % of the screen.
  const top = Math.max(r.top, 0);
  const bottom = Math.min(r.bottom, viewport);
  return bottom > viewport * 0.1 && top < viewport * 0.9;
}

/** Scrolling faster than ~1.1 screens per second is skimming, not reading. */
export function isFlinging(dy: number, dtMs: number, viewport: number): boolean {
  if (dtMs <= 0) return false;
  return Math.abs(dy) / dtMs > (viewport * 1.1) / 1000;
}

/** Seen-time needed for a text of this many characters: 5 s to 15 s (about 40 characters a second after 3 s). */
export function requiredMs(chars: number): number {
  return Math.round(Math.min(15_000, Math.max(5000, 3000 + chars * 25)));
}

export const ACTIVE_WINDOW_MS = 45_000;
const TICK_MS = 200;

type Entry = { el: Element; need: number; got: number; near: boolean; done: () => void; onClick: (e: Event) => void };

const entries = new Map<Element, Entry>();
let io: IntersectionObserver | null = null;
let timer: number | undefined;
let lastY = 0;
let lastT = 0;
let lastActive = 0;
let started = false;

// Controls that act on the card itself. Links are left out on purpose (see the top of this file).
const INTERACTIVE = "button,[role=button],summary,input,textarea,select,label";

function finish(e: Entry) {
  untrack(e.el);
  e.done();
}

function tick() {
  const now = performance.now();
  const vh = window.innerHeight;
  const y = window.scrollY;
  const fling = isFlinging(y - lastY, now - lastT, vh);
  const dt = Math.min(now - lastT, 1000);
  lastY = y;
  lastT = now;
  if (document.visibilityState !== "visible" || fling || Date.now() - lastActive > ACTIVE_WINDOW_MS) return;
  for (const e of entries.values()) {
    if (!e.near) continue;
    if (!inFocus(e.el.getBoundingClientRect(), vh)) continue;
    e.got += dt;
    if (e.got >= e.need) finish(e);
  }
}

function start() {
  if (started) return;
  started = true;
  lastY = window.scrollY;
  lastT = performance.now();
  lastActive = Date.now();
  const active = () => {
    lastActive = Date.now();
  };
  for (const ev of ["scroll", "pointerdown", "pointermove", "keydown", "touchstart", "wheel"]) addEventListener(ev, active, { passive: true, capture: true });
  io = new IntersectionObserver((list) => {
    for (const x of list) {
      const e = entries.get(x.target);
      if (e) e.near = x.isIntersecting;
    }
  });
}

function ensureTimer() {
  if (timer === undefined && entries.size) timer = window.setInterval(tick, TICK_MS);
  if (timer !== undefined && !entries.size) {
    window.clearInterval(timer);
    timer = undefined;
  }
}

/** Calls `onSeen` once, when the reader has really looked at `el` (or acted on it). Returns a cleanup. */
export function track(el: Element, opts: { chars?: number; minMs?: number; onSeen: () => void }): () => void {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) return () => {};
  start();
  untrack(el);
  const onClick = (ev: Event) => {
    // Only real, deliberate actions: not script-made events, not plain taps on text.
    if (!ev.isTrusted) return;
    if (!(ev.target instanceof Element)) return;
    const control = ev.target.closest(INTERACTIVE);
    if (!control || control.closest("a")) return;
    // Hiding or reporting is an action on the card, but not a sign it was read.
    if (ev.target.closest("[data-no-view]")) return;
    const e = entries.get(el);
    if (e) finish(e);
  };
  const e: Entry = { el, need: opts.minMs ?? requiredMs(opts.chars ?? 0), got: 0, near: false, done: opts.onSeen, onClick };
  entries.set(el, e);
  el.addEventListener("click", onClick, { capture: true });
  io!.observe(el);
  ensureTimer();
  return () => untrack(el);
}

function untrack(el: Element) {
  const e = entries.get(el);
  if (!e) return;
  entries.delete(el);
  el.removeEventListener("click", e.onClick, { capture: true });
  io?.unobserve(el);
  ensureTimer();
}
