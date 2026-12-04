import "server-only";

import { and, eq, inArray, ne } from "drizzle-orm";

import { completeJson, configuredProviders } from "@/lib/ai";
import { db } from "@/lib/db";
import { comments, commentTranslations } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { redactPersonal } from "./moderation";

const PROMPT_VERSION = "comment-translate-v1";
const LANG: Record<Locale, string> = { bn: "Bangla (Bengali script, natural everyday Bangladeshi Bangla)", en: "English" };

export const translationAvailable = () => configuredProviders().length > 0;

/**
 * Translations of visible comments into `to`, made on first request and stored, so every later
 * reader gets them free. Phone numbers and e-mails are removed first; no names are sent.
 */
export async function translateComments(ids: string[], to: Locale): Promise<Record<string, string>> {
  const unique = [...new Set(ids)].slice(0, 20);
  if (!unique.length) return {};
  const stored = await db
    .select({ id: commentTranslations.commentId, body: commentTranslations.body })
    .from(commentTranslations)
    .where(and(inArray(commentTranslations.commentId, unique), eq(commentTranslations.locale, to)));
  const out: Record<string, string> = Object.fromEntries(stored.map((r) => [r.id, r.body]));

  const missing = await db
    .select({ id: comments.id, body: comments.body })
    .from(comments)
    .where(and(inArray(comments.id, unique.filter((id) => !(id in out))), eq(comments.status, "visible"), ne(comments.locale, to)));
  if (!missing.length || !translationAvailable()) return out;

  const res = await completeJson({
    system: [
      `You translate short reader comments on an educational website into ${LANG[to]}.`,
      "Keep the meaning, tone and any @mentions, links, numbers and emoji. Do not add, explain or censor anything.",
      'Return JSON: {"items":[{"id":"<same id>","text":"<translation>"}]} with one item per input item.',
    ].join(" "),
    user: JSON.stringify({ items: missing.map((m) => ({ id: m.id, text: redactPersonal(m.body) })) }),
    maxOutputTokens: 4096,
    temperature: 0,
  });
  let items: { id?: unknown; text?: unknown }[] = [];
  try {
    items = (JSON.parse(res.text) as { items?: typeof items }).items ?? [];
  } catch {
    return out;
  }
  const valid = new Set(missing.map((m) => m.id));
  const rows = items
    .filter((i): i is { id: string; text: string } => typeof i.id === "string" && valid.has(i.id) && typeof i.text === "string" && i.text.trim().length > 0)
    .map((i) => ({ commentId: i.id, locale: to, body: i.text.trim().slice(0, 4000), provider: res.provider, model: `${res.model} · ${PROMPT_VERSION}` }));
  if (rows.length) await db.insert(commentTranslations).values(rows).onConflictDoNothing();
  for (const r of rows) out[r.commentId] = r.body;
  return out;
}

/** An edit makes old translations wrong. */
export async function dropTranslations(commentId: string) {
  await db.delete(commentTranslations).where(eq(commentTranslations.commentId, commentId));
}
