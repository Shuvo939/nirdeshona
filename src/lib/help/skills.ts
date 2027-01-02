import { studioText } from "@/lib/i18n/studios";
import { findTools, wordsOf } from "@/lib/tools/find";
import { TASKS, taskPath } from "@/lib/tools/studios";

import type { Lang } from "./agent-core";
import { chatIntent } from "./chat";
import type { AgentReply } from "./front";
import { understand, type Job } from "./intent";
import { routineOf } from "./skill-parts";
import { clean } from "./talk";
import { convertIn } from "./units";

/*
 * What a study skill or a tool of the site does is offered at once, free (pure, no AI): one line and a button that
 * opens it beside the chat. Units and ages are worked out here too.
 */
type Skill = Extract<Job, "check_writing" | "pdf" | "make_quiz" | "routine" | "coach">;
const SKILL: Record<Skill, { path: string; bn: [string, string]; en: [string, string] }> = {
  check_writing: { path: "/study/writing", bn: ["দেখে দিচ্ছি। নিচের বোতামে চাপ দিয়ে উত্তরটা লিখুন বা খাতার ছবি দিন। নম্বর, ভুল আর ভালো করার উপায় জানাব।", "লিখিত উত্তর যাচাই"], en: ["I can check it. Press the button below and type the answer or add a photo of it: you get marks, the mistakes and how to do better.", "Written-answer check"] },
  pdf: { path: "/study/pdf", bn: ["PDF-টা খুলুন। পড়ে সারাংশ করব, প্রশ্নের উত্তর দেব, চাইলে কুইজও বানাব।", "PDF সহকারী"], en: ["Open the PDF: I'll read it, sum it up, answer your questions and make a quiz if you like.", "PDF assistant"] },
  make_quiz: { path: "/study/quiz-maker", bn: ["নোট, বইয়ের লেখা বা PDF দিন, সেখান থেকে কুইজ বানিয়ে দেব।", "নোট থেকে কুইজ"], en: ["Give me the notes, a text or a PDF and I'll make a quiz from it.", "Quiz from notes"] },
  routine: { path: "/study/planner", bn: ["পরীক্ষার তারিখ, বিষয় আর দিনে কত সময় পাবেন জানান, রুটিন সাজিয়ে দেব।", "পড়ার রুটিন"], en: ["Tell me your exam date, subjects and hours a day, and I'll lay out the routine.", "Study routine"] },
  coach: { path: "/study/coach", bn: ["আপনার দেওয়া পরীক্ষাগুলো থেকে দেখাই কোথায় ভালো, কোথায় আরও পড়া দরকার।", "পারফরম্যান্স কোচ"], en: ["From the exams you have taken I can show where you are strong and what needs more work.", "My preparation"] },
};
const TALK = { bn: ["এটা এখানেই করা যায়, ফ্রি। ফাইল আপনার ডিভাইসেই থাকে।", "এটা এখানেই করা যায়, ফ্রি।"], en: ["You can do this right here, free. Your files stay on your device.", "You can do this right here, free."] };
const RATE = {
  bn: "বিদেশি মুদ্রার দর প্রতিদিন বদলায়, তাই মুখস্থ কোনো দর বলছি না। আজকের দর [বাংলাদেশ ব্যাংকের সাইটে](https://www.bb.org.bd) পাবেন। দরটা জানালে হিসাব করে দেব।",
  en: "Exchange rates change every day, so I won't tell you one from memory. Today's is on [Bangladesh Bank's site](https://www.bb.org.bd). Tell me the rate and I'll do the sum.",
};
const MONEY = /\b(?:usd|dollars?|euros?|pounds?|riyals?|ringgit)\b|(?<![\u0980-\u09FF])(?:ডলার|ইউরো|রিয়াল|রিঙ্গিত)/iu;

type Item = { id: (typeof TASKS)[number]["id"]; name: string; text: string; words: string };
const items: Partial<Record<Lang, Item[]>> = {};
/** The site's tools that do what a sentence asks for: words no tool knows are left out of the search. */
export function toolsFor(message: string, lang: Lang, max = 3) {
  const T = studioText(lang);
  const all = (items[lang] ??= TASKS.map((t) => ({ id: t.id, name: T.tasks[t.id].title, text: T.tasks[t.id].text, words: t.words })));
  const known = wordsOf(message).filter((w) => w.length > 1 && findTools(w, all, 1).length && findTools(w, all, 40).length < all.length);
  if (!known.length) return [];
  let found = findTools(known.join(" "), all, max);
  // Still nothing: the words that say most (known to the fewest tools) decide.
  if (!found.length) found = findTools(known.map((w) => ({ w, n: findTools(w, all, 40).length })).sort((a, b) => a.n - b.n).slice(0, 2).map((x) => x.w).join(" "), all, max);
  return found.map((f) => ({ title: f.name, href: `/${lang}${taskPath(f.id)}`, sub: f.text }));
}

/** Today in Bangladesh (YYYY-MM-DD). */
const dhakaDay = (now: Date) => new Date(now.getTime() + 6 * 3_600_000).toISOString().slice(0, 10);

/** The reply for a skill, a tool, a unit or an age; null when it is none of these. */
export function skillReply(message: string, lang: Lang, now = new Date()): AgentReply | null {
  const sum = convertIn(message, lang, now);
  if (sum) return { lang, text: sum, suggestions: [], source: "chat", why: "Worked out by rule (units.ts)" };
  if (chatIntent(message) === "math") return null;
  const { job } = understand({ message, lang });
  if (job in SKILL) {
    const s = SKILL[job as Skill];
    return { lang, text: s[lang][0], cards: [{ title: s[lang][1], href: `/${lang}${s.path}` }], suggestions: [], source: "kb", sourceId: `skill:${job}`, why: "Asks for a study skill", ...(job === "routine" && { skill: routineOf(message, dhakaDay(now)) }), ...(job === "coach" && { skill: { kind: "coach" as const } }) };
  }
  if (job !== "tool" && job !== "calc") return null;
  if (job === "calc" && MONEY.test(message.normalize("NFC"))) return { lang, text: RATE[lang], suggestions: [], source: "kb", sourceId: "skill:rate", why: "A rate of today: not from memory" };
  const cards = toolsFor(message, lang);
  return cards.length ? { lang, text: TALK[lang][/\/(?:photo|pdf|cv)\//.test(cards[0].href) ? 0 : 1], cards, suggestions: [], source: "kb", sourceId: "skill:tool", why: "Asks for something a tool of the site makes" } : null;
}

const EMPTY = /^(?:(?:এটা|এটি|এইটা|ওটা|সেটা|এগুলো|একটু|আমাকে|আমার|প্লিজ|দয়া করে|করে|কর|করো|করুন|দাও|দিন|দেন|দেবে|দেবেন|বলো|বলুন|সাহায্য|হেল্প|লাগবে|চাই|প্রশ্ন|আছে|একটা|জিনিস|this|that|it|please|plz|pls|help|me|do|can|you|i|need|a|an|question|have|something|eta|koro|kore|dao|den|bolo|lagbe|ektu|amake)(?:\s|$))+$/u;
/** Nothing in it says what about ("এটা করে দাও", "help me"). */
export const vague = (message: string) => EMPTY.test(clean(message).normalize("NFC").replace(/য়/g, "য়"));
