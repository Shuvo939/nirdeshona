"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { getDict } from "@/lib/i18n/dict";
import { getMessagesFrom, hideConversation, listBlocked, markThreadRead, sendMessage, setBlock, setMessagesFrom, startConversation, type ThreadMessage } from "@/lib/messages";
import { BodyInput, MESSAGES_FROM } from "@/lib/messages/rules";
import { flagForReview, screenFor } from "@/lib/moderation";

/*
 * Private messages. Every action works only on the caller's own conversations (lib/messages checks).
 */

type Err = { ok?: false; error: string };
const L = (l: string) => (l === "en" ? "en" : "bn") as "bn" | "en";
const E = (locale: string, code: string): Err => {
  const errors = getDict(L(locale)).messages.errors as Record<string, string>;
  return { error: errors[code] ?? errors.error };
};
const id = z.string().min(1).max(80);

/** Open (or create) the conversation with another member; returns its id. */
export async function openConversation(otherId: string, locale: string): Promise<{ ok: true; id: string } | Err> {
  const me = await getSessionUser();
  if (!me) return E(locale, "login");
  if (!id.safeParse(otherId).success) return E(locale, "unavailable");
  if (await rateLimited("normal", `dm-open:${me.id}`)) return E(locale, "rate");
  const r = await startConversation(me.id, otherId);
  return r.ok ? { ok: true, id: r.id } : E(locale, r.error);
}

export async function sendDirectMessage(conversationId: string, body: string, locale: string): Promise<{ ok: true; message: ThreadMessage; care?: boolean } | Err> {
  const me = await getSessionUser();
  if (!me) return E(locale, "login");
  if (!z.uuid().safeParse(conversationId).success) return E(locale, "not_found");
  const b = BodyInput.safeParse(body);
  if (!b.success) return E(locale, "error");
  if (await rateLimited("normal", `dm:${me.id}`)) return E(locale, "rate");
  const m = await screenFor(me, "message", b.data, locale);
  if (!m.ok) return { error: m.error };
  const r = await sendMessage(me.id, conversationId, b.data);
  if (r.ok && m.flag) await flagForReview("message", r.message.id);
  return r.ok ? { ok: true, message: r.message, care: m.care } : E(locale, r.error);
}

/** The open thread got a live message: mark it read (the sender sees "seen"). */
export async function markConversationRead(conversationId: string): Promise<{ ok: boolean }> {
  const me = await getSessionUser();
  if (!me || !z.uuid().safeParse(conversationId).success) return { ok: false };
  return { ok: await markThreadRead(me.id, conversationId) };
}

export async function hideDirectConversation(conversationId: string, locale: string): Promise<{ ok: true } | Err> {
  const me = await getSessionUser();
  if (!me) return E(locale, "login");
  if (!z.uuid().safeParse(conversationId).success || !(await hideConversation(me.id, conversationId))) return E(locale, "not_found");
  revalidatePath("/[lang]/messages", "page");
  return { ok: true };
}

export async function blockMember(otherId: string, on: boolean, locale: string): Promise<{ ok: true } | Err> {
  const me = await getSessionUser();
  if (!me) return E(locale, "login");
  if (!id.safeParse(otherId).success || !(await setBlock(me.id, otherId, on))) return E(locale, "error");
  revalidatePath("/[lang]/messages", "layout");
  return { ok: true };
}

export async function saveMessagesFrom(value: string, locale: string): Promise<{ ok: true } | Err> {
  const me = await getSessionUser();
  if (!me) return E(locale, "login");
  const v = z.enum(MESSAGES_FROM).safeParse(value);
  if (!v.success) return E(locale, "error");
  await setMessagesFrom(me.id, v.data);
  return { ok: true };
}

/** Settings for the chat popup (who may write, blocked people), read in the browser. */
export async function messageSettingsState(): Promise<{ value: string; blocked: { id: string; name: string }[] } | null> {
  const me = await getSessionUser();
  if (!me) return null;
  const [value, blocked] = await Promise.all([getMessagesFrom(me.id), listBlocked(me.id)]);
  return { value, blocked: blocked.map((b) => ({ id: b.id, name: b.name })) };
}
