import "server-only";

import { and, desc, eq, gt, ilike, or, sql } from "drizzle-orm";

import { AiBudgetError, completeJson, completeJsonWithFile, configuredProviders, fileReaderConfigured } from "@/lib/ai";
import { db } from "@/lib/db";
import { articles, categories, examAttempts, sections } from "@/lib/db/schema";
import { bestPassage, stripPersonal } from "@/lib/help/agent-core";
import { entitlement, recordUse } from "@/lib/plans";
import { likePattern } from "@/lib/search/variants";

import { CODE_MAX, type TutorMode } from "@/lib/ict/tutor-rules";

import { HERE_CHARS, PASSAGE_CHARS, PASSAGES, parseReply, passageScore, searchTerms, systemPrompt, userPrompt, type Passage, type TutorLang, type TutorTurn } from "./rules";

/*
 * The AI tutor (Step 18). It answers study questions from Nirdeshona's own published articles
 * (retrieved by keyword, cited by number) and general knowledge for settled academic facts.
 * Signed-in only, a daily quota per person (plan feature `ai.tutor`) and a site-wide daily cap
 * (Admin → Settings → AI budget → tutor). Closed while the person has a live exam running.
 * Nothing of the conversation is stored; personal details are removed before the AI call.
 */

export type TutorSource = { title: string; path: string };
export type TutorResult =
  | { ok: true; answer: string; sources: TutorSource[]; remaining: number | null }
  | { ok: false; error: "exam" | "quota" | "busy" | "photo" | "unavailable"; remaining?: number | null };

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
    .select({ title: articles.title, body: articles.body, slug: articles.slug, lang: articles.locale, section: sections.slug, category: categories.slug })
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
    .map(({ r }) => ({ title: r.title, path: `/${r.lang}/${r.section}/${r.category ?? "general"}/${r.slug}`, text: bestPassage(r.body, question, PASSAGE_CHARS) }));
}

/** True while the person has a live exam attempt running (the tutor stays closed then). */
export async function inLiveExam(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .where(and(eq(examAttempts.userId, userId), eq(examAttempts.status, "in_progress"), gt(examAttempts.expiresAt, new Date())))
    .limit(1);
  return !!row;
}

export async function tutorAllowance(userId: string) {
  const e = await entitlement(userId, "ai.tutor");
  return { allowed: e.allowed, remaining: e.remaining, limit: e.limit };
}

export async function askTutor(input: { userId: string; question: string; history: TutorTurn[]; lang: TutorLang; photo?: ArrayBuffer; mode?: TutorMode; code?: string; output?: string; /** The lesson or post on screen. */ here?: Passage }): Promise<TutorResult> {
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (input.photo && !fileReaderConfigured()) return { ok: false, error: "photo" };
  if (await inLiveExam(input.userId)) return { ok: false, error: "exam" };
  const allowance = await tutorAllowance(input.userId);
  if (!allowance.allowed) return { ok: false, error: "quota", remaining: 0 };

  const question = stripPersonal(input.question);
  const history = input.history.map((h) => ({ role: h.role, text: stripPersonal(h.text) }));
  // A follow-up ("আরেকটু সহজ করে বলো") searches with the previous question too.
  const lastAsked = [...history].reverse().find((h) => h.role === "user")?.text ?? "";
  const found = await findPassages(searchTerms(question).length >= 2 ? question : `${lastAsked} ${question}`, input.lang).catch((err) => {
    console.warn("[tutor] retrieval", err instanceof Error ? err.message : err);
    return [];
  });
  const here = input.here && { ...input.here, text: input.here.text.slice(0, HERE_CHARS) };
  const passages = here ? [here, ...found.filter((p) => p.path !== here.path).slice(0, 2)] : found;
  const code = input.code?.trim() ? `\n\nThe student's code:\n\`\`\`\n${input.code.slice(0, CODE_MAX)}\n\`\`\`${input.output?.trim() ? `\nIts output or error:\n${input.output.slice(0, 1500)}` : ""}` : "";

  let reply: { answer: string; sources: number[] } | null = null;
  try {
    const req = { system: systemPrompt(input.lang, passages, !!input.photo, { mode: input.mode, here: !!here }), user: userPrompt(question || (code ? "(no question: help with the code below)" : "(sent only the photo: explain or solve what it asks)"), history) + code, maxOutputTokens: 1400, temperature: 0.4, feature: "tutor" };
    const r = input.photo ? await completeJsonWithFile(req, { data: input.photo, mime: "image/jpeg" }) : await completeJson(req);
    reply = parseReply(r.text, passages.length);
  } catch (err) {
    if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
    console.warn("[tutor] ai", err instanceof Error ? err.message : err);
    return { ok: false, error: "unavailable" };
  }
  if (!reply) return { ok: false, error: "unavailable" };

  // Only answers that came back count against the quota.
  await recordUse(input.userId, "ai.tutor");
  const remaining = allowance.remaining === null ? null : Math.max(0, allowance.remaining - 1);
  return { ok: true, answer: reply.answer, sources: reply.sources.map((n) => ({ title: passages[n - 1].title, path: passages[n - 1].path })), remaining };
}
