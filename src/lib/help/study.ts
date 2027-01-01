import "server-only";

import { and, arrayOverlaps, eq, gt, isNull, or } from "drizzle-orm";

import { completeJson, taskReady } from "@/lib/ai";
import type { FreeTurn } from "@/lib/ai/free-use";
import { db } from "@/lib/db";
import { sathiAnswers } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { kitContent } from "@/lib/course-kit/all";
import { byKeyIn } from "@/lib/course-kit/content";
import { kitCourse, kitTier, kitVerdict } from "@/lib/course-kit/access";
import { isKitId, KITS, type KitId } from "@/lib/course-kit/kit";
import { kitsAbout, lessonFor } from "@/lib/course-kit/lesson-find";
import { lessonText } from "@/lib/ict/tutor-rules";
import { findPassages, type TutorSource } from "@/lib/tutor";
import { searchTerms, type Passage } from "@/lib/tutor/rules";

import type { Lang } from "./agent-core";
import { readRetold, readStudy, retellPrompt, studyPrompt, type StudyReply } from "./ai-prompts";
import { chatSubject } from "./chat-subject";
import { fromBank } from "./bank";
import { keptFor, markedRef, nearlyKept, rememberAnswer, type LearnedHit, type May } from "./learned";
import type { Place } from "./place";
import { bends, keysOf, sumKey, type Form } from "./same";
import { normalize } from "./search";

/*
 * The steps between "Disha doesn't know it" and "it costs credits" (docs/DISHA.md, part 1):
 * a kept answer to nearly the same question, our own question bank, and the free model, which may only put
 * our own texts in order. Each stops the climb when it has a good answer; none may guess.
 */

export type StudyAsk = { message: string; lang: Lang; /** What a follow-up follows, or the page it is about. */ before?: string; place: Place; path?: string; viewer: string | null; may: May; manner: string; free?: FreeTurn; noAi?: boolean; dry?: boolean; /** Only what is kept: this mustn't be written from a page's text. */ mayKeep: boolean; /** Somebody may be asking the AI this very thing now: wait for their answer. */ turn?: () => Promise<LearnedHit | null> };
export type StudyFound =
  | { by: "kept"; hit: LearnedHit }
  | { by: "bank"; id: string; text: string }
  | { by: "ai"; id: string | null; text: string; sources: TutorSource[]; model: string }
  /** In an exam that is running now. */
  | { by: "secret" };
export type StudyLeft = { by: "none"; /** Found on the way: the teacher needn't look again. */ passages: Passage[]; /** In an exam that hasn't been held yet: answered, never kept. */ keep: boolean; access: string | null; here?: Passage; /** The lesson on screen isn't open to them. */ locked?: boolean };

/** The page on screen as a text to work from, when this reader may read it; and who else may have an answer from it. */
export async function pageText(place: Place, viewer: string | null, tier?: "pro"): Promise<{ here?: Passage; access: string | null; locked?: boolean }> {
  if (place.kind === "read") return { here: { title: place.title, path: place.path, text: place.text, ref: place.ref }, access: place.access ?? null };
  if (place.kind !== "course" || !place.lesson) return { access: null };
  return kitText(place.kit, place.lesson, viewer, tier);
}
async function kitText(kit: KitId, key: string, viewer: string | null, tier?: "pro"): Promise<{ here?: Passage; access: string | null; locked?: boolean }> {
  const content = await kitContent(kit, true);
  const found = byKeyIn(content, key);
  if (!found) return { access: null };
  const c = await kitCourse(content).catch(() => null);
  const open = kitVerdict(content, c, { lesson: key }, "free");
  // Not known whether it is Pro: treated as closed.
  if (!c || open === "unknown") return { access: null, locked: true };
  const pro = open === "pro";
  if (pro && (tier ?? (await kitTier(viewer, c).catch(() => "free"))) !== "pro") return { access: null, locked: true };
  const text = lessonText((await content.lesson(key)).blocks);
  return { here: { title: found.lesson.title, path: `/bn${KITS[kit].path}/${found.chapter.slug}/${found.lesson.slug}`, text, ref: markedRef(`${kit}:${key}`, text) }, access: pro ? `course:${c.id}` : null };
}

/** Is there enough in these texts to answer from? The words asked about must be there, not just one common one. */
export function goodSource(question: string, p: Passage): boolean {
  const terms = searchTerms(question);
  if (!terms.length) return false;
  const [title, body] = [normalize(p.title), normalize(p.text)];
  const there = terms.filter((t) => title.includes(t) || body.includes(t)).length;
  return there / terms.length >= 0.6 && (there >= 2 || terms.some((t) => title.includes(t)));
}

/** The stretch of a long text that says most about the question. */
export function around(text: string, question: string, max: number): string {
  if (text.length <= max) return text;
  const parts = text.split(/(?<=[।.?!])\s+/);
  const terms = searchTerms(question);
  const scores = parts.map((p) => {
    const n = normalize(p);
    return terms.filter((t) => n.includes(t)).length;
  });
  let best = { at: 0, to: 1, score: -1 };
  for (let at = 0, to = 0, length = 0, score = 0; at < parts.length; at++) {
    while (to < parts.length && (to === at || length + parts[to]!.length < max)) {
      length += parts[to]!.length + 1;
      score += scores[to++]!;
    }
    if (score > best.score) best = { at, to, score };
    length -= parts[at]!.length + 1;
    score -= scores[at]!;
  }
  return parts.slice(best.at, best.to).join(" ").slice(0, max);
}

/** The same thing answered in the other language: a text to answer from. */
async function otherLanguage(message: string, lang: Lang): Promise<Passage | null> {
  const keys = keysOf(message, lang).slice(1);
  if (!keys.length) return null;
  const [row] = await db
    .select({ id: sathiAnswers.id, question: sathiAnswers.question, answers: sathiAnswers.answers })
    .from(sathiAnswers)
    .where(and(eq(sathiAnswers.locale, lang === "bn" ? "en" : "bn"), eq(sathiAnswers.status, "live"), eq(sathiAnswers.checked, 1), eq(sathiAnswers.human, false), isNull(sathiAnswers.trashedAt), isNull(sathiAnswers.access), or(isNull(sathiAnswers.expiresAt), gt(sathiAnswers.expiresAt, new Date())), arrayOverlaps(sathiAnswers.keys, keys)))
    .limit(1);
  return row?.answers[0] ? { title: row.question, path: "", text: row.answers[0], ref: `answer:${row.id}` } : null;
}

const quiet = async <T>(work: Promise<T>, or: T): Promise<T> =>
  work.catch((err: unknown) => {
    console.warn("[disha study]", err instanceof Error ? err.message : err);
    return or;
  });

export async function studyWithoutCredits(a: StudyAsk): Promise<StudyFound | StudyLeft> {
  const page = await quiet(pageText(a.place, a.viewer, a.dry ? "pro" : undefined), { access: null } as Awaited<ReturnType<typeof pageText>>);
  const aboutPage = a.before?.startsWith("page:") ?? false;
  const asked = { message: a.message, lang: a.lang, before: a.before, may: a.may, dry: a.dry };
  if (aboutPage) {
    const { hit } = await keptFor(asked);
    if (hit) return { by: "kept", hit };
  }
  const [near, bank] = a.before ? [null, { answer: null, secret: null }] : await Promise.all([nearlyKept(asked), quiet(fromBank(a.message, a.lang), { answer: null, secret: null })]);
  if (bank.secret === "now") return { by: "secret" };
  if (near) return { by: "kept", hit: near };
  if (bank.answer) return { by: "bank", ...bank.answer };
  const keep = a.mayKeep && !bank.secret;

  // The texts to answer from. A sum isn't in any of them: nothing is asked of the free model for one.
  const search = a.before && !aboutPage ? `${a.before} ${a.message}` : a.message;
  const sum = (sumKey(a.message, a.lang)?.numbers.length ?? 0) >= 2;
  const kits = a.place.kind === "course" ? [a.place.kit] : kitsAbout(chatSubject([search], a.path));
  const [passages, other, lesson] = await Promise.all([
    quiet(aboutPage ? Promise.resolve([]) : findPassages(search, a.lang), [] as Passage[]),
    a.before || sum ? null : quiet(otherLanguage(a.message, a.lang), null),
    kits.length && !aboutPage && !sum ? quiet(ownLesson(kits, search, a.viewer, a.dry), null) : null,
  ]);
  const left: StudyLeft = { by: "none", passages, keep, access: page.access, here: page.here, locked: page.locked };
  if (sum) return left;
  const good = passages.filter((p) => goodSource(search, p)).slice(0, 2);
  const lessonFits = lesson?.here && goodSource(search, { ...lesson.here, text: lesson.here.text });
  const texts: { p: Passage; access: string | null }[] = [
    ...(aboutPage && page.here ? [{ p: { ...page.here, text: page.here.text.slice(0, 5000) }, access: page.access }] : []),
    ...(other ? [{ p: other, access: null }] : []),
    ...(lessonFits ? [{ p: { ...lesson!.here!, text: around(lesson!.here!.text, search, 2400) }, access: lesson!.access }] : []),
    ...good.map((p) => ({ p, access: null })),
  ];
  if (!texts.length) return left;
  if (a.noAi) return { by: "ai", id: null, text: "(The free AI would answer this from our own texts.)", sources: [], model: "not asked" };
  if (!taskReady("study")) return left;
  const waited = await a.turn?.();
  if (waited) return { by: "kept", hit: waited };
  if (a.free && !(await a.free.take())) return left;

  let reply = null as StudyReply | null;
  const sources = texts.map(({ p }) => ({ title: p.title, text: p.text }));
  try {
    const before = a.before && !aboutPage ? { question: a.before, answer: "" } : undefined;
    const r = await completeJson({ ...studyPrompt(a.message, a.lang, sources, before, a.manner || undefined), feature: "study", who: a.free?.person, accept: (text) => ((reply = readStudy(text, a.lang, sources, a.message)).ok ? null : reply.why) });
    const v = reply as StudyReply | null;
    if (!v?.ok || !v.found) return left;
    const used = v.sources.length ? v.sources.map((n) => texts[n - 1]!) : texts.slice(0, 1);
    const cited = used.filter(({ p }) => p.path).map(({ p }) => ({ title: p.title, path: p.path }));
    const id = keep
      ? await quiet(
          rememberAnswer({
            lang: a.lang, question: a.before ? v.keep.question : a.message, asked: a.message, follow: a.before ? { before: a.before, message: a.message } : undefined, asks: v.keep.asks, answers: [v.answer], kind: "study", provider: r.provider, model: r.model, changes: v.keep.changes,
            // Written from any text not open to all: only for those who may open it.
            access: texts.find((t) => t.access)?.access ?? null, basis: used.flatMap(({ p }) => p.ref ?? []), sources: cited, from: sources.map((s) => `${s.title}\n${s.text}`).join("\n"),
          }),
          null,
        )
      : null;
    return { by: "ai", id, text: v.answer, sources: cited, model: r.model };
  } catch (err) {
    console.warn("[disha study]", err instanceof Error ? err.message : err);
    return left;
  }
}

async function ownLesson(kits: KitId[], question: string, viewer: string | null, dry?: boolean) {
  const l = await lessonFor(question, kits);
  return l ? kitText(l.kit, l.key, viewer, dry ? "pro" : undefined) : null;
}

/** A course lesson's words by the ref of a kept answer ("ict:ch3/x", "eng2:m5/x"); null when it is gone. Throws when the files can't be read. */
export async function textOfRef(ref: string): Promise<string | null> {
  const [kit, key] = ref.split(":") as [string, string];
  if (!isKitId(kit)) return null;
  const c = await kitContent(kit, true);
  return byKeyIn(c, key) ? lessonText((await c.lesson(key)).blocks) : null;
}

/** The last answer told another way by the free model, from that answer alone. Null = it couldn't. */
export async function retell(a: { question: string; answer: string; form: Form; n?: string; lang: Lang; free?: FreeTurn; noAi?: boolean }): Promise<{ text: string; model: string } | null> {
  if (a.noAi) return { text: "(The free AI would tell the last answer this way.)", model: "not asked" };
  if (!taskReady("study") || (a.free && !(await a.free.take()))) return null;
  let reply = null as StudyReply | null;
  try {
    const r = await completeJson({ ...retellPrompt(a.question, a.answer, a.form, a.n, a.lang), feature: "study", who: a.free?.person, accept: (text) => ((reply = readRetold(text, a.lang, a.answer)).ok ? null : reply.why) });
    const v = reply as StudyReply | null;
    return v?.ok && v.found ? { text: v.answer, model: r.model } : null;
  } catch (err) {
    console.warn("[disha retell]", err instanceof Error ? err.message : err);
    return null;
  }
}

/* ------------------------------------------------- what the browser sends back is not simply believed */

async function hmac(text: string, length: number): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(`disha-said:${env("AUTH_SECRET") ?? "nd"}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)))].slice(0, length).map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** Goes along with every answer, so that a later question can show Disha really said this. */
export const signSaid = (text: string) => hmac(text.slice(0, SAID_MAX), 9);
/** As much of an answer as the browser sends back (disha-chat history). */
const SAID_MAX = 3000;
/** Nothing in this conversation could bend an answer that others will get. `ours`: what Disha said on the reader's own device has no signature, but can be looked up. */
export async function honest(history: { role: "user" | "agent"; text: string; sig?: string }[], ours: (question: string, said: string) => Promise<boolean> = async () => false): Promise<boolean> {
  for (const [i, h] of history.entries()) {
    if (h.role === "user" ? bends(h.text) : h.sig ? h.sig !== (await signSaid(h.text)) : !(await ours(history[i - 1]?.text ?? "", h.text).catch(() => false))) return false;
  }
  return true;
}

/** Names a job, so that the same question asked again isn't paid for twice. */
export async function jobKey(parts: (string | undefined)[], photo?: ArrayBuffer): Promise<string> {
  const pic = photo ? [...new Uint8Array(await crypto.subtle.digest("SHA-256", photo))].map((b) => b.toString(16)).join("") : "";
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode([...parts.map((p) => p ?? ""), pic].join("\u0000"))));
  return `t:${[...sum.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
