"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { aiTextSafety } from "@/lib/ai";
import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { moderationTerms } from "@/lib/db/schema";
import { analyzeText, forgetTerms, markReviewed } from "@/lib/moderation";
import { redactPersonal } from "@/lib/moderation/analyze";
import { decide, type Surface } from "@/lib/moderation/policy";

/*
 * Staff tools for the content filter (/admin/moderation): extra words, safe words, a tester, and
 * marking logged events as seen. Editor and up; every change is logged.
 */

const CATEGORIES = ["abuse", "sexual", "hate", "threat", "selfharm", "drugs", "scam", "spam", "personal", "mild"] as const;
const Term = z.object({
  term: z.string().trim().min(2).max(80),
  kind: z.enum(["stem", "word", "phrase", "allow"]),
  category: z.enum(CATEGORIES).default("abuse"),
  severity: z.coerce.number().int().min(1).max(3).default(2),
  note: z.string().trim().max(200).optional(),
});

export async function addModerationTerm(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = Term.safeParse(Object.fromEntries(form));
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  const d = p.data;
  if (d.kind !== "phrase" && /\s/.test(d.term)) return { fieldErrors: { term: "Only a phrase may have spaces" } };
  const [row] = await db
    .insert(moderationTerms)
    .values({ term: d.term.toLowerCase().normalize("NFC"), kind: d.kind, category: d.category, severity: d.severity, note: d.note || null, createdBy: me.id })
    .onConflictDoNothing()
    .returning({ id: moderationTerms.id });
  if (!row) return { fieldErrors: { term: "Already in the list" } };
  forgetTerms();
  await logActivity(me.id, "moderation.term_add", { type: "moderation_term", id: row.id }, { term: d.term, kind: d.kind, category: d.category, severity: d.severity });
  revalidatePath("/[lang]/admin/moderation", "page");
  return { ok: true };
}

export async function removeModerationTerm(id: string): Promise<ActionState> {
  const me = await actionUser("editor");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  const [row] = await db.delete(moderationTerms).where(eq(moderationTerms.id, id)).returning({ term: moderationTerms.term });
  if (!row) return { error: "not_found" };
  forgetTerms();
  await logActivity(me.id, "moderation.term_remove", { type: "moderation_term", id }, { term: row.term });
  revalidatePath("/[lang]/admin/moderation", "page");
  return { ok: true };
}

export async function markModerationReviewed(ids: string[]): Promise<ActionState> {
  const me = await actionUser("editor");
  const valid = ids.filter((i) => z.uuid().safeParse(i).success).slice(0, 200);
  if (!valid.length) return { error: "invalid" };
  await markReviewed(valid);
  await logActivity(me.id, "moderation.reviewed", { type: "moderation_event", id: valid[0] }, { count: valid.length });
  revalidatePath("/[lang]/admin/moderation", "page");
  return { ok: true };
}

export type TestResult = {
  rules: { severity: number; categories: string[]; hits: { term: string; category: string; severity: number; text: string }[]; obfuscated: boolean };
  decisions: Record<Surface, string>;
  ai: { severity: number; categories: string[] } | null | "off";
};

/** Try a text against the filter (rules for every surface; optionally the AI second opinion). */
export async function testModeration(text: string, withAi: boolean): Promise<TestResult | { error: string }> {
  await actionUser("editor");
  const t = z.string().trim().min(1).max(4000).safeParse(text);
  if (!t.success) return { error: "Write something to test" };
  const a = await analyzeText(t.data);
  const surfaces: Surface[] = ["message", "comment", "answer", "post", "review", "tuition", "profile", "name"];
  const decisions = Object.fromEntries(surfaces.map((s) => [s, decide(a, s).action])) as Record<Surface, string>;
  return {
    rules: { severity: a.severity, categories: a.categories, hits: a.hits, obfuscated: a.obfuscated },
    decisions,
    ai: withAi ? await aiTextSafety(redactPersonal(t.data)) : "off",
  };
}
