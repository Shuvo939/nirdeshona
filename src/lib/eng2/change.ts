import { verbPhrase, type Shape, type Subject, type Tense } from "./verbs";

/* The transformation lab: voice and degree worked out by rules; the other changes shown on sentences of our own. */

export const PEOPLE = [
  { say: "I", as: "I", by: "me" }, { say: "He", as: "He", by: "him" }, { say: "She", as: "She", by: "her" }, { say: "They", as: "They", by: "them" },
  { say: "Rina", as: "She", by: "Rina" }, { say: "The boys", as: "They", by: "the boys" },
] as const satisfies readonly { say: string; as: Subject; by: string }[];
export const SCENES = [
  { verb: "write", object: "a letter", front: "a letter", as: "It" }, { verb: "clean", object: "the rooms", front: "the rooms", as: "They" },
  { verb: "help", object: "him", front: "he", as: "He" }, { verb: "catch", object: "a big fish", front: "a big fish", as: "It" }, { verb: "see", object: "us", front: "we", as: "We" },
] as const satisfies readonly { verb: string; object: string; front: string; as: Subject }[];

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const low = (x: string) => (x === "I" || x === "Rina" ? x : x.charAt(0).toLowerCase() + x.slice(1));

/** The active sentence and its passive (null where everyday English has none). */
export function voices(who: (typeof PEOPLE)[number], scene: (typeof SCENES)[number], tense: Tense, shape: Shape) {
  const say = (subject: string, v: { aux: string; main: string }, rest: string) =>
    shape === "ask" ? `${cap(v.aux)} ${low(subject)} ${v.main} ${rest}?` : `${cap(subject)} ${v.main} ${rest}.`;
  const a = verbPhrase({ verb: scene.verb, subject: who.as, tense, passive: false, shape })!;
  const p = verbPhrase({ verb: scene.verb, subject: scene.as, tense, passive: true, shape });
  return { active: say(who.say, a, scene.object), activeVerb: [a.aux, a.main].filter(Boolean).join(" … "), passive: p && say(scene.front, p, `by ${who.by}`), passiveVerb: p && [p.aux, p.main].filter(Boolean).join(" … ") };
}

const IRR: Record<string, [string, string]> = { good: ["better", "best"], bad: ["worse", "worst"], ill: ["worse", "worst"], little: ["less", "least"], much: ["more", "most"], many: ["more", "most"], far: ["farther", "farthest"], fun: ["more fun", "most fun"] };
const KNOWN = new Set("tall big happy strong brave wise clever kind old young small large long short rich poor busy lazy quick slow bright dark cheap deep high low hot cold thin fat sad easy pretty dirty noisy simple gentle narrow honest useful beautiful popular famous careful careless important interesting difficult dangerous intelligent expensive valuable precious crowded polite active modern".split(" "));

/** taller, tallest; more useful, most useful. `guess`: made by the spelling rules, not from our list. */
export function degreesOf(word: string): { base: string; er: string; est: string; guess: boolean } | null {
  const w = word.trim().toLowerCase();
  if (!/^[a-z]{2,}$/.test(w)) return null;
  if (IRR[w]) return { base: w, er: IRR[w][0], est: IRR[w][1], guess: false };
  const guess = !KNOWN.has(w);
  const beats = (w.replace(/e$/, "").match(/[aeiouy]+/g) ?? [""]).length + (/[^aeiou]le$/.test(w) ? 1 : 0);
  if (beats > 2 || (beats === 2 && !/(y|er|ow|le)$/.test(w))) return { base: w, er: `more ${w}`, est: `most ${w}`, guess };
  const stem = /e$/.test(w) ? w.slice(0, -1) : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}i` : beats === 1 && /[^aeiou][aeiou][bdgmnpt]$/.test(w) ? w + w.at(-1) : w;
  return { base: w, er: `${stem}er`, est: `${stem}est`, guess };
}

export type Rank = "top" | "group" | "two" | "same";
/** The same comparison in the degrees it can take. */
export function degreeLines(word: string, rank: Rank): [name: string, sentence: string][] | null {
  const d = degreesOf(word);
  if (!d) return null;
  if (rank === "top") return [["Superlative", `Rafi is the ${d.est} boy in the class.`], ["Comparative", `Rafi is ${d.er} than any other boy in the class.`], ["Positive", `No other boy in the class is so ${d.base} as Rafi.`]];
  if (rank === "group") return [["Superlative", `Rafi is one of the ${d.est} boys in the class.`], ["Comparative", `Rafi is ${d.er} than most other boys in the class.`], ["Positive", `Very few boys in the class are so ${d.base} as Rafi.`]];
  if (rank === "two") return [["Comparative", `Rafi is ${d.er} than Joy.`], ["Positive", `Joy is not so ${d.base} as Rafi.`]];
  return [["Positive", `Rafi is as ${d.base} as Joy.`], ["Comparative", `Joy is not ${d.er} than Rafi.`]];
}

export type Family = { bn: string; rows: [form: string, sentence: string, changed: string][]; tell: string };
/** One idea in its forms; `changed` is the part to look at. */
export const JOINED: Family[] = [
  { bn: "উল্টো ফল", rows: [["Simple", "In spite of being old, he works hard.", "In spite of being old"], ["Complex", "Though he is old, he works hard.", "Though he is old"], ["Compound", "He is old but he works hard.", "but"]], tell: "in spite of, though, but: একই অর্থের তিন জোড়ার শব্দ।" },
  { bn: "কারণ", rows: [["Simple", "Being ill, she stayed at home.", "Being ill"], ["Complex", "As she was ill, she stayed at home.", "As she was ill"], ["Compound", "She was ill and so she stayed at home.", "and so"]], tell: "Being, As, and so। ফলের অংশটি একবারও বদলায়নি।" },
  { bn: "না করলে", rows: [["Simple", "Without hurrying, you will miss the bus.", "Without hurrying"], ["Complex", "If you do not hurry, you will miss the bus.", "If you do not hurry"], ["Compound", "Hurry or you will miss the bus.", "or"]], tell: "Without, If … not, or: তিনটিতেই না আছে।" },
  { bn: "করলে", rows: [["Simple", "By working hard, you can shine.", "By working hard"], ["Complex", "If you work hard, you can shine.", "If you work hard"], ["Compound", "Work hard and you can shine.", "and"]], tell: "By, If, and।" },
  { bn: "পরপর কাজ", rows: [["Simple", "Seeing the snake, the boy ran away.", "Seeing the snake"], ["Complex", "When the boy saw the snake, he ran away.", "When the boy saw the snake"], ["Compound", "The boy saw the snake and ran away.", "and"]], tell: "V-ing, When, and। Compound-এ দুটি verb-ই past।" },
];
export const TURNED: Family[] = [
  { bn: "উল্টো শব্দ", rows: [["Affirmative", "He is honest.", "honest"], ["Negative", "He is not dishonest.", "not dishonest"], ["Interrogative", "Isn't he honest?", "Isn't"]], tell: "না দুবার, অথবা প্রশ্নে n't: অর্থ একই থাকে।" },
  { bn: "সবাই", rows: [["Affirmative", "Everybody loves flowers.", "Everybody"], ["Negative", "There is nobody but loves flowers.", "nobody but"], ["Interrogative", "Who does not love flowers?", "Who does not"]], tell: "Everybody থেকে Who does not, তারপর base form love।" },
  { bn: "only", rows: [["Affirmative", "Only a doctor can save him.", "Only"], ["Negative", "None but a doctor can save him.", "None but"], ["Interrogative", "Who but a doctor can save him?", "Who but"]], tell: "মানুষ হলে None but। জিনিস হলে nothing but।" },
  { bn: "কেউ না", rows: [["Negative", "Nobody can stop time.", "Nobody"], ["Interrogative", "Who can stop time?", "Who"]], tell: "Nobody নিজেই না, তাই প্রশ্নে not নেই।" },
  { bn: "very", rows: [["Assertive", "It is a very fine morning.", "a very fine"], ["Exclamatory", "What a fine morning it is!", "What a fine"]], tell: "a very থেকে What a। শেষে subject + verb।" },
  { bn: "ইচ্ছা", rows: [["Assertive", "I wish I were a bird.", "I wish"], ["Exclamatory", "If I were a bird!", "If"]], tell: "I wish বাদ, If সামনে। were দুটিতেই থাকে।" },
];
