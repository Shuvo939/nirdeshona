/*
 * The words a post is about ("স্কলারশিপ", "ielts", "বাজেট"), for interests finer than any topic list:
 * nobody tags them, and a new theme works by itself. Pure and the same everywhere, so what the feed
 * learned from one post (lib/feed/learn.ts, keys "w:<word>") matches the next (lib/blog/rank.ts).
 */

/** Words that say nothing about a subject. Frequent ones that slip through count little in ranking (rarity). */
const STOP = new Set(
  (
    "এবং অথবা কিন্তু তাহলে জন্য থেকে দিয়ে নিয়ে করে করা করতে করুন করবেন করব করি করেন করলে করার করেছেন করছেন হয়ে হয় হবে হলে হতে হওয়া ছিল ছিলেন আছে আছেন নেই নয় " +
    "এটা এটি সেটা সেটি এই সেই যেই যে যা যারা তারা তার তাদের আমার আমি আমরা আমাদের আপনি আপনার আপনাদের তুমি তোমার তোমাদের তোমরা কেউ কিছু কোনো কোন কোনটি কেন কীভাবে কিভাবে কখন কোথায় " +
    "অনেক বেশি একটা একটি একজন দুটি প্রতি প্রতিদিন আজ আজকে আজকের এখন তখন যখন যদি তবে শুধু আরও আরো আবার সব সবাই সবার সবচেয়ে মধ্যে ভেতর পরে আগে সাথে সঙ্গে মতো মত পর্যন্ত " +
    "নতুন ভালো খারাপ বড় ছোট সহজ কঠিন দরকার প্রয়োজন উচিত পারে পারেন পারি পারবেন পারব লাগে লাগবে যাবে যায় দেখুন দেখা জানুন জানা জানেন বলা বলেন বলে বিষয় বিষয়ে সম্পর্কে কথা কাজ সময় দিন মানুষ উপায় নিয়ম " +
    "the and for with that this from your you are was were have has had not but what when where which who how why can will would should about into more most some any all our their they them his her its than then there here just like also only very much many new get got make made use used one two best good way ways need know"
  )
    .split(/\s+/)
    .filter(Boolean),
);

/** Everyday Bangla endings, longest first: "স্কলারশিপের" and "স্কলারশিপে" are one word. */
const ENDINGS = ["গুলোর", "গুলোকে", "গুলোতে", "গুলো", "গুলি", "সমূহ", "দেরকে", "দের", "টির", "টার", "টিকে", "েরা", "ের", "টি", "টা", "কে", "তে", "য়ে", "ে", "র"];

/** One word as it is kept: lower case, no ending. */
export function stem(word: string): string {
  const w = word.toLowerCase().normalize("NFC");
  if (!/[\u0980-\u09ff]/.test(w)) return w.length > 5 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
  for (const e of ENDINGS.map((x) => x.normalize("NFC"))) if (w.endsWith(e) && w.length - e.length >= 4) return w.slice(0, -e.length);
  return w;
}

const STEMMED = new Set([...STOP].flatMap((w) => [w.normalize("NFC"), stem(w)]));

/** Up to eight words a text is about: the title's first, then what the rest repeats most. */
export function keywordsOf(title: string, text = "", limit = 8): string[] {
  const words = (s: string) =>
    (s.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
      .filter((w) => w.length >= 3 && w.length <= 30 && !/^[\p{N}]+$/u.test(w) && !STEMMED.has(w))
      .map(stem)
      .filter((w) => w.length >= 3 && !STEMMED.has(w));
  const count = new Map<string, number>();
  for (const w of words(title)) count.set(w, (count.get(w) ?? 0) + 3);
  for (const w of words(text)) count.set(w, (count.get(w) ?? 0) + 1);
  return [...count]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}
