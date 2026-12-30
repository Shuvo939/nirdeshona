import type { Block, Word } from "@/lib/ict/types";
import type { Check } from "@/lib/ict/types";

/*
 * What every lesson on a text of the book shares. The book's text itself is never here (it belongs to NCTB and its writers): we give
 * the gist, a guide to each part in Bangla, words with sentences of our own, and practice on passages of our own.
 */
const BOOK = "[NCTB-র ওয়েবসাইট](https://nctb.gov.bd/)";

export const bookNote = (unit: string, lesson: number, pages: string): Block => ({
  t: "note",
  md: `মূল লেখাটি তোমার English For Today বইয়ের **${unit}, Lesson ${lesson}** (২০২৫-২৬ সংস্করণে পৃষ্ঠা ${pages})। বইটি পাশে খুলে রেখে পড়ো। বই না থাকলে ${BOOK} থেকে নামাতে পারো। লেখার স্বত্ব NCTB ও লেখকের, তাই এখানে পুরো লেখা নেই, আছে বোঝার পথ।`,
});

/** The parts of the text in order: what happens in each and what to hold on to. */
export const guide = (parts: { title: string; md: string }[]): Block => ({ t: "steps", title: "অংশ ধরে ধরে বোঝো", items: parts });
export const words = (items: Word[]): Block => ({ t: "words", items });
export const word = (w: string, pos: string, say: string, bn: string, eg: string, syn?: string, ant?: string): Word => ({ w, pos, say, bn, eg, ...(syn ? { syn } : {}), ...(ant ? { ant } : {}) });
export const passage = (title: string, ...paras: string[]): Block => ({ t: "passage", title, paras, note: "বইয়ের বিষয়ে আমাদের লেখা passage, বইয়ের লেখা নয়।" });
/** A passage of ours in an exam lesson, on any subject. */
export const ours = (title: string, ...paras: string[]): Block => ({ t: "passage", title, paras, note: "আমাদের লেখা passage।" });
export const shorts = (items: [q: string, a: string][]): Block => ({ t: "written", title: "ছোট প্রশ্ন ও নমুনা উত্তর", items: items.map(([q, a]) => ({ q, a, tag: "ছোট প্রশ্ন, ২ নম্বর" })) });
export const flowchart = (ask: string, first: string, boxes: string[]): Block => ({
  t: "written",
  title: "Flow chart",
  items: [{ q: `${ask}\n\n1. ${first} → 2. ? → 3. ? → 4. ? → 5. ? → 6. ?`, a: boxes.map((b, i) => `${i + 2}. ${b}`).join("\n"), tag: "Flow chart, ২×৫ = ১০ নম্বর" }],
});
export const summary = (text: string): Block => ({ t: "written", title: "Summary", items: [{ q: "Write a summary of the passage above.", a: text, tag: "Summary, ১০ নম্বর" }] });
export const mcq = (q: string, options: Check["options"], a: Check["a"], why: string): Block => ({ t: "q", q: { q, options, a, why } });
