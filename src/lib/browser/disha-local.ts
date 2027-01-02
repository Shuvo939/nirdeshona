import { accountKey } from "@/lib/account-storage";
import type { ChatStart } from "@/components/help/use-starters";
import { chatSubject } from "@/lib/help/chat-subject";
import type { Job } from "@/lib/help/intent";
import type { LocalAsk, LocalReply } from "@/lib/help/local";
import { readStyle, type ChatStyle } from "@/lib/help/style";
import type { SeenItem } from "@/lib/help/seen";
import type { At, Reader } from "@/lib/help/shard-rules";

import type { ToWorker } from "./disha-worker";

/*
 * Step 1 of Disha's ladder, on the reader's device: the page's side of disha-worker.ts. Starts when Disha is
 * opened, tells the worker who it loads files for (class, subjects, weak chapters; that never leaves the
 * device), asks it first, and tells the server in batches which answers were given (lib/help/seen.ts).
 */

type Locale = "bn" | "en";
type Send = ToWorker extends infer T ? (T extends { n: number } ? Omit<T, "n"> : never) : never;
let worker: Worker | null | undefined;
let n = 0;
const waiting = new Map<number, (v: unknown) => void>();

function tell<T>(d: Send, ms: number): Promise<T | null> {
  if (worker === undefined) {
    try {
      worker = new Worker(new URL("./disha-worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (e: MessageEvent<{ n: number; out: unknown }>) => {
        waiting.get(e.data.n)?.(e.data.out);
        waiting.delete(e.data.n);
      };
      // An old browser or a blocked file: the server answers everything, as before.
      worker.onerror = () => {
        worker = null;
        for (const done of waiting.values()) done(null);
        waiting.clear();
      };
    } catch {
      worker = null;
    }
  }
  const w = worker;
  if (!w) return Promise.resolve(null);
  const id = ++n;
  return new Promise((done) => {
    const t = setTimeout(() => (waiting.delete(id), done(null)), ms);
    waiting.set(id, (v) => (clearTimeout(t), done(v as T)));
    w.postMessage({ ...d, n: id });
  });
}

/* ---------------------------------------------------------------- the reader */

export type Mine = { level: string | null; group: string | null; subjects: string[]; weak: At[]; courses: At[]; examUntil: number | null; style?: ChatStyle };
type KeptMine = Mine & { at: number; examAt: number };
const DAY = 12 * 3_600_000;
const EXAM_FRESH = 5 * 60_000;
const read = <T>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
};
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode */
  }
};
// Both are wiped with the account's other keys on signing out (lib/account-storage).
const mineKey = (userId: string) => accountKey("nd.sathi.mine", userId);
const latelyKey = (userId: string | null) => (userId ? accountKey("nd.sathi.lately", userId) : "nd-disha-lately");

/** Class, weak chapters and courses twice a day or when the class changed; whether an exam is running every five minutes. */
async function mineOf(userId: string, level: string | null): Promise<Mine | null> {
  const had = read<KeptMine>(mineKey(userId));
  const now = Date.now();
  const whole = !had || now - had.at > DAY || (!!level && had.level !== level);
  if (!whole && now - had.examAt < EXAM_FRESH) return had;
  const res = await fetch(`/api/help/mine${whole ? "" : "?exam"}`, { signal: AbortSignal.timeout(6000), cache: "no-store" }).catch(() => null);
  if (!res?.ok) return null;
  const got = (await res.json()) as Partial<Mine>;
  const mine = { ...had, ...got, examAt: now, at: whole ? now : had!.at } as KeptMine;
  write(mineKey(userId), mine);
  return mine;
}
/** The exam page says so at once, without waiting for the server's word. */
export function examRuns(userId: string | null, until: number | null) {
  const had = userId && read<KeptMine>(mineKey(userId));
  if (had) write(mineKey(userId), { ...had, examUntil: until, examAt: Date.now() });
}

const GUEST_STYLE = "nd-disha-style";
/** How this reader likes the answers; a guest's choice is in this browser only. */
export const styleOf = (userId: string | null): ChatStyle => readStyle(userId ? read<KeptMine>(mineKey(userId))?.style : read(GUEST_STYLE));
export function keepStyle(userId: string | null, style: ChatStyle) {
  if (!userId) return write(GUEST_STYLE, style);
  const had = read<KeptMine>(mineKey(userId));
  if (had) write(mineKey(userId), { ...had, style });
}

/** What their question says about their studies (lib/help/chat-signals.ts), to the interests of their account; never the question. */
export function learnFrom(message: string, job: Job | undefined, before?: string) {
  const path = window.location.pathname;
  void Promise.all([import("@/lib/help/chat-signals"), import("@/lib/feed/signals")])
    .then(([{ signalOf }, { feedSignal }]) => {
      const s = signalOf({ message, job, path, before });
      s?.topics.forEach((topic, i) => feedSignal({ type: "ask", topic, ...(i === 0 && s.stuck && { stuck: s.stuck }) }));
    })
    .catch(() => {});
}

/** What a page is about, from its address and title. */
function pageAbout(): At | null {
  const { pathname, search } = window.location;
  const ict = /^\/(?:bn|en)\/ict(?:\/([^/]+))?/.exec(pathname);
  if (ict) return { level: "hsc", subject: "ict", chapter: ict[1] ?? null };
  const q = new URLSearchParams(search);
  if (q.get("level") || q.get("subject")) return { level: q.get("level"), subject: q.get("subject") };
  const s = chatSubject([document.title], pathname);
  return s === "other" || s === "site" ? null : { subject: s };
}
function lately(userId: string | null, add?: At | null): At[] {
  const old = read<At[]>(latelyKey(userId)) ?? [];
  if (!add?.subject) return old;
  const next = [add, ...old.filter((a) => a.subject !== add.subject)].slice(0, 5);
  write(latelyKey(userId), next);
  return next;
}

type Who = { userId: string | null; level: string | null; locale: Locale };
let now: { who: Who; mine: Mine | null } | null = null;
const idle = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 8000 }) : setTimeout(f, 2500));

/** Disha was opened (or the page changed under it): the first files at once, the rest when the phone has nothing to do. */
export async function openLocal(who: Who): Promise<boolean> {
  const mine = who.userId ? await mineOf(who.userId, who.level) : null;
  now = { who, mine };
  const page = pageAbout();
  const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const reader: Reader = { level: mine?.level ?? who.level ?? null, group: mine?.group ?? null, subjects: mine?.subjects ?? [], page, weak: mine?.weak, courses: mine?.courses, lately: lately(who.userId, page), saver: !!net?.saveData || /2g/.test(net?.effectiveType ?? "") };
  const ok = await tell<boolean>({ do: "open", lang: who.locale, reader, key: JSON.stringify(reader) }, 12_000);
  if (ok) idle(() => void tell({ do: "more" }, 120_000));
  return !!ok;
}

/** The start of an empty chat for a guest; null when the files aren't there. */
export const guestStart = (path: string) => tell<ChatStart>({ do: "start", path }, 6000);

export type Asked = Pick<LocalAsk, "message" | "history" | "of" | "mode" | "hinting">;
/** The answer from this device, or null: ask the server. */
export async function askLocal(a: Asked, who: Who): Promise<(LocalReply & { ref: string }) | null> {
  const t0 = performance.now();
  const known = now && now.who.userId === who.userId ? now.mine : null;
  // The word on a running exam is old: the server decides this one, and the word is renewed meanwhile.
  const stale = who.userId && Date.now() - (read<KeptMine>(mineKey(who.userId))?.examAt ?? 0) > EXAM_FRESH + 60_000;
  if (stale) void openLocal(who);
  const exam = who.userId ? (stale ? undefined : (read<KeptMine>(mineKey(who.userId))?.examUntil ?? null)) : null;
  const order = [...(known?.weak ?? []), ...(known?.courses ?? [])].flatMap((w) => [w.chapter, w.subject ? `/${w.subject}` : null]).filter((x): x is string => !!x);
  const path = window.location.pathname;
  const r = await tell<LocalReply>({ do: "ask", ask: { ...a, locale: who.locale, path, member: !!who.userId, examUntil: exam, level: known?.level ?? who.level, hintFirst: styleOf(who.userId).first === "hint", order } }, 3000);
  const s = chatSubject([a.message], path);
  if (s !== "other" && s !== "site") lately(who.userId, { subject: s });
  if (!r) return null;
  const ref = crypto.randomUUID();
  if (!r.error) {
    const talk = r.source === "smalltalk" || r.source === "chat";
    note({ id: ref, lang: r.lang, source: r.source as SeenItem["source"], of: r.sourceId, q: talk ? undefined : a.message.slice(0, 300), path: path.slice(0, 200), n: r.results === undefined ? undefined : Math.min(50, r.results), ms: Math.round(performance.now() - t0) });
  }
  return { ...r, ref };
}

/* ---------------------------------------------------------------- told in batches */

const queue: SeenItem[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const given = new Set<string>();
/** Was this answer given here, so that the server doesn't know it yet? */
export const isLocal = (ref: string) => given.has(ref);

function note(item: SeenItem) {
  if (item.source) given.add(item.id);
  queue.push(item);
  if (queue.length >= 20) return void flush();
  timer ??= setTimeout(() => void flush(), 60_000);
}
/** Helpful or not, for an answer given here. */
export const rateLocal = (id: string, v: { rate?: boolean; chat?: boolean }) => note({ id, ...v });

async function flush(at?: "end" | "now") {
  if (timer) clearTimeout(timer);
  timer = null;
  const items = queue.splice(0, 30);
  if (!items.length) return;
  const body = JSON.stringify({ items, ...(at === "now" && { now: true }) });
  if (at === "end" && navigator.sendBeacon?.("/api/help/seen", new Blob([body], { type: "application/json" }))) return;
  const res = await fetch("/api/help/seen", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => null);
  // Offline: told when there is a network again.
  if (!res) queue.unshift(...items);
}
/** Before a report: the server must know the answer that is reported. */
export const knownNow = () => flush("now");
if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && void flush("end"));
  window.addEventListener("online", () => void flush());
}
