import "server-only";

import { freeTurn, type FreeTurn, type Person } from "@/lib/ai/free-use";
import type { RunStep } from "@/lib/ai/run";
import { allowCredits, creditBalance, creditPriceList, mayTake, paidBefore, type Allow, type Standing } from "@/lib/credits";
import { courseTier } from "@/lib/courses/access";
import { rateLimited } from "@/lib/edge";
import { ownFor } from "@/lib/ai/own";
import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { inLiveExam } from "@/lib/exam/in-live";
import { kitContent } from "@/lib/course-kit/all";
import { byKeyIn } from "@/lib/course-kit/content";
import { kitMay } from "@/lib/course-kit/access";
import { KITS } from "@/lib/course-kit/kit";
import { kitsAbout, lessonFor } from "@/lib/course-kit/lesson-find";
import { myClass } from "@/lib/prefs";
import { askIctTutor } from "@/lib/ict/tutor";
import type { TutorMode } from "@/lib/ict/tutor-rules";
import { askTutor, type TutorSource } from "@/lib/tutor";
import { keepsMode } from "@/lib/tutor/keep";

import { agentReply, siteCards, type AgentCard, type AgentReply, type AgentTurn, type Viewer } from "./agent";
import { detectLang, localiseLinks, type Lang } from "./agent-core";
import { canRetell, STUDY_PROMPT } from "./ai-prompts";
import { closedFor, mannerNote, ruleFor, type Behaviour } from "./behaviour-rules";
import { chatIntent, chatReply } from "./chat";
import { chatSubject } from "./chat-subject";
import { liveConfig } from "./config";
import { followUps, freshOnly } from "./ask";
import { fromBanglish } from "./banglish";
import { frontReply, kbDocs } from "./front";
import { claimQuestion, countUse, keptFor, keptForm, releaseQuestion, rememberAnswer, rememberForm, saidFromKept, type LearnedHit, type May } from "./learned";
import { aboutHere, leansOn, studyQuestion, pointsHere } from "./disha-rules";
import { asksWhole, jobOf, modeOf, understand, type Job } from "./intent";
import { saveStyle } from "./known";
import { readStyle, styleNote, styleReply, styleSaid, type ChatStyle } from "./style";
import { paidFor } from "./pay-back";
import { fromGrammar, grammarReply } from "./grammar";
import { fromMarks, marksReply } from "./marks";
import { placeName, placeOf, type Place } from "./place";
import { bankTopics } from "./quiz-bank";
import { askOf, fromBank, pickQuiz, wantedQuiz } from "./quiz-topic";
import { countReply } from "./replies";
import { exactKey, followKey, formOnly, keepable } from "./same";
import { pageKind } from "./starters";
import { honest, jobKey, pageText, retell, signSaid, studyWithoutCredits, type StudyLeft } from "./study";

/*
 * Disha, Nirdeshona's one assistant: the same on every page, in the course player and in Messages.
 * Every question climbs the same steps and stops at the first good answer (docs/DISHA.md, part 1):
 *   1. in the browser, without a request (parts 2 and 3);
 *   2. here without AI: the site, the reader's own account, live data, general knowledge and every answer
 *      ever kept (lib/help/agent.ts, learned.ts), our own question bank (bank.ts);
 *   3. the free AI, which only puts our own texts in order (study.ts), a daily number per person;
 *   4. the AI teacher, paid with credits: only after the reader said yes to the price, or chose
 *      "up to this many without asking".
 * A photo, code, a hint or somebody's own mistake goes to step 4 at once: no kept answer fits those.
 * Whatever AI wrote and suits everybody is kept, so nobody pays for the same question again.
 */
export type DishaError = "quota" | "limit" | "price" | "exam" | "busy" | "photo" | "unavailable" | "rejected" | "slow" | "pro" | `own_${OwnErrorCode}`;
/** Step 4 costs credits: nothing is taken until the reader agrees. `go`: they agreed already, only the photo is missing. */
export type DishaOffer = { credits: number; left: number; /** Asked for the first time: explained. */ first: boolean; go?: boolean };
export type DishaReply = Omit<AgentReply, "source"> & { /** Their own AI account wrote it. */ own?: boolean; /** They said how they like the answers: for their device to know. */ style?: ChatStyle; /** What was understood. */ job?: Job; /** The answer in disha_replies, to rate it with. */ ref?: string; receipt?: string; source: AgentReply["source"] | "offer"; sources?: TutorSource[]; remaining?: number | null; /** Credits this answer really took. */ cost?: number; /** What needs no asking after it. */ stands?: Standing; error?: DishaError; offer?: DishaOffer; /** The kept answer this is or became, to tell it another way. */ of?: string; /** Shows later that Disha said this (study.ts honest). */ sig?: string };
export type DishaTurn = AgentTurn & { sig?: string };
export type DishaInput = {
  message: string; history: DishaTurn[]; uiLocale: Lang; viewer: Viewer; path?: string; lesson?: string; mode?: TutorMode; hinting?: boolean; code?: string; codeLang?: string; output?: string; photo?: ArrayBuffer;
  /** There is a photo, sent only once they agreed to the price. */ pictured?: boolean;
  /** The price they agreed to. */ pay?: number;
  /** With their own AI account, this time. */ own?: boolean;
  /** With it: what else they allowed from now on. */ allow?: Allow;
  /** The kept answer the last reply came from. */ of?: string;
  /** A temporary conversation: nothing of it is kept. */ temp?: boolean;
  /** How they like the answers (style.ts). */ style?: ChatStyle;
  /** Told what the AI teacher is doing meanwhile. */ onStep?: (s: RunStep) => void; stopped?: AbortSignal;
  /** Who is asking, to count the free AI answers of a day. */ person?: Person;
  /** From the admin: nothing is counted, kept or paid for by a reader. */ dry?: DishaTest;
};
/** A question tried in the admin: as whom, with which behaviour (the live one when left out), and whether AI is really asked. */
export type DishaTest = { plan: "guest" | "free" | "pro"; behaviour?: Behaviour; noAi?: boolean };

const LOGIN: Record<Lang, string> = { bn: "এটা ধাপে ধাপে বুঝিয়ে দিতে পারব। তার আগে একবার লগইন করে নিন, একদম ফ্রি।", en: "I can explain this step by step. Please log in first; it's free." };
const SAY = {
  bn: {
    offer: "এর তৈরি উত্তর আমার কাছে এখনো নেই।", foundSome: "এর পুরো উত্তর আমার কাছে তৈরি নেই, তবে এগুলো কাজে লাগতে পারে।", photo: "ছবিটা পড়ে ধাপে ধাপে করে দিতে পারি।", again: "অন্যভাবে বুঝিয়ে দিতে পারি।",
    freeOver: "আজকের ফ্রি AI উত্তরও শেষ, রাত ১২টার পর আবার পাবেন।", secret: "এই প্রশ্নটার উত্তর এখন দিতে পারছি না। একটু পরে আবার জিজ্ঞেস করবেন।",
  },
  en: {
    offer: "I don't have a ready answer to this yet.", foundSome: "I don't have a full answer ready, but these may help.", photo: "I can read the photo and work it out step by step.", again: "I can explain it in another way.",
    freeOver: "Today's free AI answers are used up too; you get new ones after midnight.", secret: "I can't answer this one right now. Please ask again a little later.",
  },
} as const;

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
  // "এখন থেকে ছোট করে উত্তর দিও": kept as they said it, and told where to change it.
  const said = input.dry || input.mode || input.photo || input.pictured || input.code?.trim() ? null : styleSaid(input.message);
  if (said) {
    const style = input.viewer && !input.temp ? await saveStyle(input.viewer.id, said) : { ...readStyle(input.style), ...said };
    const text = styleReply(said, style, lang, !input.temp);
    const r = { lang, text, suggestions: [], source: "chat" as const };
    return { ...r, job: "talk", ...(!input.temp && { style }), ref: countReply(r, { question: "", path: input.path, member: !!input.viewer, ms: Date.now() - t0 }) };
  }
  // Chosen by them, or understood from their words, photo or code.
  const heard = input.mode ? { job: jobOf(input.mode) } : understand({ message: input.message, photo: !!input.photo || !!input.pictured, code: !!input.code?.trim(), hinting: input.hinting, history: input.history, lang });
  // They like a hint before the solution, unless they ask for the whole of it.
  const job: Job = heard.job === "solve" && !input.mode && !input.hinting && input.style?.first === "hint" && !asksWhole(input.message) ? "hint" : heard.job;
  input = { ...input, mode: modeOf(job) };
  const r = await answer(input, manner, job);
  if (r.source === "ai" && r.version && mannerNote(manner)) r.version += `+b${input.dry?.behaviour ? "draft" : version}`;
  if (input.dry) return r;
  const ref = countReply(r, { question: input.temp ? "" : input.message, path: input.path, member: !!input.viewer, ms: Date.now() - t0 });
  const sig = r.text && !r.offer ? await signSaid(r.text) : undefined;
  // Where the answer came from is for the admin, not for the reader's browser.
  return { ...r, job, sig, sourceId: undefined, model: undefined, version: undefined, why: undefined, ref };
}

/** What every step needs to know about this question. */
type Asking = { input: DishaInput; job: Job; lang: Lang; place: Place; manner: string; free?: FreeTurn; may: May; /** Asked about the page on screen. */ here: boolean; /** What it follows: the question before, or the page. */ before?: string; turn?: Turn };

async function answer(input: DishaInput, behaviour: Behaviour, job: Job): Promise<DishaReply> {
  const { message, history, viewer, dry } = input;
  const lang = langOf(input);
  // What the owner closed or passes to a person. Never before someone who isn't well has been answered.
  const rule = ruleFor(message, behaviour, lang);
  if (rule && !["care", "sad", "stress"].includes(chatIntent(message) ?? "")) {
    return rule.kind === "banned" ? { lang, text: rule.text, suggestions: [], source: "chat", why: `Closed topic: ${rule.word}` } : { lang, text: TO_PERSON[lang], suggestions: [], handoff: true, source: "handoff", why: `Always passed to a person: ${rule.word}` };
  }
  const manner = mannerNote(behaviour);
  const place: Place = input.lesson ? { kind: "course", kit: "ict", lesson: input.lesson } : await placeOf(input.path, viewer?.id ?? null).catch(() => ({ kind: "page" }) as const);
  const lastAsked = [...history].reverse().find((h) => h.role === "user")?.text;
  const here = place.kind !== "page" && (aboutHere(message) || (!lastAsked && pointsHere(message, lang)));
  const a: Asking = {
    input, job, lang, place, manner, here,
    free: dry || !input.person ? undefined : freeTurn(input.person, "help"),
    may: async (access) => dry?.plan === "pro" || (!!viewer && access.startsWith("course:") && (await courseTier(viewer.id, access.slice(7))) === "pro"),
    before: here ? `page:${placeName(place)}` : lastAsked && leansOn(message, lang) ? lastAsked : undefined,
  };
  const reply = await climb(a);
  return { ...reply, suggestions: freshOnly(reply.suggestions, [message, ...history.filter((h) => h.role === "user").map((h) => h.text)]) };
}

/** The marks of a paper (./marks.ts) and English grammar from our own rules (./grammar.ts): free and before any AI. Not when they already said yes to the teacher, or ask the same again. */
async function fromRules(a: Asking): Promise<DishaReply | null> {
  const { input, lang, place } = a;
  const { message, history } = input;
  if (input.photo || input.pictured || input.code?.trim() || input.pay !== undefined || history.some((h) => h.role === "user" && h.text.trim() === message.trim())) return null;
  const shared = marksReply(message, place.kind === "course" ? place.kit : null, lang);
  const r = shared || lang !== "bn" ? null : grammarReply(message, place.kind === "course" && KITS[place.kit].subject === "english");
  if (!shared && !r) return null;
  const closed = await locked(a);
  if (closed) return closed;
  // What an editor corrected comes before our rules too.
  const kept = await keptFor({ message, lang, before: a.before, may: a.may, dry: !!input.dry });
  if (kept.fixed) return fromKept(a, kept.fixed);
  if (shared) return { lang, ...fromMarks(shared), why: "The marks of the paper, from the courses" };
  return { lang, ...fromGrammar(r!, input.uiLocale), why: "The courses' own grammar rules" };
}

const QUIZ = {
  bn: {
    ready: "**{t}** থেকে {n}টি প্রশ্ন। একটা করে উত্তর দিন, ঠিক না ভুল আর কেন, সঙ্গে সঙ্গে দেখাব।",
    guest: "**{t}** থেকে {n}টি প্রশ্ন দিতে পারব। একবার লগইন করে নিন, এখানেই শুরু হবে। একদম ফ্রি।",
    which: "কোন বিষয় থেকে প্রশ্ন করব?", ask: "{t} থেকে কুইজ দাও",
  },
  en: {
    ready: "{n} questions from **{t}**. Answer one at a time; you see at once whether it is right, and why.",
    guest: "I can ask you {n} questions from **{t}**. Log in once and it starts right here, free.",
    which: "What shall I ask you about?", ask: "Quiz me on {t}",
  },
} as const;

/** "ICT অধ্যায় ৩ থেকে প্রশ্ন করো": from our own question bank, free, played inside the talk. Null: the bank has nothing on it, or the quiz is to come from a text of theirs. */
async function quizReply(a: Asking): Promise<DishaReply | null> {
  const { input, job, lang, place } = a;
  const { message, history, viewer } = input;
  if ((job !== "quiz_me" && job !== "make_quiz") || input.photo || input.pictured || input.code?.trim() || input.pay !== undefined || !fromBank(message)) return null;
  const [bank, mine] = await Promise.all([bankTopics(), viewer ? myClass(viewer.id) : null]);
  // What they are in, or the lesson their words (or the question before) belong to, says which chapter is meant.
  const kit = place.kind === "course" ? place.kit : null;
  const w = wantedQuiz(message);
  const bare = !w.rest && !w.subject && w.chapter === null;
  const before = bare ? [...history].reverse().find((h) => h.role === "user")?.text : undefined;
  let here: { level: string; subject: string; chapter: number | null } | null = kit === "ict" ? { level: "hsc", subject: "ict", chapter: null } : null;
  let lesson: TutorSource | null = null;
  const about = w.rest || before;
  if (kit === "ict" && place.kind === "course" && bare && (place.lesson || !before)) {
    const ict = await kitContent("ict", true);
    const at = input.path?.split(/[/?#]/)[3];
    here!.chapter = (place.lesson ? byKeyIn(ict, place.lesson)?.chapter.n : ict.units.find((u) => u.slug === at)?.n) ?? null;
  }
  else if (about && (kit === "ict" || w.subject === "ict" || ["ict", "other"].includes(chatSubject([about])))) {
    const found = await lessonFor(about, ["ict"]);
    if (found) [here, lesson] = [{ level: "hsc", subject: "ict", chapter: Number(/\d+/.exec(found.key)?.[0]) || null }, { title: found.title, path: `/${input.uiLocale}${found.path}` }];
  }
  const got = pickQuiz(message, bank, { lang, myLevel: mine?.level, here });
  if (!got) return null;
  const T = QUIZ[lang];
  if ("which" in got) {
    // In the middle of a talk, or on another course or a post: about that, so the teacher asks.
    if (before || place.kind !== "page" || !got.which.length) return null;
    return { lang, text: T.which, suggestions: got.which.map((b) => T.ask.replace("{t}", askOf(b, lang))), source: "chat", why: "A quiz, but nothing says what about" };
  }
  const closed = await locked(a);
  if (closed) return closed;
  const { part } = got;
  const text = (viewer ? T.ready : T.guest).replace("{t}", part.title).replace("{n}", lang === "bn" ? part.count.toLocaleString("bn-BD") : String(part.count));
  return { lang, text, suggestions: [], source: "kb", sourceId: "skill:quiz", why: "From our own question bank", sources: lesson ? [lesson] : undefined, ...(viewer ? { skill: part } : { login: true }) };
}

async function climb(a: Asking): Promise<DishaReply> {
  const { input, lang, place, here } = a;
  const { message, history, viewer, mode, dry } = input;
  const ruled = await fromRules(a);
  if (ruled) return ruled;
  const quiz = await quizReply(a);
  if (quiz) return quiz;
  // A photo, code, a hint, a new test, or something only this person can be helped with: step 4, never a kept answer.
  if (input.photo || input.pictured || input.code?.trim() || !keepsMode(mode)) return (await locked(a)) ?? teacher(a, null, true);
  const again = await anotherWay(a);
  if (again) return again;
  const teach = async (): Promise<DishaReply> => study(a);
  if (here || (mode && mode !== "explain")) return ((await locked(a)) ?? (here ? null : await keptReply(a))) ?? teach();
  return agentReply({ message, history, uiLocale: input.uiLocale, viewer, inCourse: place.kind === "course", path: input.path, before: a.before, may: a.may, locked: () => locked(a) as Promise<AgentReply | null>, teach: ((a.before && studyQuestion(a.before, lang)) || studyQuestion(message, lang) || place.kind === "course" ? teach : undefined) as (() => Promise<AgentReply | null>) | undefined, keep: !input.temp, dry: !!dry, tune: { manner: a.manner, free: a.free, noAi: dry?.noAi, plan: dry?.plan === "pro" ? "pro" : undefined } });
}

/** During their own exam every study answer is closed, the kept ones too. */
const locked = async ({ input: { viewer, dry }, lang }: Asking): Promise<DishaReply | null> => (viewer && !dry && (await inLiveExam(viewer.id)) ? failed(lang, "exam") : null);
const failed = (lang: Lang, error: DishaError): DishaReply => ({ lang, text: "", suggestions: [], source: "ai", error });

const fromKept = (a: Asking, hit: LearnedHit): DishaReply => {
  if (!a.input.dry) countUse(hit.id);
  return hit.human
    ? { lang: a.lang, text: localiseLinks(hit.text, a.lang) || TO_PERSON[a.lang], handoff: true, suggestions: [], source: "handoff", sourceId: `learned:${hit.id}` }
    : { lang: a.lang, text: localiseLinks(hit.text, a.lang), sources: hit.sources.length ? hit.sources : undefined, suggestions: followUps(a.input.message, hit.text, a.lang, a.input.mode), source: "learned", sourceId: `learned:${hit.id}`, of: hit.worked ? undefined : hit.id, why: hit.worked ? "Worked out from the rule kept with the same sum" : "Asked before: a kept answer" };
};
async function keptReply(a: Asking): Promise<DishaReply | null> {
  const { hit } = await keptFor({ message: a.input.message, lang: a.lang, before: a.before, may: a.may, dry: !!a.input.dry });
  return hit && fromKept(a, hit);
}

/** Steps 2 and 3 for a study question, then the teacher. */
async function study(a: Asking): Promise<DishaReply> {
  const { input, lang } = a;
  const { message } = input;
  const mayKeep = await keeps(a);
  const run = async (): Promise<DishaReply> => {
    const got = await studyWithoutCredits({ message, lang, before: a.before, place: a.place, path: input.path, viewer: input.viewer?.id ?? null, may: a.may, manner: a.manner, free: a.free, noAi: input.dry?.noAi, dry: !!input.dry, mayKeep, turn: a.turn?.wait });
    if (got.by === "kept") return fromKept(a, got.hit);
    if (got.by === "secret") return { lang, text: SAY[lang].secret, suggestions: [], source: "chat", why: "In an exam running now" };
    if (got.by === "bank") return { lang, text: localiseLinks(got.text, lang), suggestions: followUps(message, got.text, lang, input.mode), source: "bank", sourceId: `question:${got.id}`, why: "The same question is in our own question bank, with its explanation" };
    if (got.by === "ai") return { lang, text: got.text, sources: got.sources.length ? got.sources : undefined, suggestions: followUps(message, got.text, lang, input.mode), source: "ai", sourceId: got.id ? `learned:${got.id}` : undefined, of: got.id ?? undefined, model: got.model, version: STUDY_PROMPT, why: "The free AI, from our own texts" };
    return teacher(a, got, mayKeep && got.keep);
  };
  if (mayKeep) a.turn = turnFor(a, a.before ? followKey(a.before, message, lang) : exactKey(message, lang));
  try {
    return await run();
  } finally {
    await a.turn?.end();
  }
}

/** May what AI answers here be kept for others? */
async function keeps({ input, before }: Asking): Promise<boolean> {
  return !input.dry && !input.temp && keepsMode(input.mode) && (!!before || !input.message || keepable(input.message, "x".repeat(40))) && (await honest(input.history, ours));
}
/** The answer the reader's own device gave (local.ts): the same rules here say the same, or a kept answer does. */
async function ours(question: string, said: string): Promise<boolean> {
  const lang = detectLang(question, "bn");
  const no = () => Promise.reject(new Error("not from the rules"));
  const front = await frontReply({ message: fromBanglish(question, lang), lang, history: [], member: true, inCourse: false }, { kept: async () => ({ fixed: null, hit: null }), first: async () => [], docs: async () => kbDocs(lang), live: no, thing: async () => null, locked: async () => null, used: () => {}, note: async () => {} }).catch(() => null);
  return (!!front && "source" in front && front.text.slice(0, 3000) === said) || saidFromKept(question, said, lang);
}

/** Many people asking the same new thing at one moment: one asks the AI, the others wait for that answer. */
type Turn = { /** Null = it's this one's to answer. */ wait: () => Promise<LearnedHit | null>; end: () => Promise<unknown> };
function turnFor(a: Asking, key: string): Turn {
  const name = `${a.lang}:${key}`.slice(0, 500);
  let mine = false;
  const get = async (): Promise<LearnedHit | null> => {
    if ((mine = await claimQuestion(name))) return null;
    a.input.onStep?.("read");
    for (let i = 0; i < 20 && !a.input.stopped?.aborted; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      const { hit } = await keptFor({ message: a.input.message, lang: a.lang, before: a.before, may: a.may });
      if (hit) return hit;
      if ((mine = await claimQuestion(name))) return null;
    }
    return null;
  };
  let once: Promise<LearnedHit | null> | null = null;
  return { wait: () => (once ??= get()), end: async () => mine && releaseQuestion(name) };
}

/** "আরও সহজ করে বলো": the last answer told another way, free when it can be. */
async function anotherWay(a: Asking): Promise<DishaReply | null> {
  const { input, lang } = a;
  const form = formOnly(input.message, lang);
  const said = [...input.history].reverse().find((h) => h.role === "agent");
  const asked = [...input.history].reverse().find((h) => h.role === "user")?.text;
  if (!form || !said || !asked || said.text.length < 20 || chatIntent(asked)) return null;
  const closed = await locked(a);
  if (closed) return closed;
  const kept = input.of ? await keptForm(input.of, form.key, a.may).catch(() => null) : null;
  const of = kept ? input.of : undefined;
  const chips = (text: string) => followUps(kept?.question ?? asked, text, lang);
  if (kept?.told && kept.told !== said.text) return { lang, text: localiseLinks(kept.told, lang), sources: kept.sources.length ? kept.sources : undefined, suggestions: chips(kept.told), source: "learned", sourceId: `learned:${of}`, of, why: "Told this way before" };
  const base = { question: kept?.question ?? asked, answer: kept?.answer ?? said.text };
  if (canRetell(form.form)) {
    const r = await retell({ ...base, form: form.form, n: form.key.split(":")[1], lang, free: a.free, noAi: input.dry?.noAi });
    if (r) {
      if (kept && !input.dry && !input.temp) await rememberForm(of!, form.key, r.text).catch(() => {});
      return { lang, text: r.text, sources: kept?.sources.length ? kept.sources : undefined, suggestions: chips(r.text), source: "ai", of, model: r.model, version: STUDY_PROMPT, why: "The last answer told another way by the free AI" };
    }
  }
  const history: DishaTurn[] = [{ role: "user", text: base.question }, { role: "agent", text: base.answer }];
  const r = await teacher({ ...a, input: { ...input, history } }, null, false, { form: form.key, of: kept?.told ? undefined : of });
  return r.offer ? { ...r, text: `${SAY[lang].again}${a.free?.over ? ` ${SAY[lang].freeOver}` : ""}` } : r;
}

const TO_PERSON: Record<Lang, string> = { bn: "এটা আমাদের দলের একজন দেখলে ভালো হবে। নিচের ফর্মে লিখে পাঠান, ইমেইলে উত্তর পাবেন।", en: "One of our team should look at this. Send it with the form below and you'll get a reply by e-mail." };

const langOf = (input: DishaInput): Lang => {
  const last = [...input.history].reverse().find((h) => h.role === "user")?.text ?? "";
  return detectLang(input.message, last ? detectLang(last, input.uiLocale) : input.uiLocale);
};
/** Where to read more: what the answer cites, and the lesson the question belongs to. */
async function sourcesOf(input: DishaInput, place: Place, cited: TutorSource[]): Promise<TutorSource[] | undefined> {
  const { message } = input;
  let lesson: TutorSource | null = null;
  const kits = place.kind === "course" ? [place.kit] : kitsAbout(chatSubject([message], input.path));
  if (kits.length) {
    const here = place.kind === "course" && place.lesson && aboutHere(message) ? byKeyIn(await kitContent(place.kit, true), place.lesson) : null;
    lesson = here ? { title: here.lesson.title, path: `${KITS[kits[0]!].path}/${here.chapter.slug}/${here.lesson.slug}` } : await lessonFor(message, kits);
  }
  const all = [...(lesson ? [{ title: lesson.title, path: `/${input.uiLocale}${lesson.path}` }] : []), ...cited];
  return all.length ? all : undefined;
}

/** Their class, so that the words and examples fit; nothing else about them goes to the AI. */
async function readerNote(userId: string): Promise<string> {
  const level = (await myClass(userId).catch(() => null))?.level;
  return level ? `READER: preparing for or studying in "${level}". Choose words and examples that fit that stage; the answer itself stays right and complete for anybody.` : "";
}

/**
 * Step 4: the AI teacher, for credits. Without a sign-in or a yes to the price it only says what it could do.
 * `left`: what the steps before found. `keep`: may the answer be kept. `way`: the last answer told another way.
 */
async function teacher(a: Asking, left: StudyLeft | null, keep: boolean, way?: { form: string; of?: string }): Promise<DishaReply> {
  const { input, lang, place, manner } = a;
  const { viewer, message, history, dry } = input;
  const style = readStyle(input.style);
  // Made short or long for one reader, it isn't the answer for everybody.
  keep &&= style.length === "auto";
  const course = place.kind === "course" ? place.kit : null;
  if (dry?.noAi) return viewer ? { lang, text: "(The AI teacher would write this answer.)", suggestions: [], source: "ai", model: "not asked" } : { lang, text: LOGIN[lang], login: true, suggestions: [], source: "account" };
  const photo = !!input.photo || !!input.pictured;
  const cards = (): Promise<AgentCard[]> => (photo || !message || way ? Promise.resolve([]) : siteCards(message, lang, !!viewer).catch(() => []));
  if (!viewer) {
    const found = await cards();
    return { lang, text: `${found.length ? `${SAY[lang].foundSome} ` : ""}${LOGIN[lang]}${a.free?.over ? ` ${SAY[lang].freeOver}` : ""}`, cards: found.length ? found : undefined, login: true, suggestions: [], source: "account" };
  }
  if (!dry && (await rateLimited("strict", `tutor:${viewer.id}`))) return failed(lang, "slow");
  const open = course && dry?.plan !== "pro" ? await kitMay(await kitContent(course, true), viewer.id, { tool: "tutor" }) : "open";
  // (Asking her needs no enrolment, only Pro where the course has made her Pro.)
  if (open !== "open" && open !== "enrol") return failed(lang, open === "pro" ? "pro" : "unavailable");

  // Their own AI account: asked for now, or chosen to go before credits. By itself when the credits are used up, if they allowed that.
  const mine = dry ? null : await ownFor(viewer.id, "tutor");
  if (input.own && !mine?.ready) return failed(lang, "own_key");
  let own = !!mine?.ready && (!!input.own || mine.first);
  const key = await jobKey([lang, input.mode, message, input.code, input.output, a.before, way?.form, way && history[1]?.text], input.photo);
  const price = (await creditPriceList()).tutor;
  if (own && input.pictured) return { lang, text: "", suggestions: [], source: "offer", offer: { credits: 0, left: 0, first: false, go: true } };
  if (!dry && !own) {
    const [may, paid] = await Promise.all([mayTake(viewer.id, price), paidBefore(viewer.id, key)]);
    // The price may have changed since they saw it: a higher one is asked again. (Settled once more when it is taken.)
    const yes = paid || price === 0 || (input.pay ?? 0) >= price || may.yes;
    if (!yes || !!input.pictured) {
      const [balance, found] = await Promise.all([creditBalance(viewer.id), yes ? [] : cards()]);
      if (!yes || balance.total < price) {
        own = balance.total < price && !!mine?.ready && mine.auto;
        if (own && input.pictured) return { lang, text: "", suggestions: [], source: "offer", offer: { credits: 0, left: 0, first: false, go: true } };
        if (balance.total < price && !own) return { ...failed(lang, "quota"), cards: found.length ? found : undefined };
        if (!own) {
        const text = `${photo ? SAY[lang].photo : found.length ? SAY[lang].foundSome : SAY[lang].offer}${a.free?.over && !photo ? ` ${SAY[lang].freeOver}` : ""}`;
        return { lang, text, cards: found.length ? found : undefined, suggestions: [], source: "offer", offer: { credits: price, left: balance.total, first: !may.chosen } };
        }
      }
      if (!own) return { lang, text: "", suggestions: [], source: "offer", offer: { credits: price, left: balance.total, first: false, go: true } };
    }
  }

  const waited = await a.turn?.wait();
  if (waited) {
    if (input.allow && (input.pay ?? -1) >= price && !dry && !own) await allowCredits(viewer.id, input.allow, price).catch(() => {});
    return fromKept(a, waited);
  }
  const page = left ?? (await pageText(place, viewer.id, dry?.plan === "pro" ? "pro" : undefined).catch((): Awaited<ReturnType<typeof pageText>> => ({ access: null, locked: true })));
  const again = async () => !a.free || a.free.take();
  const common = { userId: viewer.id, question: message, photo: input.photo, code: input.code, output: input.output, manner: [manner, styleNote(style), course ? "" : await readerNote(viewer.id)].filter(Boolean).join("\n"), trial: !!dry, own: own || undefined, key: dry ? undefined : key, consent: dry ? undefined : { pay: input.pay, allow: input.allow }, again, onStep: input.onStep, stopped: input.stopped };
  // HSC ICT has its own teacher (code, output, the syllabus); the other courses' lessons are the text in front of the ordinary one.
  const r = course === "ict"
    ? await askIctTutor({ ...common, mode: input.mode ?? "explain", lesson: page.locked || place.kind !== "course" ? undefined : place.lesson, lang: input.codeLang, history: history.map((h) => ({ who: h.role === "user" ? "me" : "ai", text: h.text })) })
    : await askTutor({ ...common, mode: input.mode, lang, history: history.map((h) => ({ role: h.role === "user" ? "user" : "tutor", text: h.text })), here: place.kind === "read" ? { title: place.title, path: place.path, text: place.text, ref: place.ref } : page.locked ? undefined : page.here, found: left?.passages });
  if (input.stopped?.aborted) return failed(lang, "unavailable");
  // The setting was changed, or the last of the five times was used in another tab, since this began: ask after all.
  if (!r.ok && r.error === "price") return { lang, text: SAY[lang].offer, suggestions: [], source: "offer", offer: { credits: price, left: (await creditBalance(viewer.id)).total, first: false } };
  if (!r.ok) return failed(lang, r.error);
  const cited = "sources" in r ? (r.sources as TutorSource[]) : [];
  const sources = await sourcesOf(input, place, cited).catch(() => cited);
  // What a member's own AI wrote goes to them alone: never into the store others are answered from.
  if (r.own) return { lang, own: true, text: r.answer, sources, suggestions: followUps(message, r.answer, lang, input.mode), source: "ai", model: r.model, version: r.version };
  let of = way?.of;
  if (of && !input.temp && !dry) {
    await rememberForm(of, way!.form, r.answer).catch(() => {});
  } else if (!way && keep && !dry && (await keeps(a)) && r.keep.question) {
    of =
      (await rememberAnswer({
        // A photo's question may be in another language than the page: the answer's own script decides.
        lang: photo ? (/[ঀ-৿]/.test(r.answer) ? "bn" : "en") : lang, question: a.before || photo || !message ? r.keep.question : message, asked: a.before || photo ? undefined : message, follow: a.before ? { before: a.before, message } : undefined,
        asks: r.keep.asks, answers: [r.answer], kind: "study", model: r.model, rule: r.keep.rule, changes: r.keep.changes, basis: "basis" in r ? (r.basis as string[]) : page.here?.ref ? [page.here.ref] : [], sources: sources ?? [], access: page.access,
      }).catch((e: unknown) => (console.warn("[disha] keep", e instanceof Error ? e.message : e), null))) ?? undefined;
  }
  if (of && !dry) await paidFor(viewer.id, r.receipt, of).catch(() => {});
  return { lang, cost: dry ? undefined : r.cost, stands: dry ? undefined : (r.stands ?? undefined), text: r.answer, sources, remaining: r.remaining, suggestions: followUps(message, r.answer, lang, input.mode), source: "ai", sourceId: of ? `learned:${of}` : undefined, of, model: r.model, version: r.version, receipt: r.receipt };
}
