/*
 * Conversations with Disha, kept in this browser only: signed in, the last ones per account; a guest
 * has one, for this tab. Nothing is sent to the server except with a question.
 */
import type { TutorMode } from "@/lib/ict/tutor-rules";

import { loadChats, saveChats, type StoredChat } from "./chat-store";

export type DishaCard = { title: string; href: string; sub?: string | null };
export type DishaSource = { title: string; path: string };
export type DishaErrorKey = "quota" | "exam" | "busy" | "photo" | "unavailable" | "rejected" | "slow" | "connection" | "pro";
export type DishaMsg =
  | { id: number; from: "user"; text: string; mode?: TutorMode; code?: boolean; /** Thumbnail of a sent photo; the photo itself is kept nowhere. */ pic?: string }
  | { id: number; from: "agent"; text: string; cards?: DishaCard[]; suggestions?: string[]; handoff?: boolean; login?: boolean; sources?: DishaSource[]; error?: DishaErrorKey; /** To rate and report it with (lib/help/replies). */ ref?: string; receipt?: string; said?: 1 | -1; reported?: boolean };

const STORE = "nd.study.disha.v1";
const GUEST = "nd.help.chat.v1";
const KEEP = 20;
const BUDGET = 700_000;
/** Told to the chat list, whose row shows the last line. */
export const DISHA_EVENT = "nd:disha-chat";
const changed = () => window.dispatchEvent(new Event(DISHA_EVENT));

/** Conversations from before the course teacher, the study tutor and the helper became one. */
type OldMsg = { who?: string; role?: string; text?: string; err?: boolean; error?: boolean; pic?: string; mode?: TutorMode; code?: boolean; sources?: DishaSource[] };

export function readChats(userId: string): StoredChat<DishaMsg>[] {
  const now = loadChats<DishaMsg, undefined>(STORE, userId);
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

export function writeChats(userId: string, list: StoredChat<DishaMsg>[]) {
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
