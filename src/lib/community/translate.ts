import "server-only";

import { and, eq, inArray, ne } from "drizzle-orm";

import { completeJson, configuredProviders, workersAiAvailable, workersTranslate } from "@/lib/ai";
import { db } from "@/lib/db";
import { comments, commentTranslations } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { alreadyIn } from "./language";
import { redactPersonal } from "./moderation";

const PROMPT_VERSION = "comment-translate-v1";
const LANG: Record<Locale, string> = { bn: "Bangla (Bengali script, natural everyday Bangladeshi Bangla)", en: "English" };

export const translationAvailable = () => configuredProviders().length > 0 || workersAiAvailable();

/**
 * Translations of visible comments into `to`, made when a reader first asks ("See translation")
 * and stored, so every later reader gets them free. Phone numbers and e-mails are removed
 * first; no names are sent. Gemini (or the next chat provider) first, Workers AI as backup.
 */
export async function translateComments(ids: string[], to: Locale): Promise<Record<string, string>> {
  const unique = [...new Set(ids)].slice(0, 20);
  if (!unique.length) return {};
  const stored = await db
    .select({ id: commentTranslations.commentId, body: commentTranslations.body })
    .from(commentTranslations)
    .where(and(inArray(commentTranslations.commentId, unique), eq(commentTranslations.locale, to)));
  const out: Record<string, string> = Object.fromEntries(stored.map((r) => [r.id, r.body]));

  let missing = await db
    .select({ id: comments.id, body: comments.body, locale: comments.locale })
    .from(comments)
    .where(and(inArray(comments.id, unique.filter((id) => !(id in out))), eq(comments.status, "visible"), ne(comments.locale, to)));
  if (!missing.length) return out;

  const rows: (typeof commentTranslations.$inferInsert)[] = [];
  const save = (id: string, text: string, provider: string, model: string) =>
    rows.push({ commentId: id, locale: to, body: text.trim().slice(0, 4000), provider, model: `${model} · ${PROMPT_VERSION}` });

  // Nothing to translate: keep the text as it is (no AI call, now or later).
  const same = missing.filter((m) => alreadyIn(m.body, to));
  for (const m of same) save(m.id, m.body, "none", "same-language");
  missing = missing.filter((m) => !same.includes(m));
  if (!missing.length || !translationAvailable()) {
    if (rows.length) await db.insert(commentTranslations).values(rows).onConflictDoNothing();
    for (const r of rows) out[r.commentId] = r.body;
    return out;
  }

  // 1) A chat model (Gemini → DeepSeek → Groq): best Bangla, all comments in one call.
  if (configuredProviders().length) {
    try {
      const res = await completeJson({
        system: [
          `You translate short reader comments on an educational website into ${LANG[to]}.`,
          "Keep the meaning, tone and any @mentions, links, numbers and emoji. Do not add, explain or censor anything.",
          'Return JSON: {"items":[{"id":"<same id>","text":"<translation>"}]} with one item per input item.',
        ].join(" "),
        user: JSON.stringify({ items: missing.map((m) => ({ id: m.id, text: redactPersonal(m.body) })) }),
        maxOutputTokens: 4096,
        feature: "translation",
        temperature: 0,
      });
      const items = ((JSON.parse(res.text) as { items?: { id?: unknown; text?: unknown }[] }).items ?? []);
      const valid = new Set(missing.map((m) => m.id));
      for (const i of items) {
        if (typeof i.id === "string" && valid.has(i.id) && typeof i.text === "string" && i.text.trim()) save(i.id, i.text, res.provider, res.model);
      }
    } catch (err) {
      console.warn("[translate] chat model failed, trying Workers AI:", err instanceof Error ? err.message : err);
    }
  }

  // 2) Backup: Cloudflare Workers AI (free daily allowance) for whatever is still missing.
  if (workersAiAvailable()) {
    const done = new Set(rows.map((r) => r.commentId));
    for (const m of missing.filter((x) => !done.has(x.id))) {
      try {
        const r = await workersTranslate(redactPersonal(m.body), m.locale === "en" ? "en" : "bn", to);
        save(m.id, r.text, r.provider, r.model);
      } catch (err) {
        console.warn("[translate] Workers AI failed:", err instanceof Error ? err.message : err);
        break; // out of quota or down: stop for now, the original stays visible
      }
    }
  }

  if (rows.length) await db.insert(commentTranslations).values(rows).onConflictDoNothing();
  for (const r of rows) out[r.commentId] = r.body;
  return out;
}

/** An edit makes old translations wrong. */
export async function dropTranslations(commentId: string) {
  await db.delete(commentTranslations).where(eq(commentTranslations.commentId, commentId));
}
