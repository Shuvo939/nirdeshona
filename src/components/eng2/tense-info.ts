import type { Tense } from "@/lib/eng2/verbs";

import type { LineMark } from "./figures";

/** Each tense: its name, a time phrase that asks for it, what it says and its place on the line. Used by the verb and the tense lab. */
export const TENSE_INFO: Record<Tense, { name: string; signal: string; say: string; marks: LineMark[] }> = {
  present: { name: "Simple present", signal: "every day", say: "অভ্যাস বা সাধারণ সত্য", marks: [{ at: 10, to: 95, kind: "repeat", label: "বারবার" }] },
  "present-cont": { name: "Present continuous", signal: "now", say: "এখন চলছে", marks: [{ at: 50, to: 70, kind: "bar", label: "চলছে" }] },
  "present-perf": { name: "Present perfect", signal: "already", say: "শেষ হয়েছে, ফল এখন আছে", marks: [{ at: 38, label: "শেষ" }, { at: 60, label: "ফল", tone: "soft" }] },
  "present-perf-cont": { name: "Present perfect continuous", signal: "for two hours", say: "আগে শুরু, এখনো চলছে", marks: [{ at: 25, to: 62, kind: "bar", label: "তখন থেকে এখনো" }] },
  past: { name: "Simple past", signal: "yesterday", say: "অতীতের নির্দিষ্ট সময়ে শেষ", marks: [{ at: 28, label: "হয়ে গেছে" }] },
  "past-cont": { name: "Past continuous", signal: "at that time", say: "অতীতের এক মুহূর্তে চলছিল", marks: [{ at: 18, to: 42, kind: "bar", label: "চলছিল" }] },
  "past-perf": { name: "Past perfect", signal: "before the bell rang", say: "অতীতের দুটি কাজের আগেরটি", marks: [{ at: 14, label: "আগে" }, { at: 40, label: "পরে", tone: "soft" }] },
  "past-perf-cont": { name: "Past perfect continuous", signal: "for an hour before he came", say: "অতীতের এক ঘটনার আগে পর্যন্ত চলছিল", marks: [{ at: 8, to: 36, kind: "bar", label: "চলছিল" }, { at: 44, label: "ঘটনা", tone: "soft" }] },
  future: { name: "Simple future", signal: "tomorrow", say: "সামনে ঘটবে", marks: [{ at: 82, label: "হবে" }] },
  "future-cont": { name: "Future continuous", signal: "at this time tomorrow", say: "সামনের এক মুহূর্তে চলতে থাকবে", marks: [{ at: 74, to: 94, kind: "bar", label: "চলবে" }] },
  "future-perf": { name: "Future perfect", signal: "by next Friday", say: "সামনের এক সময়ের আগেই শেষ হবে", marks: [{ at: 76, label: "শেষ" }, { at: 93, label: "সেই সময়", tone: "soft" }] },
  "future-perf-cont": { name: "Future perfect continuous", signal: "for ten years by next June", say: "সামনের এক সময় পর্যন্ত একটানা চলতে থাকবে", marks: [{ at: 50, to: 90, kind: "bar", label: "একটানা" }, { at: 95, label: "", tone: "soft" }] },
};
