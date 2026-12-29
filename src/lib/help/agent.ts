import "server-only";

import { and, asc, eq, gt, inArray, isNull } from "drizzle-orm";

import { AiBudgetError, completeJson, taskReady } from "@/lib/ai";
import type { FreeTurn } from "@/lib/ai/free-use";
import { myCertificates, myCourses, listCourses } from "@/lib/courses";
import { db } from "@/lib/db";
import { exams, helpSearches } from "@/lib/db/schema";
import { listMyAttempts } from "@/lib/exam/view";
import { sayingsAbout } from "@/lib/quotes/ask";
import { wantedSaying } from "@/lib/quotes/ask-rules";
import { quotePath } from "@/lib/quotes/path";
import { activePlan, listPlans, planLimits } from "@/lib/plans";
import { termText } from "@/lib/i18n/shop";
import { onSale, shelf, termOf } from "@/lib/purchases";
import { FEATURES, type Feature } from "@/lib/plans/features";
import { listOpenExams } from "@/lib/content/queries";
import { findContent, indexReady, type Found } from "@/lib/registry/find";
import { findToolHits, search as siteSearch } from "@/lib/search";

import { answerPrompt, chatPrompt, HELP_PROMPT, readAnswer, readChat, type HelpAsk, type HelpReply } from "./ai-prompts";
import { asksIfThere, followUps, selfKind, wantsCircular, wantsThing, wantsWriting } from "./ask";
import { fromBanglish } from "./banglish";
import { bestPassage, detectLang, isFollowUp, localiseLinks, meaningfulTerms, pick, smallTalk, taka, type Lang } from "./agent-core";
import { chatIntent, chatReply, vary } from "./chat";
import { knowledgeAnswer } from "./knowledge";
import { clean, isRemark, keepTalking, talk } from "./talk";
import { publishedHelp } from "./index";
import { KB } from "./kb";
import { countUse, keptFor, pickVersion, rememberAnswer, type LearnedHit, type May } from "./learned";
import { intentOf, normalize, search, terms, type HelpDoc } from "./search";
import { circularAnswer, factsOf, selfAnswer } from "./self";
import { STUDY, starters } from "./starters";

/*
 * Disha, the help centre's support agent. It answers from Nirdeshona's own content and data, in
 * this order: small talk → asking for a person → the reader's own account (signed in) → live
 * site data (plans and prices, upcoming live exams) → the agent's knowledge (kb.ts) and the help
 * articles → the site's own articles, courses, exams and documents. Only when none of that fits a
 * real question does it ask an AI model, with the matching help text as its only source, the
 * reader's personal details removed and a daily number per person (Admin → Settings → Free AI use).
 * Before any AI call it looks in its learned answers (learned.ts): a question answered once by AI
 * — or written by an editor — is answered from there, in one of several versions, with no AI call.
 */
type AiOut = { versions: string[]; provider: string; model: string };

export type AgentTurn = { role: "user" | "agent"; text: string };
export type AgentCard = { title: string; href: string; sub?: string | null };
export type AgentReply = {
  lang: Lang;
  text: string;
  cards?: AgentCard[];
  suggestions: string[];
  /** Offer to pass the question to a person (the chat shows the hand-off form). */
  handoff?: boolean;
  /** Ask the reader to sign in for this (the chat shows a login button). */
  login?: boolean;
  /** Where to read more. */
  sources?: { title: string; path: string }[];
  /** The kept answer this is, to tell it another way. */
  of?: string;
  source: "bank" | "smalltalk" | "chat" | "handoff" | "account" | "data" | "kb" | "help" | "learned" | "site" | "ai" | "fallback";
  /** Which entry it was: kb:<id>, help:<slug> or learned:<uuid>. */
  sourceId?: string;
  model?: string;
  version?: string;
  /** Why this answer, for the admin's test page; never sent to a reader. */
  why?: string;
};
/** From the admin or the owner's settings, not from the reader. */
export type AgentTune = { /** lib/help/behaviour-rules mannerNote */ manner?: string; /** Say where AI would answer instead of asking it (a test). */ noAi?: boolean; /** The plan a test reader has. */ plan?: "free" | "pro"; /** Counts a free AI answer (lib/ai/free-use); none in a test. */ free?: FreeTurn };
const WOULD_ASK: AiOut = { versions: ["(AI would write this answer.)"], provider: "none", model: "not asked" };

export const AGENT_NAME = { bn: "দিশা", en: "Disha" } as const;

export type Viewer = { id: string; name: string } | null;
type Doc = HelpDoc & { kind: "kb" | "help"; href?: string; next?: string[] };

const CONFIDENT = 5;

const L = {
  bn: {
    greeting: [
      "আসসালামু আলাইকুম! আমি দিশা, নির্দেশনার সহায়তা থেকে। কী নিয়ে সাহায্য লাগবে বলুন — অ্যাকাউন্ট, পরীক্ষা, কোর্স, প্ল্যান, যেকোনো কিছু।",
      "হ্যালো! আমি দিশা। নির্দেশনা ব্যবহার করতে গিয়ে কোথাও আটকে গেলে বলুন, একসাথে ঠিক করে ফেলি।",
      "ওয়ালাইকুম আসসালাম! কেমন আছেন? পড়াশোনা, পরীক্ষা নাকি একটু গল্প — কী দিয়ে শুরু করব? 😊",
      "হাই! দিশা হাজির। আজ কী নিয়ে কথা বলবেন — কোনো প্রশ্ন, পড়ার টিপস, নাকি একটা জোকস? 😄",
      "স্বাগতম! আপনার পড়াশোনার সঙ্গী দিশা এখানে। যা জানতে চান, নিঃসংকোচে লিখুন।",
    ],
    thanks: ["আপনাকেও ধন্যবাদ! আর কিছু লাগলে এখানেই লিখবেন।", "খুশি হলাম কাজে লাগাতে পেরে। আর কোনো প্রশ্ন আছে?", "আপনার উপকারে আসতে পেরে ভালো লাগল! 😊", "যেকোনো সময়! পড়াশোনা ভালো চলুক। 📚"],
    bye: ["ভালো থাকবেন! দরকার হলে যেকোনো সময় এখানে চলে আসবেন।", "আল্লাহ হাফেজ! পড়াশোনা ভালো চলুক।", "আবার কথা হবে! নিজের যত্ন নেবেন। 🌸", "বিদায়! পরের পরীক্ষায় দারুণ কিছু করুন। 💪"],
    how: ["ভালো আছি, জিজ্ঞেস করার জন্য ধন্যবাদ! আপনি কেমন আছেন? কীভাবে সাহায্য করতে পারি?", "আলহামদুলিল্লাহ, ভালো! আজ আপনার দিন কেমন যাচ্ছে? 😊", "দারুণ আছি — আপনার সাথে কথা বলে আরও ভালো লাগছে! পড়াশোনা কেমন চলছে?"],
    ok: ["আচ্ছা। আর কিছু জানতে চাইলে বলুন।", "ঠিক আছে! অন্য কোনো বিষয়ে সাহায্য লাগবে?", "জি, বুঝেছি। আর কিছু?", "ঠিক আছে! আমি এখানেই আছি। 😊"],
    who: "আমি দিশা, নির্দেশনার AI সহকারী ও শিক্ষক। অ্যাকাউন্ট, পরীক্ষা, কোর্স, প্ল্যান নিয়ে সাহায্য করি, আবার পড়ার প্রশ্নও বুঝিয়ে দিই। লগইন করা থাকলে বই বা খাতার ছবিও দিতে পারেন। যা পারব না, তা আমাদের দলের কাছে পৌঁছে দেব।",
    bot: "আমি দিশা, নির্দেশনার স্বয়ংক্রিয় সহায়তা সহকারী — মানুষ নই, তবে নির্দেশনার সব নিয়ম আর আপনার অ্যাকাউন্টের তথ্য দেখে উত্তর দিতে পারি। মানুষের সাথে কথা বলতে চাইলে বলুন, আপনার প্রশ্নটি আমাদের দলের কাছে পাঠিয়ে দেব।",
    upset: "দুঃখিত, ঝামেলায় পড়েছেন বুঝতে পারছি। ঠিক কী হচ্ছে একটু খুলে বলবেন? (কোন পেজে, কী করতে গিয়ে, কী দেখাচ্ছে) — আমি এখনই দেখছি। চাইলে সরাসরি আমাদের দলের কাছেও পাঠাতে পারি।",
    handoff: "অবশ্যই। নিচের ফর্মে আপনার সমস্যাটা লিখে পাঠান — আমাদের দলের একজন ইমেইলে উত্তর দেবেন, সাধারণত এক কর্মদিবসের মধ্যে। এই কথোপকথনটিও সাথে যাবে, তাই আবার সব লিখতে হবে না।",
    login: "এটা আপনার অ্যাকাউন্টের তথ্য, তাই আগে লগইন করতে হবে। লগইন করে আবার জিজ্ঞেস করুন — সাথে সাথে দেখিয়ে দেব।",
    open: ["অবশ্যই, বলছি।", "ভালো প্রশ্ন।", "এভাবে করুন —", "বুঝেছি।"],
    more: "পুরো নির্দেশিকা",
    related: "এগুলোও কাজে লাগতে পারে:",
    site: "সরাসরি উত্তর আমার কাছে নেই, তবে নির্দেশনায় এ বিষয়ে এগুলো আছে:",
    unsure: "এটার নিশ্চিত উত্তর এই মুহূর্তে আমার কাছে নেই — ভুল কিছু বলতে চাই না। প্রশ্নটা একটু অন্যভাবে লিখে দেখবেন? অথবা চাইলে আমাদের দলের কাছে পাঠিয়ে দিই, তাঁরা ইমেইলে জানাবেন।",
    aiNote: "",
    results: "আপনার সাম্প্রতিক ফলাফল:",
    noResults: "এখনো কোনো পরীক্ষার ফল নেই। [পরীক্ষা](/bn/exams) থেকে একটি দিয়ে দেখুন!",
    plan: (name: string, until: string | null, trial: boolean) => `আপনি এখন **${name}** প্ল্যানে আছেন${trial ? " (ফ্রি ট্রায়াল)" : ""}${until ? ` — মেয়াদ **${until}** পর্যন্ত` : ""}। বিস্তারিত আর ব্যবহারের হিসাব: [আমার প্ল্যান](/bn/dashboard/plan)।`,
    free: "আপনি এখন **ফ্রি** প্ল্যানে আছেন। প্রো-তে ৭ দিনের ফ্রি ট্রায়াল আছে, শেষে নিজে থেকে টাকা কাটে না। [প্ল্যান ও দাম](/bn/pricing) দেখুন।",
    courses: "আপনার কোর্সগুলো:",
    noCourses: "এখনো কোনো কোর্সে ভর্তি হননি। [কোর্স](/bn/courses) থেকে পছন্দেরটা শুরু করুন — বেশিরভাগই ফ্রি।",
    certs: "আপনার সার্টিফিকেট:",
    noCerts: "এখনো কোনো সার্টিফিকেট নেই। কোনো কোর্সের সব পাঠ শেষ করলে নিজে থেকেই তৈরি হবে।",
    prices: "নির্দেশনা প্রো-র বর্তমান দাম:",
    priceNote: "প্রতিটিতে **৭ দিনের ফ্রি ট্রায়াল**, অটো-রিনিউ নেই। কিনতে [প্ল্যান ও দাম](/bn/pricing) পাতায় প্ল্যানের নিচে **কিনুন** চাপুন। ফ্রিতেও লেখা, প্র্যাকটিস পরীক্ষা, রিভিশন আর টুলস চলে।",
    live: "সামনের লাইভ পরীক্ষা:",
    noLive: "এই মুহূর্তে কোনো লাইভ পরীক্ষা নির্ধারিত নেই। নতুন পরীক্ষা এলে নোটিফিকেশন পাবেন; ততক্ষণ [প্র্যাকটিস পরীক্ষা](/bn/exams) দিতে পারেন।",
    pct: (n: number) => `${n.toLocaleString("bn-BD")}%`,
    lessons: (d: number, t: number) => `${d.toLocaleString("bn-BD")}/${t.toLocaleString("bn-BD")} পাঠ`,
    per: { month: "মাস", year: "বছর", free: "" } as Record<string, string>,
    count: (n: number, u: string) => `${n.toLocaleString("bn-BD")} ${u}`,
  },
  en: {
    greeting: [
      "Hi! I'm Disha from Nirdeshona support. What can I help with — your account, exams, courses, plans, anything.",
      "Hello! I'm Disha. Stuck somewhere on Nirdeshona? Tell me and we'll sort it out.",
      "Hey there! Study question, exam help or just a chat — where shall we start? 😊",
      "Hi! Disha here, your study buddy. Ask me anything.",
    ],
    thanks: ["You're welcome! Write here any time you need something.", "Glad that helped. Anything else?", "Any time! Good luck with your studies. 📚"],
    bye: ["Take care! Come back here whenever you need help.", "Bye for now — good luck with your studies!", "See you! Look after yourself. 🌸"],
    how: ["I'm doing well, thanks for asking! How are you? How can I help?", "Great, thanks! How's your day going? 😊"],
    ok: ["Alright. Ask me anything else you need.", "Okay! Anything else I can help with?", "Got it. I'm right here. 😊"],
    who: "I'm Disha, Nirdeshona's AI assistant and teacher. I help with your account, exams, courses and plans, and I explain study questions too. Signed in, you can also send a photo of your book or notes. What I can't solve, I'll pass to our team.",
    bot: "I'm Disha, Nirdeshona's automated support assistant — not a person, but I can look at Nirdeshona's rules and your own account to answer. If you'd rather talk to a person, say so and I'll pass your question to our team.",
    upset: "Sorry you're having trouble. Could you tell me a little more — which page, what you were trying to do, and what you see? I'll look right away. I can also send it straight to our team.",
    handoff: "Of course. Describe the problem in the form below — someone from our team will reply by e-mail, usually within one working day. This conversation goes with it, so you won't need to repeat yourself.",
    login: "That's your account information, so please log in first. Then ask again and I'll show you right away.",
    open: ["Sure, here's how.", "Good question.", "Here you go —", "Got it."],
    more: "Full guide",
    related: "These may help too:",
    site: "I don't have a direct answer, but Nirdeshona has these on the topic:",
    unsure: "I don't have a sure answer to that right now — and I'd rather not guess. Could you put it another way? Or I can pass it to our team and they'll reply by e-mail.",
    aiNote: "",
    results: "Your recent results:",
    noResults: "No exam results yet. Try one from [Exams](/en/exams)!",
    plan: (name: string, until: string | null, trial: boolean) => `You're on the **${name}** plan${trial ? " (free trial)" : ""}${until ? ` — valid until **${until}**` : ""}. Details and usage: [My plan](/en/dashboard/plan).`,
    free: "You're on the **Free** plan. Pro comes with a 7-day free trial and never charges automatically. See [Plans & pricing](/en/pricing).",
    courses: "Your courses:",
    noCourses: "You haven't joined a course yet. Start one from [Courses](/en/courses) — most are free.",
    certs: "Your certificates:",
    noCerts: "No certificates yet. Finish every lesson of a course and one is issued automatically.",
    prices: "Nirdeshona Pro prices right now:",
    priceNote: "Each comes with a **7-day free trial** and no auto-renewal. To buy, press **Buy** under a plan on [Plans & pricing](/en/pricing). Free still includes blog posts, practice exams, revision and tools.",
    live: "Upcoming live exams:",
    noLive: "No live exam is scheduled right now. You'll get a notification when one is; meanwhile try a [practice exam](/en/exams).",
    pct: (n: number) => `${n}%`,
    lessons: (d: number, t: number) => `${d}/${t} lessons`,
    per: { month: "month", year: "year", free: "" } as Record<string, string>,
    count: (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"}`,
  },
};

const HUMAN = /(মানুষের সাথে|মানুষ চাই|কর্মীর সাথে|এডমিনের সাথে|অ্যাডমিনের সাথে|সাপোর্ট টিম|কাস্টমার কেয়ার|কল দিন|real person|human|talk to (a )?(person|someone|agent|admin)|customer (care|service)|support team|live agent|manush)/;

const dateOf = (d: Date, lang: Lang) => d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });

function kbDocs(lang: Lang): Doc[] {
  return KB.map((e) => ({ id: `kb:${e.id}`, kind: "kb", title: e[lang].q, body: e[lang].a, keywords: e.keys, next: e.next }));
}

async function docsFor(lang: Lang): Promise<Doc[]> {
  const help = await publishedHelp(lang).catch(() => []);
  return [...kbDocs(lang), ...help.map((h) => ({ id: `help:${h.slug}`, kind: "help" as const, title: h.title, summary: h.summary, body: h.body, keywords: h.keywords, href: `/${lang}/help/${h.slug}` }))];
}

function suggestionsFrom(lang: Lang, top: Doc | null, rest: Doc[]): string[] {
  const out: string[] = [];
  const nextIds = top?.next ?? [];
  for (const id of nextIds) {
    const e = KB.find((k) => k.id === id);
    if (e) out.push(e[lang].q);
  }
  // Skip other hits on the same subject (a help article about what was just answered).
  const sameTopic = (d: Doc) => !!top && (top.keywords ?? []).some((k) => k.length > 3 && d.title.toLowerCase().includes(k.toLowerCase()));
  for (const d of rest) if (out.length < 3 && !out.includes(d.title) && !sameTopic(d)) out.push(d.title);
  return out.slice(0, 3);
}

async function log(lang: Lang, q: string, results: number) {
  const query = normalize(q).slice(0, 200);
  if (query) await db.insert(helpSearches).values({ locale: lang, query, results, source: "assistant" }).catch(() => {});
}

/* -------------------------------------------------------------- account */

async function accountAnswer(kind: "results" | "plan" | "courses" | "certs", lang: Lang, viewer: Viewer): Promise<AgentReply> {
  const T = L[lang];
  if (!viewer) return { lang, text: T.login, login: true, suggestions: lang === "bn" ? ["লগইন ছাড়া পরীক্ষা দেওয়া যায়?", "নির্দেশনায় কী কী আছে?"] : ["Can I take an exam without logging in?", "What is on Nirdeshona?"], source: "account" };
  if (kind === "results") {
    const now = Date.now();
    const rows = (await listMyAttempts(viewer.id))
      .filter((a) => a.attempt.status === "graded" && (!a.resultPublishAt || a.resultPublishAt.getTime() <= now))
      .slice(0, 5);
    if (!rows.length) return { lang, text: T.noResults, suggestions: lang === "bn" ? ["আমার জন্য একটা পরীক্ষা বেছে দাও", "পরীক্ষা কীভাবে দেব?"] : ["Which exam should I take?", "How do I take an exam?"], source: "account" };
    return {
      lang,
      text: T.results,
      cards: rows.map((a) => ({
        title: a.title,
        href: `/${lang}/exams/attempt/${a.attempt.id}`,
        sub: a.attempt.maxScore > 0 ? T.pct(Math.round((a.attempt.totalScore / a.attempt.maxScore) * 100)) : null,
      })),
      suggestions: lang === "bn" ? ["শেষ পরীক্ষায় কোথায় ভুল করলাম?", "আমি কোন অধ্যায়ে দুর্বল?", "আজ কী পড়ব?"] : ["Where did I go wrong in my last exam?", "Where am I weak?", "What should I study today?"],
      source: "account",
    };
  }
  if (kind === "plan") {
    const { plan, sub } = await activePlan(viewer.id);
    if (!sub || !plan || plan.slug === "free") return { lang, text: T.free, suggestions: lang === "bn" ? ["ফ্রি আর প্রোর পার্থক্য কী?", "প্রো প্ল্যানের দাম কত?"] : ["What's the difference between Free and Pro?", "How much is Pro?"], source: "account" };
    const name = lang === "bn" ? plan.nameBn : plan.nameEn;
    return { lang, text: T.plan(name, sub.endsAt ? dateOf(sub.endsAt, lang) : null, sub.status === "trialing"), suggestions: [], source: "account" };
  }
  if (kind === "courses") {
    const rows = await myCourses(viewer.id);
    if (!rows.length) return { lang, text: T.noCourses, suggestions: [lang === "bn" ? "আমার জন্য কোন কোর্স ভালো?" : "Which course is right for me?"], source: "account" };
    return {
      lang,
      text: T.courses,
      cards: rows.slice(0, 5).map((c) => ({
        title: c.title,
        href: c.lastLessonId ? `/${lang}/courses/${c.slug}/learn/${c.lastLessonId}` : `/${lang}/courses/${c.slug}`,
        sub: T.lessons(Number(c.done), Number(c.total)),
      })),
      suggestions: lang === "bn" ? ["এখন কোন পাঠ পড়ব?", "সার্টিফিকেট কীভাবে পাব?"] : ["What's my next lesson?", "How do I get a certificate?"],
      source: "account",
    };
  }
  const certs = await myCertificates(viewer.id);
  if (!certs.length) return { lang, text: T.noCerts, suggestions: [lang === "bn" ? "আমার কোর্সগুলো" : "My courses"], source: "account" };
  return {
    lang,
    text: T.certs,
    cards: certs.slice(0, 5).map((c) => ({ title: c.cert.courseTitle, href: `/${lang}/certificates/${c.cert.serial}`, sub: dateOf(c.cert.issuedAt, lang) })),
    suggestions: [],
    source: "account",
  };
}

function accountKind(message: string): "results" | "plan" | "courses" | "certs" | null {
  const t = terms(message);
  const n = normalize(message);
  const mine = t.has("@mine");
  if (intentOf(message) === "my_results") return "results";
  if ((mine && t.has("@payment")) || /(আমার প্ল্যান|ট্রায়াল কবে শেষ|মেয়াদ কবে|my plan|my subscription|when does my (trial|plan))/.test(n)) return "plan";
  if (mine && t.has("@certificate")) return "certs";
  if (mine && t.has("@course")) return "courses";
  return null;
}

/* -------------------------------------------------------------- live data */

async function pricesAnswer(lang: Lang): Promise<AgentReply> {
  const T = L[lang];
  const [all, shop] = await Promise.all([listPlans(true), shelf().catch(() => ({ courses: [], packages: [] }))]);
  const plans = all.filter((p) => p.priceBdt > 0);
  const lines = plans.map((p) => {
    const name = lang === "bn" ? p.nameBn : p.nameEn;
    const span = p.intervalCount > 1 ? T.count(p.intervalCount, T.per[p.interval] ?? "") : T.per[p.interval] ?? "";
    return `- **${name}** — ${taka(p.priceBdt, lang)}${span ? ` / ${span}` : ""}${p.compareBdt && p.compareBdt > p.priceBdt ? ` ~~${taka(p.compareBdt, lang)}~~` : ""}`;
  });
  // Packages and single courses, only when some are on sale.
  const extra = [...shop.packages.map((p) => ({ name: lang === "bn" ? p.nameBn : p.nameEn, price: p.priceBdt!, term: p.courseIds.length ? termText(termOf(p), lang) : "" })), ...shop.courses.filter((c) => onSale(c)).map((c) => ({ name: c.title, price: c.priceBdt!, term: termText(termOf(c), lang) }))]
    .slice(0, 8)
    .map((x) => `- **${x.name}** — ${taka(x.price, lang)}${x.term ? ` (${x.term})` : ""}`);
  const once = extra.length ? `\n\n${lang === "bn" ? "একবারে কেনা যায়, মাসে মাসে নয়:" : "Bought once, not every month:"}\n\n${extra.join("\n")}` : "";
  const text = `${T.prices}\n\n${lines.join("\n")}${once}\n\n${T.priceNote}\n\n[${lang === "bn" ? "সব প্ল্যান তুলনা করুন" : "Compare all plans"}](/${lang}/pricing)`;
  return { lang, text, suggestions: [lang === "bn" ? "ফ্রি ট্রায়াল কীভাবে কাজ করে?" : "How does the free trial work?", lang === "bn" ? "আমার প্ল্যান কোনটা?" : "Which plan am I on?"], source: "data" };
}

/** Free beside Pro, from the plans' own limits (Admin → Plans), so it is always what is true today. */
async function compareAnswer(lang: Lang): Promise<AgentReply> {
  const bn = lang === "bn";
  const plans = await listPlans(true);
  const pro = plans.find((p) => p.priceBdt > 0);
  const [a, b] = await Promise.all([planLimits(plans.find((p) => p.slug === "free")?.id ?? null), planLimits(pro?.id ?? null)]);
  const per = { day: bn ? "/দিন" : "/day", month: bn ? "/মাস" : "/month", total: "" };
  const show = (k: Feature, v: number | null) => (FEATURES[k].period === "total" ? (v === 0 ? "—" : "✓") : v === null ? (bn ? "যত খুশি" : "No limit") : v === 0 ? "—" : `${v.toLocaleString(bn ? "bn-BD" : "en-US")}${per[FEATURES[k].period]}`);
  const rows = (Object.keys(FEATURES) as Feature[]).filter((k) => FEATURES[k].live && a[k] !== b[k]).map((k) => `| ${bn ? FEATURES[k].bn : FEATURES[k].en} | ${show(k, a[k])} | ${show(k, b[k])} |`);
  const num = (v: number) => v.toLocaleString(bn ? "bn-BD" : "en-US");
  rows.unshift(`| ${bn ? "AI ক্রেডিট" : "AI credits"} | ${num(plans.find((p) => p.slug === "free")?.credits ?? 0)}${per.month} | ${num(pro?.credits ?? 0)}${per.month} |`);
  const text = bn
    ? `পরীক্ষা, ফলাফল, ব্যাখ্যা, রিভিশন, টুলস আর লেখা ফ্রিতেই আছে। প্রোতে যা বাড়ে:\n\n| | ফ্রি | প্রো |\n|---|---|---|\n${rows.join("\n")}\n\n[প্ল্যান ও দাম](/${lang}/pricing)`
    : `Exams, results, explanations, revision, tools and blog posts are free. Pro adds:\n\n| | Free | Pro |\n|---|---|---|\n${rows.join("\n")}\n\n[Plans & pricing](/${lang}/pricing)`;
  return { lang, text, suggestions: bn ? ["প্রো প্ল্যানের দাম কত?", "ফ্রি ট্রায়াল কীভাবে কাজ করে?", "প্রো কিনব কীভাবে?"] : ["How much is Pro?", "How does the free trial work?", "How do I buy Pro?"], source: "data" };
}

async function liveAnswer(lang: Lang): Promise<AgentReply> {
  const T = L[lang];
  const rows = await db
    .select({ slug: exams.slug, title: exams.title, startsAt: exams.startsAt })
    .from(exams)
    .where(and(eq(exams.mode, "live"), inArray(exams.status, ["scheduled", "open"]), eq(exams.custom, false), isNull(exams.joinCode), gt(exams.endsAt, new Date())))
    .orderBy(asc(exams.startsAt))
    .limit(5);
  if (!rows.length) return { lang, text: T.noLive, suggestions: [lang === "bn" ? "লাইভ পরীক্ষা কীভাবে হয়?" : "How do live exams work?"], source: "data" };
  return {
    lang,
    text: T.live,
    cards: rows.map((r) => ({ title: r.title, href: `/${lang}/exams/${r.slug}`, sub: r.startsAt ? r.startsAt.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" }) : null })),
    suggestions: [lang === "bn" ? "বিসিএস নিয়মের পরীক্ষা কী?" : "What are BCS-rule exams?", lang === "bn" ? "লাইভ পরীক্ষা কীভাবে হয়?" : "How do live exams work?"],
    source: "data",
  };
}

function dataKind(message: string): "prices" | "compare" | "live" | null {
  const t = terms(message);
  const n = normalize(message);
  if (/(ফ্রি|free).{0,30}(প্রো|pro).{0,20}(পার্থক্য|তফাত|তুলনা|difference|compare)|(difference|compare).{0,20}(free|pro)|(প্রো|প্রোতে|pro)( প্ল্যানে| প্ল্যান| plan)? ?(তে )?(কী|কি|what) ?(কী |কি )?(আছে|পাব|সুবিধা|do i get)|প্রো(র| প্ল্যানের) সুবিধা|what (do i get|is in|comes with).{0,12}pro/.test(n)) return "compare";
  if (t.has("@payment") && /(দাম|মূল্য|কত টাকা|খরচ|প্যাকেজ|price|cost|how much|fee|package|dam koto|^(প্রো|প্ল্যান|pro|plans?)( প্ল্যান| plans?)?$)/.test(n) && !/(ট্রায়াল|trial|পেমেন্ট কীভাবে|কীভাবে কিনব|how to pay|how do i pay)/.test(n)) return "prices";
  if ((t.has("@live") && t.has("@exam")) || /(কবে পরীক্ষা|পরের পরীক্ষা|সামনের পরীক্ষা|আগামী পরীক্ষা|next exam|upcoming exam|when is the (next )?exam)/.test(n)) {
    if (/(কীভাবে|কিভাবে|নিয়ম|how do|how does|rules)/.test(n)) return null;
    return "live";
  }
  return null;
}

/* -------------------------------------------------------------- site content */

/** Words worth searching the site for: the message without question words and generic concepts. */
function topicWords(message: string): string {
  const generic = new Set(["@ask", "@problem", "@mine", "@exam", "@course", "@write"]);
  return normalize(message)
    .split(" ")
    .filter((w) => w.length >= 3 && !generic.has([...terms(w)][0] ?? "") && terms(w).size > 0 && !/^(আছে|নেই|চাই|খুঁজ|পাব|কোথায়|about|find|want|need|there|any)/.test(w))
    .slice(0, 4)
    .join(" ");
}

/** What the site has on a question, shown beside an offer or a login. */
export const siteCards = async (message: string, lang: Lang, member = false): Promise<AgentCard[]> => relevantCards(message, await siteAnswer(message, lang, member)).slice(0, 3);

/** A member's post is shown as somebody's words, never as something Nirdeshona says. */
const cardOf = (f: Found, lang: Lang): AgentCard => ({
  title: f.title,
  href: `/${lang}${f.path === "/" ? "" : f.path}`,
  sub: f.byMember ? (lang === "bn" ? "গ্রুপে একজন লিখেছেন" : "Somebody wrote in a group") : (f.sub?.slice(0, 90) ?? null),
});

const KIND_WORDS: [string[], RegExp][] = [
  [["group"], /(?<![\u0980-\u09FF])গ্রুপ|\bgroups?\b/],
  [["document"], /(?<![\u0980-\u09FF])(ডকুমেন্ট|ফরম|ফর্ম)|\b(documents?|forms?)\b/],
  [["article"], /(?<![\u0980-\u09FF])(ব্লগ|পোস্ট)|\b(blog|posts?)\b/],
  [["lesson", "ict-lab"], /(?<![\u0980-\u09FF])(লেসন|পাঠ(?![\u0980-\u09FF])|ল্যাব)|\b(lessons?|labs?)\b/],
  [["notice", "circular"], /(?<![\u0980-\u09FF])নোটিশ|\bnotices?\b/],
];

async function siteAnswer(message: string, lang: Lang, member = false): Promise<AgentCard[]> {
  const q = topicWords(message);
  const kind = KIND_WORDS.find(([, re]) => re.test(clean(message)));
  if (q.length < 3 && !kind) return [];
  const words = q.split(" ").sort((a, b) => b.length - a.length);
  const tries = [q, words[0]].filter((x, i, a) => x && a.indexOf(x) === i);
  // The index of everything on the site (lib/registry); the old search only until it is filled for the first time.
  if (await indexReady().catch(() => false)) {
    // Tools know what people call their job ("ছবি ছোট করা"), in the code itself.
    const tools = relevantCards(message, findToolHits(message, lang, 2).map((h) => ({ title: h.title, href: `/${lang}${h.path}`, sub: h.snippet?.slice(0, 90) ?? null })));
    // "admission group": a word for the kind of thing narrows it down, and isn't looked for in the name.
    if (kind) {
      const name = q.split(" ").filter((w) => !kind[1].test(w)).join(" ");
      const found = name ? relevantCards(message, (await findContent(name, lang, { member, kinds: kind[0] }).catch(() => [])).map((f) => cardOf(f, lang))) : [];
      if (found.length) return found;
    }
    const named = kind && kind[1].exec(clean(message))?.[0];
    for (const t of [...tries, ...(named ? [named] : [])]) {
      const found = relevantCards(message, (await findContent(t, lang, { member }).catch(() => [])).map((f) => cardOf(f, lang)));
      if (found.length) return [...tools, ...found.filter((f) => !tools.some((x) => x.href === f.href))].slice(0, 5);
    }
    return tools;
  }
  for (const t of tries) {
    const [hits, courses] = await Promise.all([siteSearch(t, lang, 3).catch(() => []), listCourses(lang, { q: t }, 3).catch(() => [])]);
    const cards: AgentCard[] = [
      ...courses.map((c) => ({ title: c.title, href: `/${lang}/courses/${c.slug}`, sub: lang === "bn" ? "কোর্স" : "Course" })),
      ...hits.filter((h) => h.kind !== "category").map((h) => ({ title: h.title, href: h.path, sub: h.snippet?.slice(0, 90) ?? null })),
    ];
    if (cards.length) return cards.slice(0, 5);
  }
  return [];
}

/** A quote asked for: one from the site's own collection, never one made up. */
async function sayingAnswer(wanted: string, lang: Lang): Promise<AgentReply> {
  const bn = lang === "bn";
  const all = `/${lang}/quotes/all`;
  const [q, ...rest] = await sayingsAbout(wanted, lang).catch(() => []);
  const suggestions = bn ? ["সাহস নিয়ে বাণী", "রবীন্দ্রনাথের বাণী", "একটা বাণী বলো"] : ["Quotes about courage", "Quotes by Tagore", "Give me a quote"];
  if (!q) return { lang, text: bn ? `এমন কোনো বাণী আমাদের সংগ্রহে এখনো নেই। ভুল কথা কারও নামে বলতে চাই না, তাই বানিয়ে বলছি না। [সব বাণী](${all}) দেখতে পারেন।` : `There is no such quote in our collection yet, and I won't make one up in somebody's name. You can look through [all quotes](${all}).`, suggestions, source: "site" };
  const path = (x: typeof q) => `/${lang}${quotePath(x.categorySlug, x.no)}`;
  return {
    lang,
    text: `“${q.text}”\n\n— **${q.author}**${q.source ? `, ${q.source}` : ""}\n\n[${bn ? "বাণীটি খুলুন" : "Open this quote"}](${path(q)}) · [${bn ? "সব বাণী" : "All quotes"}](${all})`,
    cards: rest.map((x) => ({ title: `“${x.text.length > 90 ? `${x.text.slice(0, 90).trimEnd()}…` : x.text}”`, href: path(x), sub: x.author })),
    suggestions,
    source: "site",
  };
}

/** "Is there a course on X?" when there is none: said plainly, with what comes closest. */
async function notHereYet(kind: "exam" | "course", message: string, lang: Lang, member: boolean): Promise<AgentReply | null> {
  const words = topicWords(message).split(" ").filter((w) => w.length > 2 && !/^(পরীক্ষা|মডেল|টেস্ট|কোর্স|নির্দেশনা|সাইট|exams?|tests?|model|courses?|nirdeshona|site)/.test(w));
  if (!words.length || !(await indexReady().catch(() => false))) return null;
  // Perhaps it goes by another name and only its text says so.
  const there = await findContent(words.join(" "), lang, { member, kinds: [kind], limit: 4 }).catch(() => []);
  if (there.length) return { lang, text: L[lang].site, cards: there.map((f) => cardOf(f, lang)), suggestions: [], source: "site" };
  const near = await findContent(words.join(" "), lang, { member, any: true, limit: 4, kinds: ["course", "exam", "lesson", "article", "chapter", "ict-lab"] }).catch(() => []);
  const bn = lang === "bn";
  const all = kind === "course" ? `[${bn ? "সব কোর্স" : "All courses"}](/${lang}/courses)` : `[${bn ? "সব পরীক্ষা" : "All exams"}](/${lang}/exams)`;
  const said = bn ? `এই ${kind === "course" ? "কোর্সটা" : "পরীক্ষাটা"} এখনো আসেনি। আপনি চেয়েছেন, সেটা আমাদের দলের তালিকায় লিখে রাখলাম।` : `We don't have this ${kind} yet. I've put it on our team's list of what people ask for.`;
  return { lang, text: `${said} ${near.length ? (bn ? "কাছাকাছি যা আছে:" : "What comes closest:") : ""}\n\n${all}`, cards: near.map((f) => cardOf(f, lang)), suggestions: [], source: "site" };
}

/** An exam or course asked for by name; null when nothing of that kind matches. */
async function findThing(kind: "exam" | "course", message: string, lang: Lang): Promise<AgentReply | null> {
  const at = kind === "exam" ? `/${lang}/exams/` : `/${lang}/courses/`;
  const words = topicWords(message).split(" ").filter((w) => w.length > 1 && !/^(পরীক্ষা|মডেল|টেস্ট|কোর্স|exams?|tests?|model|courses?|any|there|where|find|show|looking)/.test(w));
  if (!words.length) return null;
  const q = words.join(" ");
  const found = kind === "course" ? (await listCourses(lang, { q }, 4).catch(() => [])).map((c) => ({ title: c.title, href: `${at}${c.slug}`, sub: null })) : (await listOpenExams(lang, { q: [...words].sort((a, b) => b.length - a.length)[0], limit: 60 })).map((e) => ({ title: e.exam.title, href: `${at}${e.exam.slug}`, sub: null }));
  const cards = found.filter((c) => words.every((w) => c.title.toLowerCase().includes(w.replace(/(ের|এর|র|তে)$/u, "")))).slice(0, 5);
  if (!cards.length) return null;
  const bn = lang === "bn";
  return {
    lang,
    text: kind === "exam" ? (bn ? `আছে! এগুলো দেখুন; সব পরীক্ষা [এখানে](${at.slice(0, -1)})।` : `Yes, have a look at these; all exams are [here](${at.slice(0, -1)}).`) : bn ? `আছে! সব কোর্স [এখানে](${at.slice(0, -1)})।` : `Yes! All courses are [here](${at.slice(0, -1)}).`,
    cards,
    suggestions: kind === "exam" ? (bn ? ["নিজের কুইজ বানাব কীভাবে?", "পরীক্ষা কীভাবে দেব?"] : ["How do I make my own quiz?", "How do I take an exam?"]) : bn ? ["কোর্সের সার্টিফিকেট পাব কীভাবে?", "আমার জন্য কোন কোর্স ভালো?"] : ["How do I get a course certificate?", "Which course is right for me?"],
    source: "site",
  };
}

/** Follow-up chips for a ready answer: explaining more needs the AI teacher, so a guest gets other topics instead. */
function learnMore(lang: Lang, viewer: Viewer, message: string, text: string): string[] {
  const i = lang === "bn" ? 0 : 1;
  const all = Object.values(STUDY).find((l) => l.some((q) => knowledgeAnswer(q[i], lang)?.text === text)) ?? STUDY.any;
  const others = all.map((q) => q[i]).filter((q) => knowledgeAnswer(q, lang)?.text !== text);
  const at = text.length % Math.max(1, others.length);
  const next = [...others.slice(at), ...others.slice(0, at)];
  return viewer ? [...followUps(message, text, lang).slice(0, 2), next[0] ?? ""] : next.slice(0, 3);
}

/** Words that make a question about Nirdeshona itself (its account, exams, courses, plans…). */
const SITE_WORDS = new RegExp(
  // Whole words only: a proton isn't Pro, a planet isn't a plan, an example isn't an exam.
  "(?<![\\u0980-\\u09FF])(?:নির্দেশনা|সাইট|ওয়েবসাইট|অ্যাকাউন্ট|একাউন্ট|লগইন|সাইন ?ইন|পাসওয়ার্ড|প্ল্যান|পেমেন্ট|বিকাশ(?= ?(?:এ |এ$|দিয়ে|নম্বর|পেমেন্ট|করে))|নগদে?(?= ?(?:দিয়ে|নম্বর|পেমেন্ট))|সার্টিফিকেট|সনদ|কোর্স|পরীক্ষা দেব|পরীক্ষা দিব|মডেল টেস্ট|প্র্যাকটিস|রিভিশন|পয়েন্ট|ব্যাজ|গ্রুপ|কমিউনিটি|পোস্ট|প্রোফাইল|নোটিফিকেশন|ড্যাশবোর্ড|ফলাফল|রেজাল্ট|ব্লগ|অ্যাপ(?!োল|ে[ল])|ডার্ক মোড|ভাষা বদল|রিপোর্ট|ট্র্যাশ|মুছ|দিশা|সাথী|বিজ্ঞাপন)" +
    "|(?<![\\u0980-\\u09FF])প্রো(?:র|তে|কে|টা)?(?![\\u0980-\\u09FF])" +
    "|\\b(?:nirdeshona|(?:website|account|plan|payment|certificate|course|exam|point|badge|group|post|profile|notification|result|blog|app|report|ad)s?|log ?in|sign ?in|password|pro|practice|revision|community|dashboard|dark mode|trash|delete|disha|sathi)\\b",
  "i",
);

const CARD_STOP = new Set("সম্পর্কে নিয়ে বিষয়ে বলো বলুন বলেন জানাও কিছু তথ্য দাও দিন একটু আমাকে কী কি কেন কীভাবে কিভাবে কোথায় কবে কত কোন জানো জানেন হয় হবে করে করব করবো আছে নেই about tell what how why where when which the and with from your for".split(" "));

/** Site cards that share a real word (not "about", "tell"…) with the question; the rest are noise. */
function relevantCards(message: string, cards: AgentCard[]): AgentCard[] {
  // Both sides in one spelling: ড় and য় are written in two ways.
  const words = clean(message)
    .split(" ")
    .map((w) => w.normalize("NFC").replace(/(ের|এর|র|য়ে|তে|কে|দের|গুলো|টি|টা)$/u, ""))
    .filter((w) => w.length >= 3 && !CARD_STOP.has(w));
  if (!words.length) return [];
  return cards.filter((c) => {
    const hay = `${c.title} ${c.sub ?? ""}`.normalize("NFC").toLowerCase();
    return words.some((w) => hay.includes(w));
  });
}

/* -------------------------------------------------------------- AI (rare) */

/** Asks for a reply until one passes its checks (Workers AI or Gemini, lib/ai/tasks); null when none does. */
async function askAi(feature: "support" | "chat", ask: HelpAsk, tune: AgentTune | undefined, read: (text: string) => HelpReply): Promise<AiOut | null> {
  let good: HelpReply | null = null;
  try {
    const r = await completeJson({ ...ask, feature, who: tune?.free?.person, accept: (text) => ((good = read(text)).ok ? null : good.why) });
    const v = good as HelpReply | null;
    return v?.ok && v.found && v.versions.length ? { versions: v.versions, provider: r.provider, model: r.model } : null;
  } catch (err) {
    if (!(err instanceof AiBudgetError)) console.warn(`[help agent] ${feature}`, err instanceof Error ? err.message : err);
    return null;
  }
}

/** A question about the site, answered only from the help texts given. */
async function aiAnswer(message: string, lang: Lang, context: Doc[], tune?: AgentTune): Promise<AiOut | null> {
  if (tune?.noAi) return WOULD_ASK;
  if (!taskReady("support") || (tune?.free && !(await tune.free.take()))) return null;
  return askAi("support", answerPrompt(message, lang, context, tune?.manner), tune, (text) => readAnswer(text, lang, context, message));
}

/**
 * Disha as a study companion when nothing on the site answers: general knowledge and friendly
 * conversation, short and warm. Never states Nirdeshona facts (prices, rules, dates): those come only
 * from the site's own data above.
 */
async function aiChat(message: string, lang: Lang, history: AgentTurn[], tune?: AgentTune): Promise<AiOut | null> {
  if (message.trim().split(/\s+/).length < 2) return null;
  if (tune?.noAi) return WOULD_ASK;
  if (!taskReady("chat") || (tune?.free && !(await tune.free.take()))) return null;
  return askAi("chat", chatPrompt(message, lang, history, tune?.manner), tune, (text) => readChat(text, lang));
}

/**
 * Show one version of a fresh AI answer and keep them all, so the question is never sent to the AI
 * again. Only a question that stands on its own is kept (a follow-up depends on the chat before it).
 */
async function fromAi(out: AiOut, ctx: { message: string; lang: Lang; standalone: boolean; kind: "help" | "study"; from?: string }): Promise<string> {
  const text = pickVersion(out.versions) ?? out.versions[0]!;
  if (ctx.standalone) await rememberAnswer({ lang: ctx.lang, question: ctx.message, answers: out.versions, kind: ctx.kind, from: ctx.from, provider: out.provider, model: out.model }).catch(() => {});
  return text;
}

/* -------------------------------------------------------------- main */

/**
 * `teach` is Disha's AI teacher (disha.ts), asked for a study question nothing here answers; null
 * from it lets the short study companion try. `inCourse`: the reader is inside HSC ICT, where a
 * question is about the lesson unless it plainly names something of the site.
 */
export async function agentReply(input: { message: string; history: AgentTurn[]; uiLocale: Lang; viewer: Viewer; inCourse?: boolean; path?: string; /** The question this one follows, when it can't stand alone. */ before?: string; /** May they read an answer from a paid lesson? */ may?: May; /** A reply instead of any study answer: their own exam is running. */ locked?: () => Promise<AgentReply | null>; teach?: () => Promise<AgentReply | null>; /** False: a temporary chat, nothing is kept. */ keep?: boolean; /** A test from the admin: nothing is counted or kept. */ dry?: boolean; tune?: AgentTune }): Promise<AgentReply> {
  const { history, viewer, inCourse = false, tune } = input;
  // A follow-up keeps the language of the conversation; otherwise the message decides.
  const lastUser = [...history].reverse().find((h) => h.role === "user")?.text ?? "";
  const lang = detectLang(input.message, lastUser ? detectLang(lastUser, input.uiLocale) : input.uiLocale);
  const message = fromBanglish(input.message, lang);
  const T = L[lang];
  const fromLearned = (a: LearnedHit): AgentReply => (a.human ? { lang, text: localiseLinks(a.text, lang) || T.handoff, handoff: true, suggestions: [], source: "handoff", sourceId: `learned:${a.id}` } : { lang, text: localiseLinks(a.text, lang), sources: a.sources.length ? a.sources : undefined, suggestions: [], source: "learned", sourceId: `learned:${a.id}`, of: a.worked ? undefined : a.id });
  const first = async () => starters(await factsOf(viewer?.id ?? null, lang), input.path ?? "", lang).slice(0, 4);
  const seed = normalize(message);
  const note: typeof log = input.dry ? async () => {} : log;

  // 0. Everyday talk (feelings come first, before anything else): jokes, tips, nerves, the time, a sum.
  const ci = chatIntent(message);
  if (ci === "care" || ci === "sad" || ci === "stress") return { lang, ...chatReply(ci, message, lang), source: "chat" };

  // 0b. What an editor corrected comes before everything else Disha knows.
  const { fixed, hit } = await keptFor({ message: input.message, lang, before: input.before, may: input.may, dry: input.dry });
  if (fixed) {
    if (!input.dry) countUse(fixed.id);
    await note(lang, message, 1);
    return { ...fromLearned(fixed), why: "A correction by an editor, which comes before everything else" };
  }

  // 1. Small talk and asking for a person.
  const st = smallTalk(message);
  if (st === "greeting") return { lang, text: vary(T.greeting, seed), suggestions: await first(), source: "smalltalk" };
  if (st === "thanks") return { lang, text: vary(T.thanks, seed), suggestions: [], source: "smalltalk" };
  if (st === "bye") return { lang, text: vary(T.bye, seed), suggestions: [], source: "smalltalk" };
  if (st === "how_are_you") return { lang, text: vary(T.how, seed), suggestions: await first(), source: "smalltalk" };
  if (st === "who") return { lang, text: T.who, suggestions: await first(), source: "smalltalk" };
  if (st === "bot") return { lang, text: T.bot, suggestions: [lang === "bn" ? "মানুষের সাথে কথা বলতে চাই" : "Talk to a person"], source: "smalltalk" };
  if (st === "ok") return { lang, text: vary(T.ok, seed), suggestions: (await first()).slice(0, 3), source: "smalltalk" };
  if (HUMAN.test(seed) || intentOf(message) === "contact") return { lang, text: T.handoff, handoff: true, suggestions: [], source: "handoff" };
  // Their own study, a plain question about the site, open circulars: before any talk or search.
  const self = selfKind(message);
  if (self) return viewer || self === "pick_course" || self === "pick_exam" ? selfAnswer(self, lang, viewer?.id ?? null, input.path) : accountAnswer("results", lang, null);
  const plainly = clean(message);
  if (dataKind(message) === "compare") return compareAnswer(lang);
  const site = KB.find((e) => e.ask?.test(plainly));
  if (site && plainly.split(" ").length <= 14) {
    await note(lang, message, 1);
    return { lang, text: localiseLinks(site[lang].a, lang), suggestions: suggestionsFrom(lang, { ...kbDocs(lang).find((d) => d.id === `kb:${site.id}`)! }, []), source: "kb", sourceId: `kb:${site.id}`, why: "Its pattern fits this question" };
  }
  if (!inCourse && wantsCircular(message)) return circularAnswer(message, lang);
  const saying = inCourse ? null : wantedSaying(message);
  if (saying !== null) return sayingAnswer(saying, lang);
  const thing = wantsThing(message);
  const found = thing && (await findThing(thing, message, lang));
  if (found) {
    await note(lang, message, found.cards?.length ?? 1);
    return found;
  }
  const missing = thing && asksIfThere(message) ? await notHereYet(thing, message, lang, !!viewer) : null;
  if (missing) {
    // Counted as not found: it joins the list of what people look for and we don't have.
    await note(lang, message, missing.text === T.site ? 1 : 0);
    return missing;
  }
  // "আরেকটা" after a joke, riddle, fact or tip: one more of the same; "উত্তর কী?" after a riddle.
  const lastSaid = [...history].reverse().find((h) => h.role === "agent")?.text ?? "";
  const lastIntent = lastUser ? chatIntent(lastUser) : null;
  if (/^(আর|আরো|আরও|আরেকটা|আরেকটি|আরও একটা|আরো একটা|another( one)?|one more|again|আবার)( দাও| বলো)?$/.test(plainly) && lastIntent && ["joke", "riddle", "fact", "tip", "motivate"].includes(lastIntent)) return { lang, ...chatReply(lastIntent, `${message}${history.length}`, lang), source: "chat" };
  const solution = /^(এর |এটার )?(উত্তর|সমাধান)(টা)? ?(কী|কি|বলো|দাও)?$|^(what'?s |what is )?(the )?answer$/.test(plainly) ? /(?:উত্তর|answer):?\s*(.+)$/i.exec(lastSaid.replace(/\s+/g, " "))?.[1] : null;
  if (solution && lastIntent === "riddle") return { lang, text: lang === "bn" ? `উত্তরটা হলো **${solution.trim()}** 😄 পেরেছিলেন?` : `It's **${solution.trim()}** 😄 Did you get it?`, suggestions: lang === "bn" ? ["আরেকটা ধাঁধা", "একটা মজার তথ্য বলো"] : ["Another riddle", "Tell me a fun fact"], source: "chat" };
  // Sums in the course may be binary or hexadecimal: the teacher works them out.
  if (ci && !(inCourse && ci === "math")) return { lang, ...chatReply(ci, message, lang), source: "chat" };
  // Everyday conversation (talk.ts): answers to Disha's own questions, what the reader is doing,
  // exams and results, festivals, questions about Disha… read against Disha's last message.
  const lastAgent = [...history].reverse().find((h) => h.role === "agent")?.text ?? "";
  const said = talk(message, lang, lastAgent);
  if (said) return { lang, ...said, source: "chat" };
  // A short remark, not a question: never answered with help articles or site cards.
  const remark = isRemark(message);
  // A piece of writing is the teacher's work, whatever its topic ("বিজয় দিবস রচনা লিখে দাও").
  const writing = wantsWriting(message);

  const aboutSite = SITE_WORDS.test(clean(message));
  // Two numbers or more is a sum about money, not a question about their plan.
  const problem = (message.match(/[\d০-৯]+/g) ?? []).length >= 2 && !/(নির্দেশনা|nirdeshona|প্ল্যান|প্রো|plan|pro( |$))/i.test(message);
  const siteToo = (!problem && !inCourse) || (aboutSite && message.trim().split(/\s+/).length <= 14);

  // 2. The reader's own account, then live site data.
  const acc = siteToo ? accountKind(message) : null;
  if (acc === "plan" && viewer && tune?.plan === "pro") return { lang, text: T.plan(lang === "bn" ? "প্রো" : "Pro", null, false), suggestions: [], source: "account" };
  if (acc) return accountAnswer(acc, lang, viewer);
  const data = siteToo ? dataKind(message) : null;
  if (data === "prices") return pricesAnswer(lang);
  if (data === "live") return liveAnswer(lang);

  // 3. Knowledge and help articles (a short follow-up borrows the previous question's words).
  const docs = await docsFor(lang);
  let hits = search(message, docs, 4);
  if ((!hits.length || hits[0].score < CONFIDENT) && lastUser && isFollowUp(message)) {
    const joined = search(`${lastUser} ${message}`, docs, 4);
    if (joined.length && joined[0].score > (hits[0]?.score ?? 0)) hits = joined;
  }
  const top = hits[0];
  if (top && top.score >= CONFIDENT && !remark && !writing && siteToo) {
    await note(lang, message, hits.length);
    const d = top.doc;
    const rest = hits.slice(1).filter((h) => h.score >= CONFIDENT / 2).map((h) => h.doc);
    const body = localiseLinks(d.kind === "kb" ? d.body : bestPassage(d.body, message), lang);
    const opener = d.kind === "help" ? `${pick(seed, T.open)} ` : "";
    const link = d.kind === "help" && d.href ? `\n\n[${T.more}: ${d.title}](${d.href})` : "";
    return { lang, text: `${opener}${opener && body.startsWith("1.") ? "\n\n" : ""}${body}${link}`, suggestions: suggestionsFrom(lang, d, rest), source: d.kind, sourceId: d.id, why: `Closest text, score ${top.score.toFixed(1)} (${CONFIDENT} is enough)` };
  }

  // While their own exam runs, nothing that could be its answer: neither knowledge nor a kept answer nor AI.
  const closed = remark || aboutSite ? null : await input.locked?.();
  if (closed) return closed;

  // 4. Learned answers (learned.ts): asked before — by AI once, or written by an editor. Never
  //     an AI call for a question Disha already knows.
  const learned = remark ? null : hit;
  if (learned) {
    if (!input.dry) countUse(learned.id);
    await note(lang, message, 1);
    return { ...fromLearned(learned), why: "Asked before: a kept answer to the same or a close question", ...(!learned.human && { suggestions: aboutSite ? hits.slice(0, 2).map((h) => h.doc.title) : viewer ? followUps(message, learned.text, lang) : [] }) };
  }
  // 4b. General knowledge (knowledge-data.ts): Bangladesh, history, science, maths, grammar, study…
  //    In the course only for a plain "what is X": longer questions there deserve the teacher.
  const known = remark || writing || input.before || (inCourse && message.trim().split(/\s+/).length > 4) ? null : knowledgeAnswer(message, lang);
  if (known) {
    await note(lang, message, 1);
    return { lang, text: known.text, suggestions: learnMore(lang, viewer, message, known.text), source: "kb", why: "General knowledge kept in the code" };
  }

  const standalone = !input.dry && input.keep !== false && !input.before && (!lastUser || !isFollowUp(message));

  // A question about the world, not about Nirdeshona: the study companion answers before any site
  // cards, and cards are shown only when they share a real word with the question.
  if (!remark && (!aboutSite || inCourse || writing || problem)) {
    const taught = input.teach && (inCourse || meaningfulTerms(message).length >= 1) ? await input.teach() : null;
    if (taught) {
      await note(lang, message, taught.text ? 1 : 0);
      return taught;
    }
    const chat = await aiChat(message, lang, history, tune);
    if (chat) {
      await note(lang, message, 1);
      const text = await fromAi(chat, { message, lang, standalone, kind: "study" });
      return { lang, text: localiseLinks(text, lang), suggestions: viewer ? followUps(message, text, lang) : [], source: "ai", model: chat.model, version: HELP_PROMPT };
    }
  }

  // 5. The site's own content on the topic (for real questions and topics, not chat).
  const cards = remark ? [] : relevantCards(message, await siteAnswer(message, lang, !!viewer));
  if (cards.length) {
    await note(lang, message, cards.length);
    return { lang, text: T.site, cards, suggestions: hits.slice(0, 2).map((h) => h.doc.title), source: "site" };
  }

  // 5. Rarely: an AI model, grounded on the nearest help text. Only for real questions.
  if (meaningfulTerms(message).length >= 3) {
    const ai = await aiAnswer(message, lang, hits.length ? hits.map((h) => h.doc) : docs.filter((d) => d.kind === "help").slice(0, 4), tune);
    if (ai) {
      await note(lang, message, 1);
      const text = await fromAi(ai, { message, lang, standalone, kind: "help" });
      return { lang, text: localiseLinks(text, lang), suggestions: hits.slice(0, 2).map((h) => h.doc.title), source: "ai", model: ai.model, version: HELP_PROMPT };
    }
  }
  // A word of the site was in it, yet the site has nothing on it ("blood groups"): a study question after all.
  if (!remark && aboutSite && !problem && !inCourse && !writing && input.teach) {
    const closedNow = await input.locked?.();
    const taught = closedNow ?? (await input.teach());
    if (taught) {
      await note(lang, message, taught.text ? 1 : 0);
      return taught;
    }
  }
  // 6. A friendly general answer (study questions, everyday chat): the AI as a study companion,
  //    never as a source of site facts, with the last few turns for context.
  const chat = await aiChat(message, lang, history, tune);
  if (chat) {
    await note(lang, message, 1);
    const text = await fromAi(chat, { message, lang, standalone, kind: "study" });
    return { lang, text: localiseLinks(text, lang), suggestions: viewer ? followUps(message, text, lang) : [], source: "ai", model: chat.model, version: HELP_PROMPT };
  }
  await note(lang, message, 0);
  if (remark) return { lang, ...keepTalking(lang, seed), source: "chat" };
  // Today's free AI answers are used up: say so, and offer people instead.
  if (tune?.free?.over)
    return {
      lang,
      text: lang === "bn" ? "আজ আমার AI দিয়ে দেওয়া ফ্রি উত্তরগুলো শেষ, কাল আবার পাবেন। সাইটের সাহায্য, আপনার ফলাফল আর সাধারণ প্রশ্নের উত্তর এখনো দিতে পারব। জরুরি হলে নিচের ফর্মে আমাদের দলকে লিখুন।" : "My free AI answers for today are used up; you'll have new ones tomorrow. I can still help with the site, your results and common questions. If it can't wait, write to our team below.",
      handoff: true,
      suggestions: [],
      source: "fallback",
    };
  if (!aboutSite && !viewer)
    return {
      lang,
      text: lang === "bn" ? "এটার উত্তর এখন আমার কাছে তৈরি নেই। একবার লগইন করে নিন, একদম ফ্রি; তখন AI শিক্ষক হিসেবে ধাপে ধাপে বুঝিয়ে দিতে পারব।" : "I don't have an answer ready for this. Log in, it's free, and I can explain it step by step as your AI teacher.",
      login: true,
      suggestions: [],
      source: "fallback",
    };
  if (!aboutSite)
    return {
      lang,
      text:
        lang === "bn"
          ? "এ বিষয়ে এখন নিশ্চিত করে বলতে পারছি না, ভুল কিছু বলতে চাই না। 🙏 প্রশ্নটা একটু অন্যভাবে লিখে দেখবেন? বাংলাদেশ, ইতিহাস, বিজ্ঞান, গণিত, ব্যাকরণ বা পড়ার কৌশল নিয়ে জিজ্ঞেস করতে পারেন।"
          : "I can't say that for sure right now, and I don't want to guess. 🙏 Could you put it another way? You can ask about Bangladesh, history, science, maths, grammar or study skills.",
      suggestions: lang === "bn" ? ["বাংলাদেশ সম্পর্কে বলো", "নিউটনের গতির সূত্র", "মনে রাখার কৌশল"] : ["Tell me about Bangladesh", "Newton's laws", "How to remember what I study"],
      source: "fallback",
    };
  return { lang, text: T.unsure, handoff: true, suggestions: lang === "bn" ? ["নির্দেশনায় কী কী আছে?", "মানুষের সাথে কথা বলতে চাই"] : ["What is on Nirdeshona?", "Talk to a person"], source: "fallback" };
}
