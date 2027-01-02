import "server-only";

import { and, asc, eq, gt, inArray, isNull } from "drizzle-orm";

import { dateText } from "@/lib/i18n/config";
import { AiBudgetError, completeJson, taskReady } from "@/lib/ai";
import type { FreeTurn } from "@/lib/ai/free-use";
import { myCertificates, myCourses, listCourses } from "@/lib/courses";
import { db } from "@/lib/db";
import { exams, helpSearches } from "@/lib/db/schema";
import { listMyAttempts } from "@/lib/exam/view";
import { sayingsAbout } from "@/lib/quotes/ask";
import { quotePath } from "@/lib/quotes/path";
import { activePlan, listPlans, planLimits } from "@/lib/plans";
import { termText } from "@/lib/i18n/shop";
import { onSale, shelf, termOf } from "@/lib/purchases";
import { FEATURES, type Feature } from "@/lib/plans/features";
import { listOpenExams } from "@/lib/content/queries";
import { findByMeaning } from "@/lib/meaning";
import { MEANING_KINDS } from "@/lib/meaning/rules";
import { findContent, indexReady, type Found } from "@/lib/registry/find";
import { findToolHits, search as siteSearch } from "@/lib/search";

import { answerPrompt, chatPrompt, HELP_PROMPT, readAnswer, readChat, type HelpAsk, type HelpReply } from "./ai-prompts";
import { asksIfThere, followUps } from "./ask";
import { fromBanglish } from "./banglish";
import { detectLang, isFollowUp, localiseLinks, meaningfulTerms, taka, type Lang } from "./agent-core";
import { clean, keepTalking } from "./talk";
import { publishedHelp } from "./index";
import { frontReply, liveText, kbDocs, KIND_WORDS, L, relevantCards, topicWords, type AgentCard, type AgentReply, type AgentTurn, type Doc, type LiveAsk } from "./front";
import { countUse, keptFor, pickVersion, rememberAnswer, type May } from "./learned";
import { normalize } from "./search";
import { circularAnswer, factsOf, selfAnswer } from "./self";
import { starters } from "./starters";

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

export type { AgentCard, AgentReply, AgentTurn } from "./front";
/** From the admin or the owner's settings, not from the reader. */
export type AgentTune = { /** lib/help/behaviour-rules mannerNote */ manner?: string; /** Say where AI would answer instead of asking it (a test). */ noAi?: boolean; /** The plan a test reader has. */ plan?: "free" | "pro"; /** Counts a free AI answer (lib/ai/free-use); none in a test. */ free?: FreeTurn };
const WOULD_ASK: AiOut = { versions: ["(AI would write this answer.)"], provider: "none", model: "not asked" };

export const AGENT_NAME = { bn: "দিশা", en: "Disha" } as const;

export type Viewer = { id: string; name: string } | null;
const dateOf = (d: Date, lang: Lang) => dateText(d, lang);

async function docsFor(lang: Lang): Promise<Doc[]> {
  const help = await publishedHelp(lang).catch(() => []);
  return [...kbDocs(lang), ...help.map((h) => ({ id: `help:${h.slug}`, kind: "help" as const, title: h.title, summary: h.summary, body: h.body, keywords: h.keywords, href: `/${lang}/help/${h.slug}` }))];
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

/* -------------------------------------------------------------- live data */

export async function pricesAnswer(lang: Lang): Promise<AgentReply> {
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
export async function compareAnswer(lang: Lang): Promise<AgentReply> {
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

/** Live exams open or to come. */
export const comingExams = () =>
  db
    .select({ slug: exams.slug, title: exams.title, startsAt: exams.startsAt, endsAt: exams.endsAt })
    .from(exams)
    .where(and(eq(exams.mode, "live"), inArray(exams.status, ["scheduled", "open"]), eq(exams.custom, false), isNull(exams.joinCode), gt(exams.endsAt, new Date())))
    .orderBy(asc(exams.startsAt))
    .limit(5);

async function liveAnswer(lang: Lang): Promise<AgentReply> {
  return liveText(lang, await comingExams());
}

/* -------------------------------------------------------------- site content */

/** What the site has on a question, shown beside an offer or a login. */
export const siteCards = async (message: string, lang: Lang, member = false): Promise<AgentCard[]> => (await onSite(message, lang, member)).slice(0, 3);

/** Kinds that answer a question; a quote or the name of a topic near to it doesn't. */
const ANSWERS = MEANING_KINDS.filter((k) => !["quote", "category", "group", "post"].includes(k));

/** What the site has: by the words, and where they find nothing, by what was meant (lib/meaning), so a good text of ours comes before an AI. */
async function onSite(message: string, lang: Lang, member: boolean): Promise<AgentCard[]> {
  const found = relevantCards(message, await siteAnswer(message, lang, member));
  if (found.length || meaningfulTerms(message).length < 2) return found;
  return (await findByMeaning(topicWords(message), { lang, member, kinds: ANSWERS, limit: 3, least: 0.6 }).catch(() => [])).map((f) => cardOf(f, lang));
}

/** A member's post is shown as somebody's words, never as something Nirdeshona says. */
const cardOf = (f: Found, lang: Lang): AgentCard => ({
  title: f.title,
  href: `/${lang}${f.path === "/" ? "" : f.path}`,
  sub: f.byMember ? (lang === "bn" ? "গ্রুপে একজন লিখেছেন" : "Somebody wrote in a group") : (f.sub?.slice(0, 90) ?? null),
});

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
  const near = await findContent(words.join(" "), lang, { member, any: true, limit: 4, kinds: ["course", "exam", "lesson", "article", "chapter", "ict-lab", "rule"] }).catch(() => []);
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

/** What only the database can answer. */
function liveReply(what: LiveAsk, message: string, lang: Lang, viewer: Viewer, path: string | undefined, tune?: AgentTune): Promise<AgentReply> | AgentReply {
  switch (what.kind) {
    case "self":
      return viewer || what.of === "pick_course" || what.of === "pick_exam" ? selfAnswer(what.of, lang, viewer?.id ?? null, path) : accountAnswer("results", lang, null);
    case "account":
      return what.of === "plan" && viewer && tune?.plan === "pro" ? { lang, text: L[lang].plan(lang === "bn" ? "প্রো" : "Pro", null, false), suggestions: [], source: "account" } : accountAnswer(what.of, lang, viewer);
    case "compare":
      return compareAnswer(lang);
    case "circular":
      return circularAnswer(message, lang);
    case "saying":
      return sayingAnswer(what.of, lang);
    case "prices":
      return pricesAnswer(lang);
    case "exams":
      return liveAnswer(lang);
  }
}

/* -------------------------------------------------------------- main */

/**
 * `teach` is Disha's AI teacher (disha.ts), asked for a study question nothing here answers; null
 * from it lets the short study companion try. `inCourse`: the reader is inside a built-in course, where a
 * question is about the lesson unless it plainly names something of the site.
 */
export async function agentReply(input: { message: string; history: AgentTurn[]; uiLocale: Lang; viewer: Viewer; inCourse?: boolean; path?: string; /** The question this one follows, when it can't stand alone. */ before?: string; /** May they read an answer from a paid lesson? */ may?: May; /** A reply instead of any study answer: their own exam is running. */ locked?: () => Promise<AgentReply | null>; teach?: () => Promise<AgentReply | null>; /** False: a temporary chat, nothing is kept. */ keep?: boolean; /** A test from the admin: nothing is counted or kept. */ dry?: boolean; tune?: AgentTune }): Promise<AgentReply> {
  const { history, viewer, inCourse = false, tune } = input;
  // A follow-up keeps the language of the conversation; otherwise the message decides.
  const lastUser = [...history].reverse().find((h) => h.role === "user")?.text ?? "";
  const lang = detectLang(input.message, lastUser ? detectLang(lastUser, input.uiLocale) : input.uiLocale);
  const message = fromBanglish(input.message, lang);
  const T = L[lang];
  const seed = normalize(message);
  const note: typeof log = input.dry ? async () => {} : log;
  const front = await frontReply(
    { message, lang, history, member: !!viewer, inCourse, before: input.before },
    {
      kept: () => keptFor({ message: input.message, lang, before: input.before, may: input.may, dry: input.dry }),
      first: async () => starters(await factsOf(viewer?.id ?? null, lang), input.path ?? "", lang).slice(0, 4),
      docs: () => docsFor(lang),
      live: async (what) => liveReply(what, message, lang, viewer, input.path, tune),
      thing: async (kind) => {
        const found = await findThing(kind, message, lang);
        const reply = found ?? (asksIfThere(message) ? await notHereYet(kind, message, lang, !!viewer) : null);
        // Not found is counted as that: it joins the list of what people look for and we don't have.
        if (reply) await note(lang, message, found ? (found.cards?.length ?? 1) : reply.text === T.site ? 1 : 0);
        return reply;
      },
      locked: async () => (await input.locked?.()) ?? null,
      used: (id) => void (input.dry || countUse(id)),
      note: (n) => note(lang, message, n),
    },
  );
  if ("source" in front) return front;
  const { hits, docs, remark, writing, aboutSite, problem } = front;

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
  const cards = remark ? [] : await onSite(message, lang, !!viewer);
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
