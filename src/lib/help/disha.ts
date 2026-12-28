import "server-only";

import { freeTurn, type Person } from "@/lib/ai/free-use";
import type { RunStep } from "@/lib/ai/run";
import { creditPriceList } from "@/lib/credits";
import { rateLimited } from "@/lib/edge";
import { byKey } from "@/lib/ict/content";
import { ictToolLocked } from "@/lib/ict/course";
import { lessonFor } from "@/lib/ict/lesson-find";
import { askIctTutor } from "@/lib/ict/tutor";
import type { TutorMode } from "@/lib/ict/tutor-rules";
import { askTutor, type TutorSource } from "@/lib/tutor";

import { agentReply, type AgentReply, type AgentTurn, type Viewer } from "./agent";
import { detectLang, isFollowUp, meaningfulTerms, type Lang } from "./agent-core";
import { closedFor, mannerNote, ruleFor, type Behaviour } from "./behaviour-rules";
import { chatIntent, chatReply } from "./chat";
import { chatSubject } from "./chat-subject";
import { liveConfig } from "./config";
import { followUps, freshOnly } from "./ask";
import { rememberAnswer } from "./learned";
import { aboutHere, reusable } from "./disha-rules";
import { placeOf, type Place } from "./place";
import { countReply } from "./replies";
import { pageKind } from "./starters";

/*
 * Disha, Nirdeshona's one assistant: the same on every page, in the course player and in Messages.
 * What it knows itself comes first (lib/help/agent.ts: the site, the reader's own account, live data,
 * general knowledge and learned answers, no AI). Only a question none of that answers goes to the AI
 * teacher, told where the reader is: a lesson of HSC ICT, a lesson or post being read, or no page in
 * particular. A photo, code or a chosen way of helping ("just a hint") goes to the teacher directly.
 * The AI teacher needs a sign-in and counts against the daily `ai.tutor` allowance; outside the
 * course, when that has run out, the short study companion still answers.
 */
export type DishaError = "quota" | "exam" | "busy" | "photo" | "unavailable" | "rejected" | "slow" | "pro";
export type DishaReply = Omit<AgentReply, "source"> & { /** The answer in disha_replies, to rate it with. */ ref?: string; receipt?: string; source: AgentReply["source"]; sources?: TutorSource[]; remaining?: number | null; /** Credits a study answer takes, once one was given. */ cost?: number; error?: DishaError };
export type DishaInput = { message: string; history: AgentTurn[]; uiLocale: Lang; viewer: Viewer; path?: string; lesson?: string; mode?: TutorMode; code?: string; codeLang?: string; output?: string; photo?: ArrayBuffer; /** Told what the AI teacher is doing meanwhile. */ onStep?: (s: RunStep) => void; stopped?: AbortSignal; /** Who is asking, to count the free AI answers of a day. */ person?: Person; /** From the admin: nothing is counted, kept or paid for by a reader. */ dry?: DishaTest };
/** A question tried in the admin: as whom, with which behaviour (the live one when left out), and whether AI is really asked. */
export type DishaTest = { plan: "guest" | "free" | "pro"; behaviour?: Behaviour; noAi?: boolean };

const LOGIN: Record<Lang, string> = { bn: "এটা বুঝিয়ে দিতে পারব। তার আগে একবার লগইন করে নিন, একদম ফ্রি।", en: "I can explain this. Please log in first; it's free." };

export async function dishaReply(input: DishaInput): Promise<DishaReply> {
  const t0 = Date.now();
  const { behaviour, version, settings } = await liveConfig();
  const lang = langOf(input);
  // Someone in danger is answered first of all: before a closed Disha, a lesson's teacher or any limit.
  if (!input.dry && chatIntent(input.message) === "care") {
    const care = { lang, ...chatReply("care", input.message, lang), source: "chat" as const };
    return { ...care, ref: countReply(care, { question: input.message, path: input.path, member: !!input.viewer, ms: Date.now() - t0 }) };
  }
  // Closed for now, on this page or to guests: said, not counted. A test asks anyway.
  const closed = input.dry ? null : closedFor(settings, pageKind(input.path ?? ""), !!input.viewer, lang);
  if (closed) return { lang, text: closed.text, suggestions: [], source: "handoff", handoff: closed.why === "off", login: closed.why === "guest" };
  const manner = input.dry?.behaviour ?? behaviour;
  const r = await answer(input, manner);
  if (r.source === "ai" && r.version && mannerNote(manner)) r.version += `+b${input.dry?.behaviour ? "draft" : version}`;
  if (input.dry) return r;
  const ref = countReply(r, { question: input.message, path: input.path, member: !!input.viewer, ms: Date.now() - t0 });
  // Where the answer came from is for the admin, not for the reader's browser.
  return { ...r, sourceId: undefined, model: undefined, version: undefined, why: undefined, ref };
}

async function answer(input: DishaInput, behaviour: Behaviour): Promise<DishaReply> {
  const { message, history, viewer } = input;
  // What the owner closed or passes to a person. Never before someone who isn't well has been answered.
  const rule = ruleFor(message, behaviour, langOf(input));
  if (rule && !["care", "sad", "stress"].includes(chatIntent(message) ?? "")) {
    const lang = langOf(input);
    return rule.kind === "banned" ? { lang, text: rule.text, suggestions: [], source: "chat", why: `Closed topic: ${rule.word}` } : { lang, text: TO_PERSON[lang], suggestions: [], handoff: true, source: "handoff", why: `Always passed to a person: ${rule.word}` };
  }
  const manner = mannerNote(behaviour);
  const direct = !!input.photo || !!input.code?.trim() || (!!input.mode && input.mode !== "explain");
  const place: Place = input.lesson ? { kind: "ict", lesson: input.lesson } : await placeOf(input.path, viewer?.id ?? null).catch(() => ({ kind: "page" }) as const);
  const here = place.kind !== "page" && aboutHere(message);
  const teach = () => teacher(input, place, here || direct, manner);
  const reply = direct || here ? ((await teach()) ?? unavailable(input)) : await agentReply({ message, history, uiLocale: input.uiLocale, viewer, inCourse: place.kind === "ict", path: input.path, teach, dry: !!input.dry, tune: { manner, free: input.dry || !input.person ? undefined : freeTurn(input.person, "help"), noAi: input.dry?.noAi, plan: input.dry?.plan === "pro" ? "pro" : undefined } });
  return { ...reply, suggestions: freshOnly(reply.suggestions, [message, ...history.filter((h) => h.role === "user").map((h) => h.text)]) };
}

const TO_PERSON: Record<Lang, string> = { bn: "এটা আমাদের দলের একজন দেখলে ভালো হবে। নিচের ফর্মে লিখে পাঠান, ইমেইলে উত্তর পাবেন।", en: "One of our team should look at this. Send it with the form below and you'll get a reply by e-mail." };

const langOf = (input: DishaInput): Lang => {
  const last = [...input.history].reverse().find((h) => h.role === "user")?.text ?? "";
  return detectLang(input.message, last ? detectLang(last, input.uiLocale) : input.uiLocale);
};
const unavailable = (input: DishaInput): DishaReply => ({ lang: langOf(input), text: "", suggestions: [], source: "ai", error: "unavailable" });

/** Where to read more: what the answer cites, and the lesson the question belongs to. */
function sourcesOf(input: DishaInput, place: Place, cited: TutorSource[]): TutorSource[] | undefined {
  const { message } = input;
  let lesson: TutorSource | null = null;
  if (place.kind === "ict" || chatSubject([message], input.path) === "ict") {
    const here = place.kind === "ict" && place.lesson && aboutHere(message) ? byKey(place.lesson) : null;
    lesson = here ? { title: here.lesson.title, path: `/ict/${here.chapter.slug}/${here.lesson.slug}` } : lessonFor(message);
  }
  const all = [...(lesson ? [{ title: lesson.title, path: `/${input.uiLocale}${lesson.path}` }] : []), ...cited];
  return all.length ? all : undefined;
}

/** The AI teacher. Null (outside the course, plain question) = let the study companion try instead. */
async function teacher(input: DishaInput, place: Place, must: boolean, manner: string): Promise<DishaReply | null> {
  const lang = langOf(input);
  const { viewer, message, history } = input;
  const course = place.kind === "ict";
  const strict = must || course;
  if (!viewer) return strict ? { lang, text: LOGIN[lang], login: true, suggestions: [], source: "account" } : null;
  const fail = (error: DishaError): DishaReply | null => (strict || error === "exam" ? { lang, text: "", suggestions: [], source: "ai", error } : null);
  const trial = !!input.dry;
  if (input.dry?.noAi) return { lang, text: "(The AI teacher would write this answer.)", suggestions: [], source: "ai", model: "not asked" };
  if (!trial && (await rateLimited("strict", `tutor:${viewer.id}`))) return fail("slow");
  if (course && input.dry?.plan !== "pro" && (await ictToolLocked(viewer.id, "tutor"))) return fail("pro");

  const r = course
    ? await askIctTutor({ userId: viewer.id, mode: input.mode ?? "explain", question: message, lesson: place.lesson, code: input.code, lang: input.codeLang, output: input.output, history: history.map((h) => ({ who: h.role === "user" ? "me" : "ai", text: h.text })), photo: input.photo, manner, trial, onStep: input.onStep, stopped: input.stopped })
    : await askTutor({
        userId: viewer.id,
        question: message,
        history: history.map((h) => ({ role: h.role === "user" ? "user" : "tutor", text: h.text })),
        lang,
        photo: input.photo,
        mode: input.mode,
        code: input.code,
        output: input.output,
        here: place.kind === "read" ? { title: place.title, path: place.path, text: place.text } : undefined,
        manner,
        trial,
        onStep: input.onStep,
        stopped: input.stopped,
      });
  if (input.stopped?.aborted) return { lang, text: "", suggestions: [], source: "ai", error: "unavailable" };
  if (!r.ok) return fail(r.error);
  // A question that stands on its own is kept: next time it is answered without AI.
  const alone = !history.length || !isFollowUp(message);
  if (!input.dry && !must && alone && reusable(message) && meaningfulTerms(message).length >= 2) await rememberAnswer({ lang, question: message, answers: [r.answer], kind: "study", model: r.model }).catch(() => {});
  const cost = trial ? undefined : (await creditPriceList().catch(() => null))?.tutor;
  return { lang, cost, text: r.answer, sources: sourcesOf(input, place, "sources" in r ? (r.sources as TutorSource[]) : []), remaining: r.remaining, suggestions: followUps(message, r.answer, lang, input.mode), source: "ai", model: r.model, version: r.version, receipt: r.receipt };
}
