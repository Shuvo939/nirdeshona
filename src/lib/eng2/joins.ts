/*
 * The connector lab: two sentences, how the second stands to the first, and the connectors a learner may put between
 * them. A connector carries one or more meanings; it fits when the pair has that meaning. All sentences are our own.
 */
export type Link = "add" | "result" | "contrast" | "next" | "example" | "else" | "alike";
export const LINKS: Record<Link, { name: string; says: string }> = {
  add: { name: "আরও একটি কথা", says: "একই দিকে আরেকটি কথা যোগ হচ্ছে।" },
  result: { name: "ফল", says: "পরের কথাটি আগের কথার ফল।" },
  contrast: { name: "উল্টো কথা", says: "পরের কথাটি আগের কথার উল্টো দিকে যায়।" },
  next: { name: "তারপর", says: "পরের কাজটি পরে ঘটেছে।" },
  example: { name: "উদাহরণ", says: "পরের কথাটি আগের কথার উদাহরণ।" },
  else: { name: "না হলে", says: "প্রথমটি না হলে দ্বিতীয়টি ঘটবে।" },
  alike: { name: "একই রকম", says: "দুটি ব্যাপার একইভাবে ঘটে।" },
};
/** start: "A. Word, b." · middle: "A, word b." · front: "Word a, b." */
export const JOINERS: { w: string; how: "start" | "middle" | "front"; link: Link }[] = [
  { w: "moreover", how: "start", link: "add" },
  { w: "and", how: "middle", link: "add" },
  { w: "therefore", how: "start", link: "result" },
  { w: "so", how: "middle", link: "result" },
  { w: "because", how: "front", link: "result" },
  { w: "however", how: "start", link: "contrast" },
  { w: "but", how: "middle", link: "contrast" },
  { w: "though", how: "front", link: "contrast" },
  { w: "then", how: "start", link: "next" },
  { w: "after", how: "front", link: "next" },
  { w: "for example", how: "start", link: "example" },
  { w: "otherwise", how: "start", link: "else" },
  { w: "or", how: "middle", link: "else" },
  { w: "similarly", how: "start", link: "alike" },
];
export const PAIRS: { a: string; b: string; link: Link; /** Other joins that make good sense too. */ also?: string[]; bn: string }[] = [
  { a: "the road was flooded", b: "the bus could not go", link: "result", also: ["and"], bn: "রাস্তা ডুবে গেছে। বাস যেতে পারল না।" },
  { a: "Mitu was ill", b: "she sat for the examination", link: "contrast", bn: "মিতু অসুস্থ। সে পরীক্ষা দিল।" },
  { a: "a village school needs good teachers", b: "it needs a library", link: "add", bn: "গ্রামের স্কুলে ভালো শিক্ষক লাগে। একটি পাঠাগারও লাগে।" },
  { a: "we bought the tickets", b: "we got on the train", link: "next", also: ["and"], bn: "টিকিট কিনলাম। ট্রেনে উঠলাম।" },
  { a: "some birds cannot fly", b: "the ostrich only runs", link: "example", bn: "কিছু পাখি উড়তে পারে না। উটপাখি শুধু দৌড়ায়।" },
  { a: "take an umbrella", b: "you will get wet", link: "else", bn: "ছাতা নাও। ভিজে যাবে।" },
  { a: "a plant dies without water", b: "a mind dies without books", link: "alike", also: ["and"], bn: "পানি ছাড়া গাছ মরে। বই ছাড়া মন মরে।" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The two sentences joined by this connector. */
export function joined(p: { a: string; b: string }, w: string): string {
  const j = JOINERS.find((x) => x.w === w)!;
  if (j.how === "start") return `${cap(p.a)}. ${cap(w)}, ${p.b}.`;
  if (j.how === "front") return `${cap(w)} ${p.a}, ${p.b}.`;
  return `${cap(p.a)}, ${w} ${p.b}.`;
}
export const suits = (p: (typeof PAIRS)[number], w: string) => p.link === JOINERS.find((x) => x.w === w)!.link || !!p.also?.includes(w);
