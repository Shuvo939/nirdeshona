"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { setPriority } from "@/lib/feed/priority";
import { keepFontTest, saveFont, switchFont } from "@/lib/quotes/studio/fonts";
import type { FontTest } from "@/lib/quotes/studio/font-test";
import { changeQuotes, decideSource, mergeAuthors, mergeQuotes, planDay, planImport, runImport, saveAuthor, saveTag, unplanDay, type Planned, type QuoteChange } from "@/lib/quotes/admin";

/* The quotes' admin pages (/admin/quotes/*). Editors and above; every change is logged. */
const Id = z.uuid();
const text = (max: number) => z.string().trim().max(max).default("").transform((v) => v || null);
const year = z.string().trim().default("").transform((v) => (v ? Number(v) : null)).pipe(z.number().int().min(-3000).max(2100).nullable());
const day = z.string().trim().default("").transform((v) => v || null).pipe(z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "MM-DD, like 05-07").nullable());
const url = z.string().trim().max(500).default("").transform((v) => v || null).pipe(z.string().regex(/^https?:\/\/\S+$/i, "A web address").nullable());
const refresh = () => revalidatePath("/[lang]/quotes", "layout");

const Author = z
  .object({
    nameBn: z.string().trim().max(120).default(""), nameEn: z.string().trim().max(120).default(""),
    aliases: z.string().default("").transform((v) => [...new Set(v.split("\n").map((x) => x.trim()).filter(Boolean))].slice(0, 20)),
    bioBn: text(300), bioEn: text(300), bornYear: year, bornDay: day, diedYear: year, diedDay: day, photoUrl: text(400), photoCredit: text(200),
    quiet: z.string().optional().transform((v) => v === "on"),
  })
  .refine((a) => a.nameBn || a.nameEn, { path: ["nameBn"], message: "A name in at least one language" })
  .refine((a) => !a.photoUrl || a.photoCredit, { path: ["photoCredit"], message: "Say whose photo it is and its licence" });

export async function saveQuoteAuthor(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const raw = Object.fromEntries(form);
  const id = Id.safeParse(raw.id).data ?? null;
  const p = Author.safeParse(raw);
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  const saved = await saveAuthor(id, p.data);
  if (saved === "taken") return { error: "Another author already has one of these names. Merge the two instead." };
  await logActivity(me.id, id ? "quote.author.update" : "quote.author.create", { type: "quote_author", id: saved }, { name: p.data.nameEn || p.data.nameBn });
  refresh();
  return { ok: true, id: saved };
}

export async function mergeQuoteAuthors(from: string, into: string): Promise<{ ok: boolean }> {
  const me = await actionUser("editor");
  if (!Id.safeParse(from).success || !Id.safeParse(into).success || !(await mergeAuthors(from, into))) return { ok: false };
  await logActivity(me.id, "quote.author.merge", { type: "quote_author", id: into }, { from });
  refresh();
  return { ok: true };
}

export async function saveQuoteTag(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = z.object({ slug: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9-]{1,38}$/, "Small English letters, digits and -"), nameBn: z.string().trim().min(1).max(60), nameEn: z.string().trim().min(1).max(60) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  await saveTag(p.data);
  await logActivity(me.id, "quote.tag.save", undefined, { slug: p.data.slug });
  refresh();
  return { ok: true };
}

const Font = z.object({
  id: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9-]{1,30}$/, "Small English letters, digits and -"),
  nameBn: z.string().trim().min(1, "Needed").max(60), nameEn: z.string().trim().min(1, "Needed").max(60),
  kind: z.enum(["poster", "hand", "script", "book", "modern", "old"]),
  fileKey: z.string().regex(/^quote-fonts\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.(woff2|ttf)$/, "Upload the font file"),
  maker: z.string().trim().min(2, "Who made it").max(120),
  licence: z.string().trim().min(2, "Which licence").max(120),
  proof: z.string().trim().max(500).regex(/^https?:\/\/\S+$/i, "A web address where the licence can be read"),
  line: z.coerce.number().int().min(110).max(220), scale: z.coerce.number().int().min(60).max(140),
});
/** A new font for quote pictures. It waits, switched off, for its test. */
export async function saveQuoteFont(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("admin");
  const p = Font.safeParse(Object.fromEntries(form));
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  await saveFont({ ...p.data, id: `x-${p.data.id}` });
  await logActivity(me.id, "quote.font.save", undefined, { id: p.data.id, licence: p.data.licence });
  return { ok: true };
}
const Found = z.array(z.string().max(12)).max(400);
export async function testQuoteFont(id: string, fileKey: string, test: FontTest): Promise<{ ok: boolean }> {
  await actionUser("admin");
  const p = z.object({ missing: Found, loose: Found, alike: Found }).safeParse(test);
  return { ok: p.success && (await keepFontTest(id, fileKey, p.data)) };
}
/** On only after a clean test. */
export async function switchQuoteFont(id: string, on: boolean): Promise<{ ok: boolean }> {
  const me = await actionUser("admin");
  const ok = await switchFont(id, on);
  if (ok) await logActivity(me.id, on ? "quote.font.on" : "quote.font.off", undefined, { id });
  return { ok };
}

const MAX_CSV = 1_000_000;
export async function previewQuoteCsv(csv: string): Promise<{ rows: Planned[]; problem: string | null }> {
  await actionUser("editor");
  if (typeof csv !== "string" || csv.length > MAX_CSV) return { rows: [], problem: "The file is too big (at most 1 MB)." };
  return planImport(csv);
}

export async function importQuoteCsv(csv: string): Promise<{ added: number; same: number; errors: number; problem: string | null }> {
  const me = await actionUser("editor");
  if (typeof csv !== "string" || csv.length > MAX_CSV) return { added: 0, same: 0, errors: 0, problem: "The file is too big (at most 1 MB)." };
  const r = await runImport(csv, me.id);
  await logActivity(me.id, "quote.import", undefined, { added: r.added, same: r.same, errors: r.errors });
  return r;
}

export async function keepOneQuote(drop: string, keep: string): Promise<{ ok: boolean }> {
  const me = await actionUser("editor");
  if (!Id.safeParse(drop).success || !Id.safeParse(keep).success || !(await mergeQuotes(drop, keep, me.id))) return { ok: false };
  await logActivity(me.id, "quote.merge", { type: "quote", id: keep }, { drop });
  refresh();
  return { ok: true };
}

const Day = z.object({ day: z.string().regex(/^\d{4}-\d\d-\d\d$/, "Choose a day"), locale: z.enum(["bn", "en"]), quoteId: Id });
export async function planQuoteDay(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = Day.safeParse(Object.fromEntries(form));
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  const r = await planDay(p.data.day, p.data.locale, p.data.quoteId);
  if (r !== "ok") return { error: r === "past" ? "Choose a day still to come: today's quote is already out." : "Only a published quote can be the quote of a day." };
  await logActivity(me.id, "quote.day.plan", { type: "quote", id: p.data.quoteId }, { day: p.data.day, locale: p.data.locale });
  refresh();
  return { ok: true };
}

export async function unplanQuoteDay(d: string, locale: string): Promise<{ ok: boolean }> {
  const me = await actionUser("editor");
  const p = Day.omit({ quoteId: true }).safeParse({ day: d, locale });
  if (!p.success) return { ok: false };
  await unplanDay(p.data.day, p.data.locale);
  await logActivity(me.id, "quote.day.unplan", undefined, p.data);
  refresh();
  return { ok: true };
}

export async function decideQuoteSource(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = z.object({ id: Id, source: text(200), checkedUrl: url, staffNote: text(2000), keep: z.string().optional() }).safeParse(Object.fromEntries(form));
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  const { id, keep, ...d } = p.data;
  if (!keep && !d.source) return { fieldErrors: { source: "Say where it was found" } };
  await decideSource(id, { ...d, checked: !keep }, me.id);
  await logActivity(me.id, keep ? "quote.source.unsure" : "quote.source.checked", { type: "quote", id });
  refresh();
  return { ok: true };
}

const Place = z.union([z.object({ start: z.number().int().min(1).max(100) }), z.object({ pin: z.enum(["top", "bottom"]).nullable() })]);
/** Where a quote stands: another starting priority, or always first / last. */
export async function quotePriorityAction(id: string, change: z.infer<typeof Place>): Promise<boolean> {
  const me = await actionUser("editor");
  const c = Place.safeParse(change);
  if (!Id.safeParse(id).success || !c.success || !(await setPriority("quote", id, c.data))) return false;
  await logActivity(me.id, "quote.priority", { type: "quote", id }, c.data);
  refresh();
  return true;
}

const Change = z.union([z.object({ to: z.enum(["published", "draft", "archived"]) }), z.object({ topic: Id.nullable() }), z.object({ bin: z.boolean() })]);
/** Publish, take back, archive, move to a topic, delete or bring back: one quote or many. Says how many changed. */
export async function changeQuotesAction(ids: string[], change: QuoteChange): Promise<number> {
  const me = await actionUser("editor");
  const p = z.array(Id).min(1).max(100).safeParse(ids);
  const c = Change.safeParse(change);
  if (!p.success || !c.success) return 0;
  const n = await changeQuotes(p.data, c.data, me.id);
  const what = "to" in c.data ? `quote.${c.data.to}` : "topic" in c.data ? "quote.topic" : c.data.bin ? "quote.trash" : "quote.restore";
  if (n) await logActivity(me.id, what, p.data.length === 1 ? { type: "quote", id: p.data[0]! } : undefined, { count: n });
  refresh();
  return n;
}
