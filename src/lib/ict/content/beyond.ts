import type { Block, Lesson } from "../types";

/*
 * What the course teaches beyond the HSC ICT syllabus. Measured against the board-approved textbook and the real
 * board questions: a topic is listed here when neither has it. It is always marked "সিলেবাসের বাইরে" on the page and
 * never enters a chapter's question set (chapter check, question bank); a lesson's own test may still ask it.
 */

/** Whole lessons ("ch4/css-basics"). */
export const BEYOND_LESSONS = ["ch2/ip-addressing", "ch4/css-basics", "ch4/audio-video", "ch5/python-intro", "ch6/sql-functions", "ch6/sql-join"];

/** Parts of a syllabus lesson: words that find the block (or question) in it, each exactly one. */
export const BEYOND_PARTS: Record<string, { note?: string; blocks?: string[]; checks?: string[] }> = {
  "ch2/mobile-system": { blocks: ["একটি কল যেভাবে যায়", "**MS → BTS", "পূর্ণরূপ ও এক কথায় কাজ"], checks: ["কল যাওয়ার পথ", "অংশের সঙ্গে কাজ মিলাও"] },
  "ch4/url-domain-dns": { checks: ["IPv6 অ্যাড্রেস কত"] },
  "ch4/html-introduction": { blocks: ["তিন ভাষার তিন কাজ"], checks: ["ভাষার সঙ্গে কাজ মিলাও"] },
  "ch4/page-layout-frames": { blocks: ["### iframe"], checks: ["চালু ট্যাগ"] },
  "ch6/sql-ddl-dml": { checks: ["নির্দেশের কাজ মিলাও"] },
  "ch6/sql-select": { blocks: ["LIMIT 3 প্রথম তিনজন", "সেরা তিনজনের তালিকা"] },
  "ch6/database-security": { blocks: ["GRANT SELECT, UPDATE ON result"], checks: ["দেখার অনুমতি দেয় কোনটি", "ফেরত নেওয়ার SQL"] },
  "ch6/sql-practice": {
    note: "এই পাঠের কিছু সমাধানে `COUNT`, `AVG`, `GROUP BY`, `JOIN`, `LIMIT` বা `CASE` আছে। এগুলো HSC সিলেবাসের বাইরে, বাড়তি শেখার জন্য। পরীক্ষার জন্য `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `INSERT`, `UPDATE` ও `DELETE` ভালো করে শেখো।",
    blocks: ["SQL-এর CASE দিয়ে"],
    checks: ["SELECT COUNT(*)", "LIMIT 1", "কোয়েরির অংশ মিলাও"],
  },
  "ch6/database-practical": { blocks: ["রিপোর্টের সারাংশ অংশে"] },
};

/** Said at the top of a whole lesson that is beyond the syllabus, unless it says so itself. */
const LESSON_NOTE = "এই পাঠ HSC সিলেবাসের বাইরে, বাড়তি জানার জন্য। সময় কম থাকলে বাদ দিতে পারো। অধ্যায়ের যাচাই বা প্রশ্ন সেটে এখান থেকে প্রশ্ন আসে না, শুধু এই পাঠের নিজের টেস্টে আসে।";

const text = (x: unknown): string => (typeof x === "string" ? x : Array.isArray(x) ? x.map(text).join("\n") : x && typeof x === "object" ? Object.values(x).map(text).join("\n") : "");
export const holds = (x: unknown, words: string[] | undefined) => !!words?.some((w) => text(x).includes(w));

/** Marks a finished lesson: the lesson itself, or its blocks and questions, that lie beyond the syllabus. */
export function withBeyond(l: Lesson, key: string): Lesson {
  const whole = BEYOND_LESSONS.includes(key);
  const p = BEYOND_PARTS[key];
  if (!whole && !p) return l;
  const note = whole ? (l.blocks.some((b) => b.t === "note" && b.md.includes("সিলেবাসের বাইরে")) ? undefined : LESSON_NOTE) : p?.note;
  const blocks: Block[] = l.blocks.map((b) => (holds(b, p?.blocks) ? { ...b, beyond: true } : b));
  return {
    ...l,
    ...(whole ? { extra: true } : {}),
    blocks: note ? [{ t: "note", md: note }, ...blocks] : blocks,
    checks: l.checks.map((q) => (holds(q.q, p?.checks) ? { ...q, beyond: true } : q)),
  };
}

/** Terms that never belong in a chapter's question set (lib/packs guard). Real board questions are not held to this. */
export const BEYOND_TERMS = /\bCSS\b|COUNT\(|AVG\(|GROUP BY|HAVING|\bJOIN\b|\bGRANT\b|\bREVOKE\b|<audio|<video|<iframe|\bBTS\b|\bBSC\b|সাবনেট|IPv6/;
