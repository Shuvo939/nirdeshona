"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { ActionError, actionUser } from "@/lib/auth/action";
import { rateLimited } from "@/lib/edge";
import { screenFor } from "@/lib/moderation";
import { createSet, deleteSet, putInSet, SET_NAME_MAX, updateSet } from "@/lib/quotes/collections";
import { setQuoteHour } from "@/lib/quotes/daily";
import { QUOTE_HOURS } from "@/lib/quotes/days";
import { keepPicture } from "@/lib/quotes/share-picture";
import { quotePath } from "@/lib/quotes/path";
import { decideSubmission, submitQuote } from "@/lib/quotes/submit";

/*
 * What a reader does with quotes beyond liking and saving (api/quotes): collections, sending one in, the hour of
 * the daily quote. And staff deciding what members sent.
 */
type Err = { ok?: false; error: string; /** Why the content filter said no, in the reader's language. */ message?: string };
const Id = z.uuid();
const Name = z.string().trim().min(1).max(SET_NAME_MAX);

async function me() {
  try {
    return await actionUser();
  } catch (e) {
    if (e instanceof ActionError) return null;
    throw e;
  }
}

export async function newCollection(name: string, quoteId: string | null, locale: string): Promise<{ ok: true; id: string } | Err> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const n = Name.safeParse(name);
  if (!n.success || (quoteId && !Id.safeParse(quoteId).success)) return { error: "invalid" };
  const mod = await screenFor(user, "name", n.data, locale);
  if (!mod.ok) return { error: "words", message: mod.error };
  const id = await createSet(user.id, n.data);
  if (id === "full") return { error: "full" };
  if (quoteId) await putInSet(user.id, id, quoteId, true);
  return { ok: true, id };
}

export async function changeCollection(id: string, to: { name?: string; isPublic?: boolean }, locale: string): Promise<{ ok: true } | Err> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const p = z.object({ name: Name.optional(), isPublic: z.boolean().optional() }).safeParse(to);
  if (!Id.safeParse(id).success || !p.success) return { error: "invalid" };
  if (p.data.name) {
    const mod = await screenFor(user, "name", p.data.name, locale);
    if (!mod.ok) return { error: "words", message: mod.error };
  }
  return (await updateSet(user.id, id, p.data)) ? { ok: true } : { error: "not_found" };
}

/** To the reader's Trash for 30 days; the quotes stay saved. */
export async function removeCollection(id: string): Promise<{ ok: true } | Err> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  return Id.safeParse(id).success && (await deleteSet(user.id, id)) ? { ok: true } : { error: "not_found" };
}

export async function putInCollection(id: string, quoteId: string, on: boolean): Promise<{ ok: true } | Err> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(id).success || !Id.safeParse(quoteId).success) return { error: "invalid" };
  const r = await putInSet(user.id, id, quoteId, on === true);
  return r === "ok" ? { ok: true } : { error: r };
}

export async function chooseQuoteHour(hour: number | null): Promise<{ ok: true } | Err> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (hour !== null && !(QUOTE_HOURS as readonly number[]).includes(hour)) return { error: "invalid" };
  await setQuoteHour(user.id, hour);
  return { ok: true };
}

const Sent = z.object({
  text: z.string().trim().min(5).max(1500),
  author: z.string().trim().min(2).max(120),
  source: z.string().trim().min(3).max(200),
  categoryId: z.uuid().nullable(),
  locale: z.enum(["bn", "en"]),
});

/** A member sends a quote in. It is published only after staff look at it. */
export async function sendQuote(input: z.input<typeof Sent>, locale: string): Promise<{ ok: true } | (Err & { field?: string; path?: string | null })> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const p = Sent.safeParse(input);
  if (!p.success) return { error: "field", field: String(p.error.issues[0]?.path[0] ?? "text") };
  if (await rateLimited("normal", `quote:${user.id}`)) return { error: "waiting" };
  const mod = await screenFor(user, "post", `${p.data.text}\n${p.data.author}\n${p.data.source}`, locale);
  if (!mod.ok) return { error: "words", message: mod.error };
  const r = await submitQuote(user.id, p.data);
  return r.ok ? { ok: true } : r.error === "same" ? { error: "same", path: r.path } : { error: r.error };
}

/** Links each drawn picture to its quote (components/quotes/draw-share-pictures.tsx). */
export async function keepSharePictures(list: { id: string; key: string; mark: string }[]): Promise<{ kept: number }> {
  await actionUser("editor");
  const p = z.array(z.object({ id: Id, key: z.string().max(200), mark: z.string().regex(/^[0-9a-f]{32}$/) })).max(50).safeParse(list);
  if (!p.success) return { kept: 0 };
  let kept = 0;
  for (const x of p.data) {
    const q = await keepPicture(x.id, x.key, x.mark);
    if (!q) continue;
    kept++;
    for (const lang of ["bn", "en"]) revalidatePath(`/${lang}${quotePath(q.category, q.no)}`);
  }
  return { kept };
}

/** Staff (Today's work): publish what a member sent, or turn it down. */
export async function reviewSentQuote(id: string, d: { publish: boolean; checked?: boolean; note?: string }): Promise<{ ok?: true; error?: string }> {
  const user = await actionUser("editor");
  const p = z.object({ publish: z.boolean(), checked: z.boolean().optional(), note: z.string().trim().max(300).optional() }).safeParse(d);
  if (!Id.safeParse(id).success || !p.success) return { error: "invalid" };
  if (!(await decideSubmission(id, p.data))) return { error: "not_found" };
  await logActivity(user.id, p.data.publish ? "quote.publish" : "quote.reject", { type: "quote", id });
  if (p.data.publish) revalidatePath("/[lang]/quotes", "layout");
  return { ok: true };
}
