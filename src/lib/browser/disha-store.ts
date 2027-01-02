/*
 * Conversations with Disha in this browser: signed in, the last ones per account; a guest has one, for
 * this tab. A member's are also kept in the account (/api/help/chats), after an answer and, for those that
 * didn't get there (offline, or older than that), when Disha is opened next; another device has them too; photos never leave this device's copy.
 */
import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { MODES, type TutorMode } from "@/lib/ict/tutor-rules";

import type { Job } from "@/lib/help/intent";
import type { ChatSubject } from "@/lib/help/chat-subject";
import { lean } from "@/lib/help/chat-text";
import type { SkillPart } from "@/lib/help/skill-parts";

import { loadChats, saveChats, type StoredChat } from "./chat-store";

export type DishaCard = { title: string; href: string; sub?: string | null };
export type DishaSource = { title: string; path: string };
export type DishaErrorKey = "quota" | "limit" | "exam" | "busy" | "photo" | "unavailable" | "rejected" | "slow" | "connection" | "pro" | `own_${OwnErrorCode}`;
export type DishaMsg =
  | { id: number; from: "user"; text: string; mode?: TutorMode; code?: boolean; /** Thumbnail of a sent photo, on this device only; the photo itself is kept nowhere. */ pic?: string; photo?: boolean }
  | { id: number; from: "agent"; text: string; /** Their own AI account wrote it. */ own?: boolean; /** What was understood (lib/help/intent.ts). */ job?: Job; skill?: SkillPart; cards?: DishaCard[]; suggestions?: string[]; handoff?: boolean; login?: boolean; sources?: DishaSource[]; error?: DishaErrorKey; /** To rate and report it with (lib/help/replies). */ ref?: string; receipt?: string; /** What an answer like this takes. */ cost?: number; said?: 1 | -1; reported?: boolean; /** The kept answer it is, to tell it another way for free. */ of?: string; /** Shows the server that Disha said this. */ sig?: string; /** It can go on with credits, once they agree. */ offer?: { credits: number; left: number; first: boolean } };

/** `at`: the version the account has; without it the conversation is on this device only. */
export type DishaChatExtra = { at?: string; /** Something was added that the account doesn't have yet. */ dirty?: boolean; /** They gave it a name themselves. */ named?: boolean; subject?: ChatSubject };
export type DishaChat = StoredChat<DishaMsg, DishaChatExtra>;
export type ChatRow = { id: string; title: string; subject: ChatSubject; at: string; pinned?: boolean };

const STORE = "nd.study.disha.v1";
const GUEST = "nd.help.chat.v1";
/** What is being written, and the conversation on screen: per tab. */
export const DRAFT = "nd.sathi.draft";
export const OPEN_CHAT = "nd.sathi.open";
const KEEP = 20;
const BUDGET = 700_000;
/** Told to the chat list, whose row shows the last line. */
export const DISHA_EVENT = "nd:disha-chat";
const changed = () => window.dispatchEvent(new Event(DISHA_EVENT));

/** Conversations from before the course teacher, the study tutor and the helper became one. */
type OldMsg = { who?: string; role?: string; text?: string; err?: boolean; error?: boolean; pic?: string; mode?: TutorMode; code?: boolean; sources?: DishaSource[] };

export function readChats(userId: string): DishaChat[] {
  const now = loadChats<DishaMsg, DishaChatExtra>(STORE, userId);
  if (now.length) return now;
  return ["nd.ict.tutor.v1", "nd.study.tutor.v2"]
    .flatMap((k) => loadChats<OldMsg, undefined>(k, userId))
    .map((c) => ({
      ...c,
      msgs: c.msgs
        .filter((m) => typeof m.text === "string" && !m.err && !m.error)
        .map((m, id): DishaMsg => (m.who === "me" || m.role === "user" ? { id, from: "user", text: m.text!, mode: m.mode === "explain" ? undefined : m.mode, code: m.code, pic: m.pic } : { id, from: "agent", text: m.text!, sources: m.sources })),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, KEEP);
}

export function writeChats(userId: string, list: DishaChat[]) {
  saveChats(STORE, userId, list, KEEP, BUDGET);
  // Once here, the old copies are gone too, so a deleted conversation never comes back from them.
  saveChats("nd.ict.tutor.v1", userId, [], 1, 10);
  saveChats("nd.study.tutor.v2", userId, [], 1, 10);
  changed();
}

export function guestChat(): DishaMsg[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(GUEST) ?? "[]") as (DishaMsg & { failed?: string })[];
    return Array.isArray(v) ? v.filter((m) => m && typeof m.text === "string" && !m.failed) : [];
  } catch {
    return [];
  }
}
export function keepGuest(msgs: DishaMsg[]) {
  try {
    sessionStorage.setItem(GUEST, JSON.stringify(msgs));
  } catch {}
  changed();
}
export function clearGuest() {
  try {
    sessionStorage.removeItem(GUEST);
  } catch {}
  changed();
}

/** The last line of the latest conversation and when it was written, for the chat list. */
export function lastLine(userId: string): { text: string; mine: boolean; at: number } | null {
  const c = readChats(userId)[0];
  const m = c?.msgs[c.msgs.length - 1];
  return c && m?.text ? { text: m.text.replace(/[*_`#>|[\]$]|\(\/[^)]*\)/g, "").replace(/\s+/g, " ").trim().slice(0, 90), mine: m.from === "user", at: c.updatedAt } : null;
}

/* ------------------------------------------------------------------ the copy in the account */

const API = "/api/help/chats";
const isUuid = (id: string) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
/** An id the account can keep it under. */
export const newDishaId = () => crypto.randomUUID();
export const keepableId = (id: string) => (isUuid(id) ? id : newDishaId());

/** Has the account's copy nothing that this device doesn't have? (Its first ones may be left out there or here.) */
export function holds(mine: Pick<DishaMsg, "from" | "text">[], theirs: Pick<DishaMsg, "from" | "text">[]): boolean {
  const start = theirs.length ? mine.findIndex((m) => m.from === theirs[0].from && m.text === theirs[0].text) : 0;
  return start >= 0 && theirs.every((m, i) => mine[start + i]?.from === m.from && mine[start + i].text === m.text);
}

/** The account lacks something of this one. */
const waits = (c: DishaChat) => (!c.extra?.at || !!c.extra.dirty) && c.msgs.some((m) => m.from === "agent" && !m.error);
let line: Promise<unknown> = Promise.resolve();
/**
 * Keeps this conversation in the account, one after the other. Written on another device meanwhile: this
 * one goes on as a conversation of its own, and `onMoved` hears its new id. Offline: it stays here and goes
 * along with the next answer.
 */
export function syncChat(userId: string, id: string, onMoved: (to: string) => void, leaving = false): Promise<void> {
  const run = async () => {
    const c = readChats(userId).find((x) => x.id === id);
    if (!c || !isUuid(id) || !waits(c)) return;
    const msgs = lean(c.msgs).map((m) => (m.from === "user" ? { ...m, mode: m.mode && MODES.includes(m.mode) ? m.mode : undefined, pic: undefined, photo: m.pic || m.photo ? true : undefined } : m));
    const put = (as: string, base?: string) => {
      const body = JSON.stringify({ id: as, title: c.title || "…", subject: c.extra?.subject ?? "other", msgs, base });
      // The page is going away: a small enough one still gets there (the browser's limit is 64 KB); a bigger one goes next time.
      const keepalive = leaving && new TextEncoder().encode(body).length < 60_000;
      return fetch(API, { method: "PUT", headers: { "content-type": "application/json" }, body, keepalive }).catch(() => null);
    };
    let as = id;
    let r = await put(as, c.extra?.at);
    if (r?.status === 409) {
      // Sent while the page was closing, it got there but the answer never came back here: still the same conversation.
      const kept = await fetch(`${API}?id=${id}`).then((x) => (x.ok ? (x.json() as Promise<{ chat?: { at: string; msgs: DishaMsg[] } }>) : null)).catch(() => null);
      if (kept?.chat && holds(c.msgs, kept.chat.msgs)) r = await put(as, kept.chat.at);
    }
    if (r?.status === 409) {
      as = newDishaId();
      r = await put(as);
    }
    const at = r?.ok ? ((await r.json().catch(() => null)) as { at?: string } | null)?.at : undefined;
    if (!at) return;
    // Written in again while this was on its way: that part still has to go.
    writeChats(userId, readChats(userId).map((x) => (x.id === id ? { ...x, id: as, extra: { ...x.extra, at, dirty: x.updatedAt > c.updatedAt } } : x)));
    if (as !== id) onMoved(as);
  };
  const next = line.then(run, run);
  line = next.catch(() => {});
  return next;
}

/*
 * Not at every message: once nothing has been said for a while, or when the page is left. Until then it is on this
 * device only, and what didn't get there goes the next time Disha is opened.
 */
const PAUSE = 12_000;
let soon: { key: string; timer: number; go: (leaving?: boolean) => void } | null = null;
export function syncSoon(userId: string, id: string, onMoved: (to: string) => void) {
  const key = `${userId}:${id}`;
  if (soon) {
    clearTimeout(soon.timer);
    // Another conversation waited: that one goes now.
    if (soon.key !== key) soon.go();
  }
  const go = (leaving = false) => {
    if (soon?.key === key) soon = null;
    void syncChat(userId, id, onMoved, leaving).catch(() => {});
  };
  soon = { key, go, timer: window.setTimeout(go, PAUSE) };
}
/** What waits goes now. */
export function syncNow(leaving = false) {
  if (!soon) return;
  clearTimeout(soon.timer);
  soon.go(leaving);
}

/* A temporary conversation: only in the memory of this page, never in the browser's storage or the account. */
let passing: { who: string | null; msgs: DishaMsg[] } | null = null;
export const tempChat = (who: string | null): DishaMsg[] | null => (passing?.who === who ? passing.msgs : null);
export function keepTemp(who: string | null, msgs: DishaMsg[] | null) {
  passing = msgs && { who, msgs };
}

/** Sends what the account doesn't have yet. No request when nothing waits. */
export async function syncWaiting(userId: string, onMoved: (from: string, to: string) => void): Promise<void> {
  for (const { id } of readChats(userId).filter(waits)) {
    // One from an older version of the site gets an id the account can keep it under.
    const as = keepableId(id);
    if (as !== id) {
      writeChats(userId, readChats(userId).map((c) => (c.id === id ? { ...c, id: as } : c)));
      onMoved(id, as);
    }
    await syncChat(userId, as, (to) => onMoved(as, to)).catch(() => {});
  }
}

/** The account's list; null when it can't be had now. */
export async function accountChats(q = "", signal?: AbortSignal): Promise<ChatRow[] | null> {
  const r = await fetch(`${API}${q ? `?q=${encodeURIComponent(q)}` : ""}`, { signal }).catch(() => null);
  return r?.ok ? (((await r.json().catch(() => null)) as { chats?: ChatRow[] } | null)?.chats ?? null) : null;
}

/** One conversation from the account, kept here too. "gone": it was deleted on another device. */
export async function accountChat(userId: string, id: string): Promise<DishaChat | "gone" | null> {
  const r = await fetch(`${API}?id=${id}`).catch(() => null);
  if (r?.status === 404) return "gone";
  const c = r?.ok ? ((await r.json().catch(() => null)) as { chat?: ChatRow & { msgs: DishaMsg[] } } | null)?.chat : null;
  if (!c) return null;
  const old = readChats(userId);
  const had = old.find((x) => x.id === id);
  // Thumbnails are only on the device they were sent from.
  const msgs = c.msgs.map((m) => (m.from === "user" && m.photo ? { ...m, pic: (had?.msgs.find((x) => x.id === m.id && x.from === "user" && x.text === m.text && "pic" in x) as { pic?: string } | undefined)?.pic } : m) as DishaMsg);
  const chat: DishaChat = { id, title: c.title, updatedAt: Date.parse(c.at), msgs, extra: { at: c.at, subject: c.subject } };
  writeChats(userId, [chat, ...old.filter((x) => x.id !== id)]);
  return chat;
}

/** To the Trash; false when the account couldn't be told, so nothing is removed. */
export const trashAccountChat = (id: string) => fetch(`${API}?id=${id}`, { method: "DELETE" }).then((r) => r.ok).catch(() => false);

/** Every one to the Trash, and off this device. */
export async function trashAllAccountChats(userId: string): Promise<boolean> {
  if (!(await fetch(`${API}?all=1`, { method: "DELETE" }).then((r) => r.ok).catch(() => false))) return false;
  writeChats(userId, []);
  return true;
}
/** A name, or to the top of the list. One that is only on this device goes to the account first. */
export async function labelAccountChat(userId: string, id: string, v: { title?: string; pinned?: boolean }): Promise<boolean> {
  const ok = await fetch(API, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...v }) }).then((r) => r.ok).catch(() => false);
  if (ok && v.title) writeChats(userId, readChats(userId).map((c) => (c.id === id ? { ...c, title: v.title!, extra: { ...c.extra, named: true } } : c)));
  return ok;
}
/** All conversations of the account, asked for in parts; null when one of them didn't come. */
export async function everyChat(): Promise<{ title: string; at: string; msgs: DishaMsg[] }[] | null> {
  const out: { title: string; at: string; msgs: DishaMsg[] }[] = [];
  for (let part = 0; part < 20; part++) {
    const r = await fetch(`${API}?part=${part}`).then((x) => (x.ok ? (x.json() as Promise<{ chats: typeof out; more: boolean }>) : null)).catch(() => null);
    if (!r) return null;
    out.push(...r.chats);
    if (!r.more) break;
  }
  return out;
}

/** What is on this device and in the account as one list, newest first. A kept one the account no longer has was deleted elsewhere;
 * without the account's list (`null`: on its way, offline), and for what was written after it was read (`since`), that can't be said. */
export function mergeChats(here: DishaChat[], list: ChatRow[] | null, since = Infinity): { rows: (Omit<ChatRow, "at"> & { at: number; pinned: boolean; /** On this device only. */ here: boolean; /** The account doesn't have all of it. */ waiting: boolean; fresh: boolean })[]; gone: string[] } {
  const account = list ?? [];
  const unsaid = (c: DishaChat) => !!c.extra?.at && (!list || c.updatedAt >= since);
  const known = new Map(account.map((r) => [r.id, r]));
  const local = new Map(here.map((c) => [c.id, c]));
  const gone = here.filter((c) => c.extra?.at && !known.has(c.id) && !unsaid(c)).map((c) => c.id);
  const rows = [
    ...account.map((r) => {
      const c = local.get(r.id);
      return { id: r.id, title: r.title, subject: r.subject, at: Date.parse(r.at), pinned: !!r.pinned, here: false, waiting: !!c && waits(c) && !!c.extra?.at, fresh: !!c && (c.extra?.at === r.at || !!c.extra?.dirty) };
    }),
    ...here.filter((c) => !known.has(c.id) && !c.extra?.at).map((c) => ({ id: c.id, title: c.title, subject: c.extra?.subject ?? ("other" as const), at: c.updatedAt, pinned: false, here: true, waiting: waits(c), fresh: true })),
    ...here.filter((c) => !known.has(c.id) && unsaid(c)).map((c) => ({ id: c.id, title: c.title, subject: c.extra?.subject ?? ("other" as const), at: c.updatedAt, pinned: false, here: false, waiting: waits(c), fresh: false })),
  ];
  return { rows: rows.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at), gone };
}
