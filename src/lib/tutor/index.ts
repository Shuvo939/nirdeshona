import "server-only";

import { and, desc, eq, ilike, or, sql } from "drizzle-orm";

import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { runForUser, type RunStep } from "@/lib/ai/run";
import type { Consent, Standing } from "@/lib/credits";
import { db } from "@/lib/db";
import { articles, categories, sections } from "@/lib/db/schema";
import { bestPassage, stripPersonal } from "@/lib/help/agent-core";
import { likePattern } from "@/lib/search/variants";

import { CODE_MAX, unsigned, type TutorMode } from "@/lib/ict/tutor-rules";

import { TUTOR_CONTRACT } from "./contract";
import type { ToKeep } from "./keep";
import { HERE_CHARS, PASSAGE_CHARS, PASSAGES, parseReply, passageScore, searchTerms, systemPrompt, userPrompt, type Passage, type TutorLang, type TutorTurn } from "./rules";

/*
 * The AI tutor (Step 18). It answers study questions from Nirdeshona's own published articles
 * (retrieved by keyword, cited by number) and general knowledge for settled academic facts.
 * Signed-in only, paid with AI credits (lib/credits). Closed while the person has a live exam running.
 * Nothing of the conversation is stored; personal details are removed before the AI call.
 */

export type TutorSource = { title: string; path: string };
export type TutorResult =
  | { ok: true; /** Their own AI made it. */ own?: boolean; answer: string; sources: TutorSource[]; remaining: number | null; /** Credits really taken. */ cost: number; stands: Standing | null; model: string; version: string; receipt: string; keep: ToKeep; /** What it was written from: "article:<id>". */ basis: string[] }
  | { ok: false; error: "exam" | "quota" | "limit" | "price" | "busy" | "photo" | "unavailable" | "rejected" | `own_${OwnErrorCode}`; remaining?: number | null };

/** Published articles that share words with the question, best first, as short passages. */
export async function findPassages(question: string, locale: TutorLang): Promise<Passage[]> {
  const terms = searchTerms(question);
  if (!terms.length) return [];
  const match = or(...terms.flatMap((t) => [ilike(articles.title, likePattern(t)), ilike(articles.body, likePattern(t))]))!;
  // How many of the words an article has (title hits count three times), so rare words beat
  // common ones that many popular articles share.
  const hits = sql.join(
    terms.map((t) => sql`(case when ${articles.title} ilike ${likePattern(t)} then 3 else 0 end + case when ${articles.body} ilike ${likePattern(t)} then 1 else 0 end)`),
    sql` + `,
  );
  const rows = await db
    .select({ id: articles.id, title: articles.title, body: articles.body, slug: articles.slug, lang: articles.locale, section: sections.slug, category: categories.slug })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(and(eq(articles.status, "published"), eq(sections.isActive, true), match))
    .orderBy(desc(hits), desc(sql`${articles.locale} = ${locale}`), desc(articles.views))
    .limit(24);
  return rows
    .map((r) => ({ r, s: passageScore(r.title, r.body, terms) + (r.lang === locale ? 0.5 : 0) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, PASSAGES)
    .map(({ r }) => ({ title: r.title, path: `/${r.lang}/${r.section}/${r.category ?? "general"}/${r.slug}`, text: bestPassage(r.body, question, PASSAGE_CHARS), ref: `article:${r.id}` }));
}

export async function askTutor(input: { userId: string; /** With their own AI. */ own?: boolean; onStep?: (s: RunStep) => void; stopped?: AbortSignal; question: string; history: TutorTurn[]; lang: TutorLang; photo?: ArrayBuffer; mode?: TutorMode; code?: string; output?: string; /** The lesson or post on screen. */ here?: Passage; /** The owner's wishes (lib/help/behaviour-rules mannerNote). */ manner?: string; trial?: boolean; key?: string; consent?: Consent; again?: () => Promise<boolean>; /** Found already on the way here. */ found?: Passage[] }): Promise<TutorResult> {
  let passages: Passage[] = [];
  const r = await runForUser({
    userId: input.userId,
    action: "tutor",
    contract: TUTOR_CONTRACT,
    context: () => ({ lang: input.lang, question: `${input.question}\n${input.code ?? ""}`, passages }),
    photo: input.photo,
    trial: input.trial,
    own: input.own,
    key: input.key,
    consent: input.consent,
    again: input.again,
    onStep: input.onStep,
    stopped: input.stopped,
    request: async () => {
      const question = stripPersonal(input.question);
      const history = input.history.map((h) => ({ role: h.role, text: stripPersonal(h.text) }));
      // A follow-up ("আরেকটু সহজ করে বলো") searches with the previous question too.
      const lastAsked = [...history].reverse().find((h) => h.role === "user")?.text ?? "";
      const found = input.found ?? await findPassages(searchTerms(question).length >= 2 ? question : `${lastAsked} ${question}`, input.lang).catch((err) => {
        console.warn("[tutor] retrieval", err instanceof Error ? err.message : err);
        return [];
      });
      const here = input.here && { ...input.here, text: input.here.text.slice(0, HERE_CHARS) };
      passages = here ? [here, ...found.filter((p) => p.path !== here.path).slice(0, 2)] : found;
      const code = input.code?.trim() ? `\n\nThe student's code:\n\`\`\`\n${input.code.slice(0, CODE_MAX)}\n\`\`\`${input.output?.trim() ? `\nIts output or error:\n${input.output.slice(0, 1500)}` : ""}` : "";
      return {
        system: systemPrompt(input.lang, passages, !!input.photo, { mode: input.mode, here: !!here, manner: input.manner }),
        user: userPrompt(question || (code ? "(no question: help with the code below)" : "(sent only the photo: explain or solve what it asks)"), history) + code,
      };
    },
    parse: (text) => parseReply(text, passages.length),
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" ? "unavailable" : r.error, ...(r.error === "quota" ? { remaining: 0 } : {}) };
  const used = r.value.sources.map((n) => passages[n - 1]);
  return { ok: true, own: r.source === "user" || undefined, answer: unsigned(r.value.answer, input.question), keep: r.value.keep, basis: used.flatMap((p) => p.ref ?? []), sources: used.map((p) => ({ title: p.title, path: p.path })), remaining: r.remaining, cost: r.cost, stands: r.stands, model: r.model, version: TUTOR_CONTRACT.id, receipt: r.receipt };
}
