import { KIT_LIST, KIT_ROOTS } from "@/lib/course-kit/kit";

import type { Lang } from "./agent-core";

/*
 * The questions Disha offers before anything is asked: first what the page is about, then what is true
 * of this reader right now (a recent result, cards due, a course half done, a trial ending), then one
 * study question for their class and one light one that change with the day. Pure, tested in
 * starters.test.ts: every fixed question here must have a ready answer, without AI.
 */

export type Facts = {
  signedIn: boolean;
  /** A live exam within a week. */
  live?: boolean;
  result?: { at: number; /** Wrong answers in it, and of which subject. */ wrong?: number; subject?: string | null } | null;
  /** A course in progress. */
  course?: boolean;
  due?: number;
  /** The weakest chapter or subject. */
  weak?: string | null;
  /** The weakest chapters, for "quiz me on …". */
  weakest?: string[];
  /** A chapter they are stuck in that our question bank can ask about: "আইসিটি অধ্যায় ৩". */
  quiz?: string | null;
  /** Days to the exam they set, while they have no routine yet. */
  examDays?: number | null;
  planEnds?: { trial: boolean; days: number } | null;
  /** profiles.levelSlug: "class-9", "hsc", "admission", "job"… */
  level?: string | null;
  teacher?: boolean;
};

export type PageKind = "lesson" | "course" | "read" | "result" | "exams" | "courses" | "pricing" | "tools" | "community" | "circulars" | "login" | "dashboard" | "other";

/** What kind of page an address is (the locale first, as the browser has it). */
export function pageKind(path: string): PageKind {
  const [, a = "", b = "", c = "", d = ""] = path.split(/[?#]/)[0].split("/").filter(Boolean);
  if (KIT_LIST.some((k) => k.path === `/${a}`)) return b && c && !KIT_ROOTS.includes(b) ? "lesson" : "course";
  if (a === "courses") return c === "learn" && d ? "lesson" : "courses";
  if (a === "exams") return b === "attempt" ? "result" : "exams";
  if (a === "pricing") return "pricing";
  if (a === "tools") return "tools";
  if (a === "circulars") return "circulars";
  if (["login", "signup", "forgot-password", "reset-password", "verify-login"].includes(a)) return "login";
  if (a === "community") return "community";
  if (a === "blog") return b && c ? "read" : "community";
  if (a === "dashboard" || a === "account") return "dashboard";
  if (a && b && c && !["study", "help", "docs", "admin", "messages"].includes(a)) return "read";
  return "other";
}

type T = [bn: string, en: string];

const PAGE: Partial<Record<PageKind, T[]>> = {
  lesson: [["এই পাঠটা সহজ করে বোঝাও", "Explain this lesson simply"], ["এই পাঠ থেকে আমাকে ৩টি প্রশ্ন করো", "Ask me 3 questions from this lesson"], ["এই পাঠের মূল কথা ৫টি পয়েন্টে দাও", "Give this lesson in 5 points"]],
  course: [["আমার কোর্স কতটুকু শেষ হয়েছে?", "How far am I in my courses?"], ["কোর্সের সার্টিফিকেট পাব কীভাবে?", "How do I get a course certificate?"]],
  read: [["এই লেখার মূল কথা কী?", "Summarise this article"], ["এই লেখা থেকে আমাকে প্রশ্ন করো", "Quiz me on this article"]],
  result: [["এই পরীক্ষায় কোথায় ভুল করলাম?", "Where did I go wrong in my last exam?"], ["আমি কোন অধ্যায়ে দুর্বল?", "Where am I weak?"]],
  exams: [["আমার জন্য একটা পরীক্ষা বেছে দাও", "Which exam should I take?"], ["নিজের কুইজ বানাব কীভাবে?", "How do I make my own quiz?"], ["নেগেটিভ মার্কিং আছে?", "Is there negative marking?"]],
  courses: [["আমার জন্য কোন কোর্স ভালো?", "Which course is right for me?"], ["কোর্সের সার্টিফিকেট পাব কীভাবে?", "How do I get a course certificate?"]],
  pricing: [["ফ্রি আর প্রোর পার্থক্য কী?", "What's the difference between Free and Pro?"], ["ফ্রি ট্রায়াল কীভাবে কাজ করে?", "How does the free trial work?"], ["প্রো কিনব কীভাবে?", "How do I buy Pro?"]],
  tools: [["কী কী ফ্রি টুল আছে?", "What free tools are there?"], ["জিপিএ হিসাব করব কীভাবে?", "How do I work out my GPA?"], ["সিভি বানাব কীভাবে?", "How do I make a CV?"]],
  community: [["গ্রুপে যোগ দেব কীভাবে?", "How do I join a group?"], ["ব্লগে লেখা পাঠাব কীভাবে?", "How do I write for the blog?"], ["পয়েন্ট কীভাবে পাব?", "How do I earn points?"]],
  circulars: [["এখন কোন চাকরির সার্কুলার আছে?", "Which job circulars are open?"], ["সিভি বানাব কীভাবে?", "How do I make a CV?"]],
  login: [["পাসওয়ার্ড ভুলে গেছি", "I forgot my password"], ["ইমেইলে লিংক আসছে না", "The email link isn't arriving"], ["লগইন ছাড়া পরীক্ষা দেওয়া যায়?", "Can I take an exam without logging in?"]],
};

/** Study questions by stage; each has a ready answer in knowledge-data.ts. */
export const STUDY: Record<"school" | "hsc" | "job" | "any", T[]> = {
  school: [["সালোকসংশ্লেষণ কী?", "What is photosynthesis?"], ["পিথাগোরাসের উপপাদ্য কী?", "What is the Pythagorean theorem?"], ["শতকরা হিসাব কীভাবে করে?", "How do percentages work?"], ["সন্ধি কী?", "What are the parts of speech?"], ["পানিচক্র কী?", "What is the water cycle?"], ["Tense কত প্রকার?", "What are the tenses?"]],
  hsc: [["নিউটনের দ্বিতীয় সূত্র কী?", "What is Newton's second law?"], ["বাইনারি সংখ্যা কী?", "What is binary?"], ["ওহমের সূত্র কী?", "What is Ohm's law?"], ["ডিএনএ কী?", "What is DNA?"], ["দ্বিঘাত সমীকরণের সূত্র কী?", "What is the quadratic formula?"], ["পর্যায় সারণি কী?", "What is the periodic table?"]],
  job: [["ছয় দফা কী?", "What were the Six Points?"], ["সংবিধান কবে কার্যকর হয়?", "When did Bangladesh's constitution take effect?"], ["জাতিসংঘ কবে গঠিত হয়?", "When was the UN founded?"], ["পলাশীর যুদ্ধ কবে হয়?", "When was the Battle of Plassey?"], ["লসাগু গসাগু কী?", "What are LCM and HCF?"]],
  any: [["মুক্তিযুদ্ধ সম্পর্কে বলো", "Tell me about the Liberation War"], ["সুন্দরবন সম্পর্কে বলো", "Tell me about the Sundarbans"], ["পড়া মনে রাখার উপায় কী?", "How to remember what I study?"], ["সৌরজগৎ সম্পর্কে বলো", "Tell me about the solar system"]],
};
const FUN: T[] = [["একটা ধাঁধা দাও", "Give me a riddle"], ["একটা মজার তথ্য বলো", "Tell me a fun fact"], ["একটা জোকস বলো", "Tell me a joke"]];
const stage = (level?: string | null): keyof typeof STUDY => (!level ? "any" : /^(hsc|admission|class-1[12])/.test(level) ? "hsc" : /(job|bcs|bank|primary-teacher)/.test(level) ? "job" : /^(ssc|class|jsc|psc)/.test(level) ? "school" : "any");

export function starters(f: Facts, path: string, lang: Lang, now = Date.now()): string[] {
  const at = lang === "bn" ? 0 : 1;
  const page = pageKind(path);
  const day = Math.floor((now + 6 * 3600_000) / 86_400_000);
  const hour = new Date(now + 6 * 3600_000).getUTCHours();
  const about = (PAGE[page] ?? []).filter(([bn]) => f.signedIn || !/আমি কোন|এই পরীক্ষায়|আমার কোর্স/.test(bn));

  const mine: T[] = [];
  if (f.signedIn) {
    if (f.planEnds && f.planEnds.days <= 7) mine.push(f.planEnds.trial ? ["আমার ট্রায়াল কবে শেষ?", "When does my trial end?"] : ["আমার প্ল্যানের মেয়াদ কবে শেষ?", "When does my plan end?"]);
    if (f.result && now - f.result.at < 3 * 86_400_000) {
      const { wrong, subject } = f.result;
      const ago = day - Math.floor((f.result.at + 6 * 3600_000) / 86_400_000);
      const [when, whenEn] = ago <= 0 ? ["আজকের", "today's"] : ago === 1 ? ["গতকালের", "yesterday's"] : ["শেষ", "my last"];
      mine.push(wrong === undefined ? ["শেষ পরীক্ষায় কোথায় ভুল করলাম?", "Where did I go wrong in my last exam?"] : wrong > 0 ? [`${when} ${subject ? `${subject} ` : ""}পরীক্ষায় ${wrong.toLocaleString("bn-BD")}টা ভুল, একসাথে দেখি?`, `${wrong} ${wrong === 1 ? "mistake" : "mistakes"} in ${whenEn} ${subject ? `${subject} ` : ""}exam, shall we go over ${wrong === 1 ? "it" : "them"}?`] : ["শেষ পরীক্ষায় কেমন করলাম?", "How did I do in my last exam?"]);
    }
    if (f.quiz) mine.push([`${f.quiz} থেকে ৫টা প্রশ্ন করো`, `Ask me 5 questions from ${f.quiz}`]);
    if (f.examDays && f.examDays >= 3 && f.examDays <= 120) mine.push([`পরীক্ষার আর ${f.examDays.toLocaleString("bn-BD")} দিন, পড়ার রুটিন বানিয়ে দাও`, `My exam is in ${f.examDays} days, make me a study routine`]);
    if ((f.due ?? 0) > 0) mine.push([`রিভিশনে ${f.due!.toLocaleString("bn-BD")}টা বাকি, শুরু করি?`, `${f.due} revision cards due, shall we start?`]);
    if (f.course) mine.push(["এখন কোন পাঠ পড়ব?", "What's my next lesson?"]);
    if (f.weak) mine.push(["আমি কোন অধ্যায়ে দুর্বল?", "Where am I weak?"]);
    if (f.live) mine.push(["সামনের লাইভ পরীক্ষা কবে?", "When is the next live exam?"]);
    mine.push(hour >= 21 || hour < 4 ? ["কাল কী পড়ব, ঠিক করে দাও", "What should I study next?"] : ["আজ কী পড়ব?", "What should I study today?"]);
    if (f.teacher) mine.push(["নিজের পরীক্ষা বা কোর্স বানাব কীভাবে?", "How do I make my own exam or course?"]);
    if (!f.course) mine.push(["আমার জন্য কোন কোর্স ভালো?", "Which course is right for me?"]);
    if (!f.result) mine.push(["আমার জন্য একটা পরীক্ষা বেছে দাও", "Which exam should I take?"]);
  } else {
    mine.push(["নির্দেশনায় কী কী আছে?", "What is on Nirdeshona?"], ["লগইন ছাড়া পরীক্ষা দেওয়া যায়?", "Can I take an exam without logging in?"]);
    if (f.live) mine.push(["সামনের লাইভ পরীক্ষা কবে?", "When is the next live exam?"]);
  }

  const pool = STUDY[stage(f.level)];
  // In a lesson everything is about the lesson; elsewhere: page, reader, one to learn, one for fun.
  const rows: T[] = page === "lesson" ? [...about, ...(f.signedIn ? mine.slice(0, 1) : [])] : [...about.slice(0, 2), ...mine.slice(0, 2), pool[day % pool.length], ...(page === "other" || page === "dashboard" ? [FUN[day % FUN.length]] : [])];
  return [...new Set(rows.map((r) => r[at]))].slice(0, 4);
}
