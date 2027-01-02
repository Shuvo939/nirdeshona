import { clean } from "./talk";
import type { Lang } from "./agent-core";

/*
 * What a message is really after, before any searching (pure, tested in ask.test.ts): something about
 * the reader's own study ("কোথায় ভুল করলাম?"), a piece of writing, a date Nirdeshona doesn't set. Also
 * picks the questions that follow on from an answer.
 */

/* ------------------------------------------------------------------ the reader's own study */

export type SelfKind = "mistakes" | "weak" | "today" | "next_lesson" | "due" | "pick_course" | "pick_exam";

const SELF: [SelfKind, RegExp][] = [
  ["mistakes", /(কোথায়|কোথাই|কোন কোন|কোনটা|কী কী|কয়টা|কতগুলো).{0,24}ভুল|ভুল,? একসাথে দেখি|mistakes?.{0,60}go over (it|them)|(শেষ|আগের|এই) পরীক্ষা(য়|টায়|র)? .{0,20}(ভুল|কেমন)|ভুলগুলো (দেখ|কোথায়)|my mistakes|what did i get wrong|where did i go wrong|how did i do in (my|the) last/],
  ["weak", /(কোন|কী|কোথায়).{0,24}দুর্বল|আমার দুর্বল|দুর্বল (বিষয়|অধ্যায়|জায়গা|দিক)|my weak|where am i weak|what am i weak/],
  ["today", /(আজ|কাল)(কে)? (আমি )?(কী|কি) (কী |কি )?(পড়|কর)|এখন (কী|কি) পড়ব|(কী|কি) দিয়ে (পড়া )?শুরু করব|what should i (study|do) (today|now|next|tomorrow)/],
  ["next_lesson", /(এখন|এরপর|পরের|পরে) (কোন )?(পাঠ|লেসন)|কোর্সে.{0,16}(কোথায় আছি|এখন কোন|কতদূর|কতটুকু)|(পড়া )?যেখানে থেমেছি|(my|the) next lesson|where am i in (the|my) course|continue my course/],
  ["due", /রিভিশন.{0,20}(বাকি|কয়টা|কতগুলো|কতটি|শুরু)|(বাকি|কয়টা) .{0,10}রিভিশন|revision.{0,16}(due|left|waiting)|how many.{0,16}revis/],
  ["pick_course", /(আমার জন্য|আমি|আমার শ্রেণির).{0,24}কোন কোর্স|কোন কোর্স(টা|টি)? (ভালো|করব|নেব|দিয়ে|করা উচিত)|(আমার জন্য|আমার শ্রেণির) (একটা |একটি )?(ভালো )?কোর্স|which course (should|is)|course for me/],
  ["pick_exam", /(আমার জন্য|আমার শ্রেণির|আমার ক্লাসের).{0,16}(পরীক্ষা|কুইজ|টেস্ট)|কোন (পরীক্ষা|টেস্ট)(টা|টি)? (দেব|দিব|ভালো)|(একটা|একটি) (পরীক্ষা|মডেল টেস্ট) (বেছে|সাজেস্ট)|which exam should|exams? for (me|my class)/],
];

export function selfKind(message: string): SelfKind | null {
  const c = clean(message);
  if (c.split(" ").length > 14) return null;
  return SELF.find(([, re]) => re.test(c))?.[0] ?? null;
}

/* ------------------------------------------------------------------ other plain intents */

/** "Write me an essay / application": a piece of writing, never answered with a one-line fact about its topic. */
export const wantsWriting = (message: string) =>
  /(আমার|my) (রচনা|অনুচ্ছেদ|লেখাটা|essay|paragraph|writing|letter)/.test(clean(message)) ||
  /(রচনা|অনুচ্ছেদ|প্যারাগ্রাফ|ভাবসম্প্রসারণ|সারাংশ|সারমর্ম|চিঠি|দরখাস্ত|আবেদনপত্র|প্রতিবেদন|গল্প|কবিতা).{0,30}(লিখে|লেখো|লিখো|লেখ|বানিয়ে)|(লিখে|লেখো|লিখো).{0,20}(রচনা|অনুচ্ছেদ|প্যারাগ্রাফ|চিঠি|দরখাস্ত|প্রতিবেদন)|\b(write|compose)\b.{0,20}\b(essay|paragraph|letter|application|story|poem|report)\b/i.test(clean(message));

/** Job and admission notices, and dates only an outside body sets. */
export function wantsCircular(message: string): boolean {
  const c = clean(message);
  return /(সার্কুলার|নিয়োগ বিজ্ঞপ্তি|চাকরির (বিজ্ঞপ্তি|খবর)|ভর্তি বিজ্ঞপ্তি|circular|job notice)/.test(c)
    ? !/(কীভাবে|কিভাবে|how)/.test(c)
    : /(ভর্তি|বিসিএস|নিয়োগ|প্রিলি|admission|bcs)/.test(c) && /(কবে|তারিখ|শেষ সময়|আবেদন শুরু|when|deadline)/.test(c) && !/(আমার|নির্দেশনা)/.test(c);
}

/** "এইচএসসি আইসিটি পরীক্ষা আছে?", "গণিতের কোর্স কোথায়?": something on the site by name, to be found and shown. */
export function wantsThing(message: string): "exam" | "course" | null {
  const c = clean(message);
  if (c.split(" ").length > 10 || !/(আছে|কোথায়|দেখাও|দেখান|খুঁজ|চাই|লাগবে|দাও|is there|are there|any|where|find|show|looking for)/.test(c) || /(কীভাবে|কিভাবে|আমার|how|my )/.test(c)) return null;
  return /(কোর্স|course)/.test(c) ? "course" : /(পরীক্ষা|মডেল টেস্ট|টেস্ট|exam|model test)/.test(c) ? "exam" : null;
}

/** A plain "is there a … course?", not "I have an exam tomorrow" or "I am afraid of exams". */
export const asksIfThere = (message: string): boolean => {
  const c = clean(message);
  return (
    !/(আজ|কাল|পরশু|সামনে|ভয়|চিন্তা|প্রস্তুতি|আমাদের|today|tomorrow|next week|afraid|nervous|prepar)/.test(c) &&
    /((কোর্স|মডেল টেস্ট|পরীক্ষা)(টা|টি|গুলো)?( কি| কী)? (আছে|কোথায়|দেখাও|দেখান|চাই|লাগবে)|আছে (কি |কোনো )?.{0,30}(কোর্স|মডেল টেস্ট)|(is|are) there (a|an|any)\b.{0,40}(course|exam|test)|(do you have|looking for|where is).{0,40}(course|exam|test))/.test(c)
  );
};

/* ------------------------------------------------------------------ what to ask next */

const F: Record<Lang, Record<"simple" | "example" | "quiz" | "steps" | "similar" | "code" | "output" | "points" | "rule" | "diff" | "why" | "hint" | "answer" | "another", string>> = {
  bn: { simple: "আরও সহজ করে বলো", example: "একটা উদাহরণ দাও", quiz: "এটা থেকে আমাকে প্রশ্ন করো", steps: "ধাপে ধাপে দেখাও", similar: "একই রকম আরেকটা অঙ্ক দাও", code: "কোডটা লাইন ধরে বোঝাও", output: "এর আউটপুট কী হবে?", points: "৫টি পয়েন্টে লিখে দাও", rule: "নিয়মটা এক লাইনে বলো", diff: "একটা তুলনার ছক দাও", why: "এমন কেন হয়?", hint: "একটা ইঙ্গিত দাও", answer: "সঠিক উত্তরগুলো দেখাও", another: "আরও কয়েকটা প্রশ্ন করো" },
  en: { simple: "Explain it more simply", example: "Give an example", quiz: "Quiz me on this", steps: "Show it step by step", similar: "Give me a similar problem", code: "Explain the code line by line", output: "What will it print?", points: "Put it in 5 points", rule: "Give the rule in one line", diff: "Compare them in a table", why: "Why does it happen?", hint: "Give me a hint", answer: "Show the right answers", another: "Ask me a few more" },
};

/** Three things worth asking after the teacher's answer, by what the question and the answer are about. */
export function followUps(question: string, answer: string, lang: Lang, mode?: string): string[] {
  const t = F[lang];
  const q = clean(question);
  if (mode === "test" || /প্রশ্ন করো|যাচাই করো|quiz me|ask me/.test(q)) return [t.hint, t.answer, t.another];
  if (/```/.test(answer)) return [t.code, t.output, t.quiz];
  if (/(পার্থক্য|তফাত|তুলনা|difference|compare)/.test(q)) return [t.diff, t.example, t.quiz];
  if (/(voice|narration|tense|translate|translation|grammar|সন্ধি|সমাস|কারক|বিভক্তি|বাক্য|প্রকৃতি|প্রত্যয়|অনুবাদ|ব্যাকরণ)/.test(q)) return [t.rule, t.example, t.quiz];
  if (/[=+^]|\d\s*[*/×÷-]\s*\d/.test(question) || /(সমাধান|মান নির্ণয়|দশমিকে|বাইনারি|অঙ্ক|solve|calculate|convert)/.test(q)) return [t.steps, t.similar, t.quiz];
  if (/(কেন|কারণ|why)/.test(q)) return [t.simple, t.example, t.points];
  if (answer.length > 900) return [t.simple, t.points, t.quiz];
  return [t.simple, t.example, t.quiz];
}

const key = (s: string) => clean(s).replace(/\s/g, "");

/** At most `max` suggestions: none twice, none just asked. */
export function freshOnly(list: string[], asked: string[], max = 4): string[] {
  const seen = new Set(asked.map(key));
  const out: string[] = [];
  for (const s of list) {
    const k = key(s);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out.slice(0, max);
}
