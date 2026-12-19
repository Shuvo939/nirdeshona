/*
 * Conversations kept on this device for the study tools (AI tutor, PDF assistant). Per account
 * (lib/account-storage: the key carries the user id, and signing out wipes it), newest first, a few
 * at most and under a size budget so localStorage never fills up. Nothing is sent to the server.
 * The trimming is pure (fitConversations) and tested; the read/write wrappers never throw.
 */
import { accountKey } from "@/lib/account-storage";

export type StoredChat<M, X = undefined> = { id: string; title: string; updatedAt: number; msgs: M[]; extra?: X };

/** Newest first, at most `max` conversations and roughly `budget` characters of JSON in all. */
export function fitConversations<T extends { updatedAt: number }>(list: T[], max: number, budget: number): T[] {
  const sorted = [...list].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, max);
  const out: T[] = [];
  let size = 2;
  for (const c of sorted) {
    const n = JSON.stringify(c).length + 1;
    if (out.length && size + n > budget) break;
    out.push(c);
    size += n;
  }
  return out;
}

/** A conversation title from its first question: one line, at most 60 characters. */
export function chatTitle(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > 60 ? `${line.slice(0, 57).trimEnd()}…` : line;
}

export function newChatId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function loadChats<M, X>(base: string, userId: string): StoredChat<M, X>[] {
  try {
    const raw = JSON.parse(localStorage.getItem(accountKey(base, userId)) ?? "[]");
    return Array.isArray(raw) ? (raw as StoredChat<M, X>[]).filter((c) => c && typeof c.id === "string" && Array.isArray(c.msgs)) : [];
  } catch {
    return [];
  }
}

/** Saves the list (trimmed); if the browser still refuses, drops the heavy extras and tries again. */
export function saveChats<M, X>(base: string, userId: string, list: StoredChat<M, X>[], max: number, budget: number): void {
  const key = accountKey(base, userId);
  try {
    localStorage.setItem(key, JSON.stringify(fitConversations(list, max, budget)));
  } catch {
    try {
      localStorage.setItem(key, JSON.stringify(fitConversations(list.map((c) => ({ ...c, extra: undefined })), max, budget)));
    } catch {
      /* private mode or full: the conversation stays for this visit only */
    }
  }
}
