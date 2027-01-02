/* UI strings of the skills that work inside the talk with Disha (client components). */
import type { Locale } from "./config";

const bn = {
  failed: "আনা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করুন।",
  retry: "আবার চেষ্টা করুন",
  login: "আবার লগইন করুন।",
  slow: "একটু ধীরে। কয়েক সেকেন্ড পর আবার চাপুন।",
  quiz: {
    start: "কুইজ শুরু করুন", loading: "প্রশ্ন আনছি…", at: "প্রশ্ন {i}/{n}", none: "এই অধ্যায়ে এখন যথেষ্ট প্রশ্ন নেই।",
    multi: "একের বেশি সঠিক উত্তর হতে পারে", check: "মিলিয়ে দেখুন", next: "পরের প্রশ্ন", finish: "ফল দেখুন", skip: "পারছি না",
    right: "ঠিক হয়েছে", wrong: "ঠিক হয়নি", answer: "সঠিক উত্তর: {a}", type: "উত্তর লিখুন",
    done: "{n}টির মধ্যে {c}টি ঠিক", all: "সব ঠিক! দারুণ।", some: "ভুলগুলো আরেকবার দেখে নিন।",
    revise: "ভুল {n}টি রিভিশন কার্ডে রাখুন", kept: "রিভিশন কার্ডে রাখা হয়েছে", cards: "কার্ডগুলো দেখুন",
    more: "আরও {n}টি প্রশ্ন", again: "একই অধ্যায়ে আবার", before: "গতবার: {n}টির মধ্যে {c}টি ঠিক",
  },
  routine: {
    title: "আপনার রুটিন", subjects: "কোন কোন বিষয়", add: "আরও বিষয়", addPh: "বিষয়ের নাম লিখুন", put: "যোগ",
    time: "দিনে কতক্ষণ", from: "কখন শুরু", exam: "পরীক্ষার তারিখ", make: "রুটিন দেখান", making: "সাজাচ্ছি…",
    sum: "সপ্তাহে {n}টি কাজ, মোট {h}", off: "শুক্রবার ছুটি। রুটিন চালুর পর দিন ও সময় বদলানো যাবে।",
    yes: "এই রুটিন চালু করুন", change: "বদলান", nothing: "চালু না করা পর্যন্ত কিছুই সেভ হয়নি। আগের রুটিন থাকলে তা পুরোনো রুটিনে থাকবে।",
    on: "রুটিন চালু হয়েছে।", open: "রুটিন খুলুন", whole: "সব অপশনসহ খুলুন", empty: "অন্তত একটি বিষয় দিন।", start: "রুটিন সাজান",
  },
  coach: {
    see: "আমার প্রস্তুতি দেখুন", loading: "আপনার ফলাফল দেখছি…", none: "এখনো দেখানোর মতো ফলাফল নেই। একটা ছোট কুইজ দিলেই শুরু হবে।",
    sum: "গত ৯০ দিনে {n}টি উত্তর", up: "আগের দুই সপ্তাহের চেয়ে {n}% ভালো", down: "আগের দুই সপ্তাহের চেয়ে {n}% কম",
    weak: "আগে এগুলো ধরুন", fine: "দুর্বল কোনো অধ্যায় চোখে পড়েনি।", strong: "সবচেয়ে ভালো: {t}",
    ask: "প্রশ্ন করো", askChapter: "“{c}” অধ্যায় থেকে আমাকে ৫টি প্রশ্ন করো", askSubject: "{s} থেকে ৫টা প্রশ্ন করো", askAny: "আমাকে কুইজ দাও",
    due: "আজ {n}টি রিভিশন কার্ড বাকি", whole: "পুরো বিশ্লেষণ দেখুন",
  },
};
const en: typeof bn = {
  failed: "Couldn't get it. Check the internet and try again.",
  retry: "Try again",
  login: "Log in again.",
  slow: "A little slower, please. Try again in a few seconds.",
  quiz: {
    start: "Start the quiz", loading: "Getting the questions…", at: "Question {i} of {n}", none: "There aren't enough questions on this right now.",
    multi: "More than one answer may be right", check: "Check", next: "Next question", finish: "See the result", skip: "I don't know",
    right: "Right", wrong: "Not right", answer: "Right answer: {a}", type: "Write your answer",
    done: "{c} of {n} right", all: "All right! Well done.", some: "Look at the wrong ones once more.",
    revise: "Put the {n} wrong in revision cards", kept: "Put in your revision cards", cards: "See the cards",
    more: "{n} more questions", again: "Again from the same topic", before: "Last time: {c} of {n} right",
  },
  routine: {
    title: "Your routine", subjects: "Which subjects", add: "Another subject", addPh: "Name of the subject", put: "Add",
    time: "How long a day", from: "Starting at", exam: "Exam date", make: "Show the routine", making: "Arranging…",
    sum: "{n} tasks a week, {h} in all", off: "Friday is off. You can change days and times once the routine is on.",
    yes: "Use this routine", change: "Change", nothing: "Nothing is saved until you use it. An earlier routine stays under old routines.",
    on: "The routine is on.", open: "Open the routine", whole: "Open with every choice", empty: "Give at least one subject.", start: "Arrange a routine",
  },
  coach: {
    see: "See how ready I am", loading: "Looking at your results…", none: "No results to show yet. One short quiz is a start.",
    sum: "{n} answers in the last 90 days", up: "{n}% better than the two weeks before", down: "{n}% lower than the two weeks before",
    weak: "Take these first", fine: "No weak chapter stands out.", strong: "Your best: {t}",
    ask: "Quiz me", askChapter: "Ask me 5 questions from the chapter “{c}”", askSubject: "Quiz me on {s}", askAny: "Give me a quiz",
    due: "{n} revision cards due today", whole: "See the whole analysis",
  },
};
export const dishaSkillText = (locale: Locale) => (locale === "bn" ? bn : en);
