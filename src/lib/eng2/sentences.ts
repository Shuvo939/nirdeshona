/*
 * The sentences of the sentence lab, taken apart by hand: the job of each word, the parts of the sentence and its
 * clauses. Only our own sentences: taking apart just any sentence by rules would be guessing.
 */
export type Job = "n" | "p" | "v" | "j" | "r" | "e" | "c" | "d" | "i";
export type Part = "S" | "V" | "O" | "I" | "C" | "K" | "A" | "J";
export type ClauseKind = "main" | "sub" | "join";

export const JOBS: Record<Job, { name: string; bn: string; why: string }> = {
  n: { name: "Noun", bn: "নাম", why: "মানুষ, জায়গা, জিনিস বা ভাবের নাম।" },
  p: { name: "Pronoun", bn: "নামের বদলি", why: "একটি noun-এর জায়গায় বসেছে।" },
  v: { name: "Verb", bn: "কাজ বা অবস্থা", why: "subject কী করে বা কেমন আছে, তা বলছে।" },
  j: { name: "Adjective", bn: "noun কেমন", why: "একটি noun বা pronoun কেমন, তা বলছে।" },
  r: { name: "Adverb", bn: "কাজটি কেমন", why: "কীভাবে, কখন, কোথায় বা কতটা, তা বলছে।" },
  e: { name: "Preposition", bn: "noun-এর আগে", why: "পরের noun-এর সাথে sentence-এর সম্পর্ক দেখাচ্ছে।" },
  c: { name: "Conjunction", bn: "জোড়ে", why: "শব্দ বা sentence জুড়ছে।" },
  d: { name: "Determiner", bn: "a, the, my", why: "noun-এর আগে বসে বলছে কোনটি বা কার। অনেক বইয়ে একে adjective-ই ধরা হয়।" },
  i: { name: "Interjection", bn: "হঠাৎ আবেগ", why: "হঠাৎ মনের ভাব বেরিয়ে এসেছে।" },
};
export const PARTS: Record<Part, { name: string; why: string }> = {
  S: { name: "Subject", why: "কে বা কী? যার কথা বলা হচ্ছে।" },
  V: { name: "Verb", why: "কী করে বা কী হয়?" },
  O: { name: "Object", why: "verb-কে \"কী\" বা \"কাকে\" প্রশ্ন করলে এই উত্তর আসে।" },
  I: { name: "Object (কাকে)", why: "কাকে দেওয়া বা বলা হলো?" },
  C: { name: "Complement", why: "subject-এর পরিচয় বা অবস্থা। মাঝে = চিহ্ন বসানো যায়।" },
  K: { name: "Object-এর complement", why: "object-এর পরিচয় বা অবস্থা বলছে।" },
  A: { name: "বাড়তি তথ্য", why: "কখন, কোথায়, কীভাবে, কেন বা কোন শর্তে।" },
  J: { name: "জোড়ার শব্দ", why: "দুটি সমান অংশ জুড়ছে।" },
};
export const CLAUSES: Record<ClauseKind, { name: string; why: string }> = {
  main: { name: "Main clause", why: "একা দাঁড়াতে পারে।" },
  sub: { name: "Subordinate clause", why: "subject আর verb আছে, কিন্তু একা দাঁড়ায় না।" },
  join: { name: "জোড়ার শব্দ", why: "দুটি main clause জুড়ছে।" },
};

export type Sentence = {
  bn: string;
  /** "word/job" with single spaces; a word that needs its own reason has it in `why` by its place. */
  words: string;
  why?: Record<number, string>;
  /** Parts and clauses in order, each with how many words it takes. */
  parts: [Part, number][];
  clauses: [ClauseKind, number, string?][];
  kind: "Simple" | "Complex" | "Compound";
  note: string;
};

export const SENTENCES: Sentence[] = [
  { bn: "মিনা ভাত খায়।", words: "Mina/n eats/v rice./n", parts: [["S", 1], ["V", 1], ["O", 1]], clauses: [["main", 3]], kind: "Simple", note: "ছাঁচ: S + V + object। clause একটিই।" },
  { bn: "ছোট ছেলেটি জোরে কাঁদল।", words: "The/d little/j boy/n cried/v loudly./r", why: { 1: "ছেলেটি কেমন? little।", 4: "কীভাবে কাঁদল? loudly।" }, parts: [["S", 3], ["V", 1], ["A", 1]], clauses: [["main", 5]], kind: "Simple", note: "ছাঁচ: S + V। object নেই, তাই passive হয় না।" },
  { bn: "আমার বাবা একজন সৎ মানুষ।", words: "My/d father/n is/v an/d honest/j man./n", why: { 2: "কাজ নয়, অবস্থা বলছে। বাংলায় লুকানো থাকে।" }, parts: [["S", 2], ["V", 1], ["C", 3]], clauses: [["main", 6]], kind: "Simple", note: "father = man, তাই complement, object নয়।" },
  { bn: "দাদি আমাদের একটি গল্প বললেন।", words: "Grandma/n told/v us/p a/d story./n", why: { 2: "আমাদের। verb-এর পরে তাই us, we নয়।" }, parts: [["S", 1], ["V", 1], ["I", 1], ["O", 2]], clauses: [["main", 5]], kind: "Simple", note: "দুটি object: কাকে (us) আর কী (a story)।" },
  { bn: "খবরটি তাকে খুশি করল।", words: "The/d news/n made/v her/p happy./j", why: { 1: "s থাকলেও news singular: The news is good.", 4: "সে কেমন হলো? happy। her-এর কথা, তাই adjective।" }, parts: [["S", 2], ["V", 1], ["O", 1], ["K", 1]], clauses: [["main", 5]], kind: "Simple", note: "her = happy, তাই happy এখানে object-এর complement।" },
  { bn: "গ্রামের মানুষ সকালে নদীতে মাছ ধরে।", words: "The/d villagers/n catch/v fish/n in/e the/d river/n every/d morning./n", parts: [["S", 2], ["V", 1], ["O", 1], ["A", 3], ["A", 2]], clauses: [["main", 9]], kind: "Simple", note: "in the river কোথায়, every morning কখন। লম্বা হলেও clause একটি।" },
  { bn: "আমি গাছে পানি দিই।", words: "I/p water/v the/d plants./n", why: { 1: "এখানে জিনিসের নাম নয়, কাজ: পানি দেওয়া। I-এর ঠিক পরে।" }, parts: [["S", 1], ["V", 1], ["O", 2]], clauses: [["main", 4]], kind: "Simple", note: "water এখানে verb। জায়গা দেখে শব্দের কাজ চেনা যায়।" },
  { bn: "সে দ্রুত দৌড়ায়, কারণ সে একজন দ্রুত দৌড়বিদ।", words: "He/p runs/v fast/r because/c he/p is/v a/d fast/j runner./n", why: { 2: "কীভাবে দৌড়ায়? কাজের কথা, তাই adverb।", 7: "কেমন runner? noun-এর কথা, তাই adjective।" }, parts: [["S", 1], ["V", 1], ["A", 1], ["A", 6]], clauses: [["main", 3], ["sub", 6, "কেন, তাই adverb clause"]], kind: "Complex", note: "একই fast দুই জায়গায় দুই কাজ করছে।" },
  { bn: "হায়! আমরা খেলাটি হেরে গেছি।", words: "Alas!/i We/p have/v lost/v the/d match./n", why: { 2: "helper verb: present perfect বানাতে এসেছে।", 3: "have-এর পরে, তাই V3: lost।" }, parts: [["A", 1], ["S", 1], ["V", 2], ["O", 2]], clauses: [["main", 6]], kind: "Simple", note: "have lost দুই শব্দে একটিই verb।" },
  { bn: "সে অসুস্থ ছিল বলে স্কুলে যায়নি।", words: "As/c she/p was/v ill,/j she/p did/v not/r go/v to/e school./n", why: { 0: "কারণ বোঝাচ্ছে আর clause জুড়ছে।", 5: "helper verb। অতীত এখানেই বলা হয়ে গেছে।", 6: "না বোঝায়। not একটি adverb।", 7: "did-এর পরে base form: go।" }, parts: [["A", 4], ["S", 1], ["V", 3], ["A", 2]], clauses: [["sub", 4, "কেন, তাই adverb clause"], ["main", 6]], kind: "Complex", note: "As she was ill একা দাঁড়ায় না।" },
  { bn: "সে গরিব, কিন্তু সে সৎ।", words: "He/p is/v poor,/j but/c he/p is/v honest./j", parts: [["S", 1], ["V", 1], ["C", 1], ["J", 1], ["S", 1], ["V", 1], ["C", 1]], clauses: [["main", 3], ["join", 1], ["main", 3]], kind: "Compound", note: "but সরালে দুটি পুরো sentence থাকে।" },
  { bn: "যে মেয়েটি গান গাইছে সে আমার বোন।", words: "The/d girl/n who/p is/v singing/v is/v my/d sister./n", why: { 2: "girl-এর বদলে বসেছে আর clause জুড়েছে: relative pronoun।", 3: "singing-এর helper verb।" }, parts: [["S", 5], ["V", 1], ["C", 2]], clauses: [["main", 2], ["sub", 3, "কোন মেয়ে, তাই adjective clause"], ["main", 3]], kind: "Complex", note: "মূল কথা: The girl is my sister. মাঝে মেয়েটির পরিচয়।" },
  { bn: "আমি জানি যে সে আসবে।", words: "I/p know/v that/c he/p will/v come./v", why: { 2: "এখানে \"ওটা\" নয়, \"যে\": দুই clause জুড়ছে।" }, parts: [["S", 1], ["V", 1], ["O", 4]], clauses: [["main", 2], ["sub", 4, "কী জানি, তাই noun clause"]], kind: "Complex", note: "পুরো clause-টিই know-এর object।" },
  { bn: "বৃষ্টি থামলে ছেলেরা মাঠে গেল।", words: "When/c the/d rain/n stopped,/v the/d boys/n went/v to/e the/d field./n", parts: [["A", 4], ["S", 2], ["V", 1], ["A", 3]], clauses: [["sub", 4, "কখন, তাই adverb clause"], ["main", 6]], kind: "Complex", note: "subordinate clause আগে এলে পরে কমা বসে।" },
  { bn: "দরজা খুলে সে বাইরে তাকাল।", words: "Opening/v the/d door,/n he/p looked/v outside./r", why: { 0: "open-এর -ing রূপ। একে participle বলে, একা sentence-এর মূল verb হতে পারে না।", 5: "কোথায় তাকাল? outside।" }, parts: [["A", 3], ["S", 1], ["V", 1], ["A", 1]], clauses: [["main", 6]], kind: "Simple", note: "Opening the door-এ আলাদা subject নেই, তাই clause ধরা হয় না, phrase।" },
];

/** A sentence's words with their jobs. */
export const wordsOf = (s: Sentence) =>
  s.words.split(" ").map((x, i) => {
    const k = x.lastIndexOf("/");
    const job = x.slice(k + 1) as Job;
    return { text: x.slice(0, k), job, why: s.why?.[i] ?? JOBS[job].why };
  });

/** Runs of words: [name, start, end) for the parts or the clauses. */
export function runs<T extends string>(list: readonly (readonly [T, number, string?])[]) {
  let at = 0;
  return list.map(([id, n, say]) => ({ id, from: at, to: (at += n), say }));
}
