import "server-only";

import { and, eq, inArray, ne, notLike, sql } from "drizzle-orm";

import { completeJson, taskReady } from "@/lib/ai";
import { takeFree, type Person } from "@/lib/ai/free-use";
import { db } from "@/lib/db";
import { comments, commentTranslations } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { alreadyIn } from "./language";
import { redactPersonal } from "./moderation";
import { readItems, TRANSLATE_PROMPT, translatePrompt, translationProblem } from "./translate-check";

export const translationAvailable = () => taskReady("translation");

/**
 * Translations of visible comments into `to`, made when a reader first asks ("See translation")
 * and stored, so every later reader gets them free. Phone numbers and e-mails are removed first; no
 * names are sent. A translation that lost a sentence, link, mention or number is asked of the next
 * model (lib/ai/tasks), only for the comments that failed; if none is good the original stays.
 */
export async function translateComments(ids: string[], to: Locale, person?: Person): Promise<{ translations: Record<string, string>; /** Today's free translations are used up. */ limited?: boolean }> {
  const unique = [...new Set(ids)].slice(0, 20);
  if (!unique.length) return { translations: {} };
  // The old machine translator (m2m100) dropped sentences: its translations are made again when asked for.
  const stored = await db
    .select({ id: commentTranslations.commentId, body: commentTranslations.body })
    .from(commentTranslations)
    .where(and(inArray(commentTranslations.commentId, unique), eq(commentTranslations.locale, to), notLike(commentTranslations.model, "%m2m100%")));
  const out: Record<string, string> = Object.fromEntries(stored.map((r) => [r.id, r.body]));

  const missing = await db
    .select({ id: comments.id, body: comments.body, locale: comments.locale })
    .from(comments)
    .where(and(inArray(comments.id, unique.filter((id) => !(id in out))), eq(comments.status, "visible"), ne(comments.locale, to)));
  if (!missing.length) return { translations: out };

  const rows: (typeof commentTranslations.$inferInsert)[] = [];
  const save = (id: string, text: string, provider: string, model: string) => rows.push({ commentId: id, locale: to, body: text.trim().slice(0, 4000), provider, model });

  // Nothing to translate: keep the text as it is (no AI call, now or later).
  const same = missing.filter((m) => alreadyIn(m.body, to));
  for (const m of same) save(m.id, m.body, "none", "same-language");
  let left = missing.filter((m) => !same.includes(m)).map((m) => ({ id: m.id, text: redactPersonal(m.body) }));
  let limited = false;
  if (left.length && translationAvailable()) {
    if (person && !(await takeFree(person, "translation"))) limited = true;
    else
      for (const tried: string[] = []; tried.length < 2 && left.length; ) {
        const asked = left;
        const good = new Map<string, string>();
        // Each model keeps what it got right; the request only stops when a reply had something usable.
        const res = await completeJson({
          ...translatePrompt(asked, to),
          feature: "translation",
          skip: tried,
          who: person,
          accept: (text) => {
            good.clear();
            let why = "nothing usable";
            for (const [id, t] of readItems(text, asked)) {
              const bad = translationProblem(asked.find((m) => m.id === id)!.text, t, to);
              if (bad) why = bad;
              else good.set(id, t);
            }
            return good.size ? null : why;
          },
        }).catch((err: unknown) => (console.warn("[translate]", err instanceof Error ? err.message : err), null));
        if (!res) break;
        tried.push(...res.attempts.map((x) => x.provider));
        for (const [id, t] of good) save(id, t, res.provider, `${res.model} · ${TRANSLATE_PROMPT}`);
        left = left.filter((m) => !good.has(m.id));
      }
  }

  if (rows.length)
    await db
      .insert(commentTranslations)
      .values(rows)
      .onConflictDoUpdate({ target: [commentTranslations.commentId, commentTranslations.locale], set: { body: sql`excluded.body`, provider: sql`excluded.provider`, model: sql`excluded.model` } });
  for (const r of rows) out[r.commentId] = r.body;
  return { translations: out, ...(limited && { limited }) };
}

/** An edit makes old translations wrong. */
export async function dropTranslations(commentId: string) {
  await db.delete(commentTranslations).where(eq(commentTranslations.commentId, commentId));
}
