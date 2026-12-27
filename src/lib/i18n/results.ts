/* UI strings of "My results" and the extra parts of a result page: import `resultsText`. */
import type { Locale } from "./config";

const bn = {
  trend: { title: "সময়ের সঙ্গে উন্নতি", up: "শেষ {n}টির গড় {a}, আগের {n}টির চেয়ে {d} বেশি।", down: "শেষ {n}টির গড় {a}, আগের {n}টির চেয়ে {d} কম।", same: "শেষ {n}টির গড় {a}, আগের মতোই।", hint: "বারে চাপলে সেই ফল খুলবে। অসম্পূর্ণ ফল ধরা হয় না।" },
  subjects: { title: "বিষয়ভিত্তিক গড়", exams: "{n}টি পরীক্ষা", hint: "চাপ দিলে শুধু ওই বিষয়ের ফল দেখাবে।", all: "সব বিষয়" },
  kind: { all: "সব ধরন", own: "নিজের অনুশীলন", practice: "প্র্যাকটিস পরীক্ষা", live: "লাইভ পরীক্ষা" },
  days: { 0: "সব সময়ের", 7: "শেষ ৭ দিন", 30: "শেষ ৩০ দিন", 90: "শেষ ৯০ দিন" } as Record<number, string>,
  sort: "সাজানো",
  counts: { right: "ঠিক {n}", wrong: "ভুল {n}", skipped: "বাদ {n}", pending: "অপেক্ষায় {n}" },
  clear: "ফিল্টার তুলে দিন",
  incomplete: "সব উত্তরে নম্বর আসেনি, তাই এটি গড়ে ধরা হয়নি",
  chapters: { title: "কোন অধ্যায়ে নম্বর হারিয়েছে", practise: "অনুশীলন", other: "অন্য" },
  pending: "অপেক্ষায়",
  ask: { button: "দিশাকে জিজ্ঞেস করুন", text: "এই প্রশ্নটা বুঝিয়ে দাও।", options: "অপশন", mine: "আমার উত্তর", none: "উত্তর দিইনি", right: "সঠিক উত্তর", figure: "চিত্র" },
  revise: { button: "রিভিশনে রাখুন", done: "রিভিশনে আছে", failed: "রাখা গেল না। আবার চেষ্টা করুন।" },
  similar: "একই ধরনের প্রশ্ন",
  again: { title: "আগেরবারের সঙ্গে তুলনা", up: "আগেরবার {b}, এবার {a}: {d} বেড়েছে", down: "আগেরবার {b}, এবার {a}: {d} কমেছে", same: "আগেরবারও {a} ছিল", score: "নম্বর", time: "সময়", right: "ঠিক উত্তর", before: "আগেরবার", now: "এবার", open: "আগের ফল দেখুন" },
};

const en: typeof bn = {
  trend: { title: "Progress over time", up: "Your last {n} average {a}, {d} more than the {n} before.", down: "Your last {n} average {a}, {d} less than the {n} before.", same: "Your last {n} average {a}, about the same as before.", hint: "Tap a bar to open that result. Incomplete results aren't counted." },
  subjects: { title: "Average by subject", exams: "{n} exams", hint: "Tap one to see only that subject's results.", all: "All subjects" },
  kind: { all: "All kinds", own: "My own practice", practice: "Practice exams", live: "Live exams" },
  days: { 0: "All time", 7: "Last 7 days", 30: "Last 30 days", 90: "Last 90 days" },
  sort: "Sort",
  counts: { right: "{n} right", wrong: "{n} wrong", skipped: "{n} left out", pending: "{n} waiting" },
  clear: "Clear filters",
  incomplete: "Some answers have no mark yet, so it isn't in your averages",
  chapters: { title: "Where you lost marks", practise: "Practise", other: "Other" },
  pending: "Waiting",
  ask: { button: "Ask Disha", text: "Please explain this question.", options: "Options", mine: "My answer", none: "I left it out", right: "Right answer", figure: "figure" },
  revise: { button: "Add to revision", done: "In revision", failed: "Couldn't add it. Try again." },
  similar: "More like this",
  again: { title: "Compared with last time", up: "{b} last time, {a} now: up {d}", down: "{b} last time, {a} now: down {d}", same: "{a}, the same as last time", score: "Score", time: "Time", right: "Right answers", before: "Last time", now: "Now", open: "See the earlier result" },
};

export type ResultsText = typeof bn;
export const resultsText = (lang: Locale): ResultsText => (lang === "bn" ? bn : en);
