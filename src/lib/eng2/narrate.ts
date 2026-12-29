import { formsOf, verbPhrase, type Subject, type Tense } from "./verbs";

/*
 * The narration machine: a direct sentence put together from its parts, and its indirect form step by step.
 * Rules only; every sentence it can make is covered by them (eng2.test.ts).
 */
export const SPEAKERS = ["He", "She", "Father", "Rina"] as const;
export const LISTENERS = ["me", "us", "Tuli", "the boys"] as const;
export const KINDS = ["say", "ask", "why", "order", "forbid", "please", "let"] as const;
export type Kind = (typeof KINDS)[number];
export const TENSE_CHOICES = ["present", "present-cont", "present-perf", "past", "future", "can"] as const;
export type Choice = (typeof TENSE_CHOICES)[number];
export const WORKS = [{ verb: "need", rest: "{my} bag" }, { verb: "finish", rest: "{my} work" }, { verb: "visit", rest: "{my} uncle" }, { verb: "wait", rest: "here" }] as const;

export type Talk = { who: (typeof SPEAKERS)[number]; to: (typeof LISTENERS)[number]; about: "I" | "you"; kind: Kind; tense: Choice; work: number; says: boolean };
export type Step = { name: string; from: string; to: string; why: string };

type Person = { sub: Subject; obj: string; my: string };
const SHE: Person = { sub: "She", obj: "her", my: "her" };
const HE: Person = { sub: "He", obj: "him", my: "his" };
const PERSON: Record<Talk["who"] | Talk["to"], Person> = { He: HE, Father: HE, She: SHE, Rina: SHE, Tuli: SHE, me: { sub: "I", obj: "me", my: "my" }, us: { sub: "We", obj: "us", my: "our" }, "the boys": { sub: "They", obj: "them", my: "their" } };
const TIME: Record<Choice, [string, string]> = { present: ["every day", "every day"], "present-cont": ["now", "then"], "present-perf": ["today", "that day"], past: ["yesterday", "the previous day"], future: ["tomorrow", "the next day"], can: ["now", "then"] };
const BACK: Partial<Record<Choice, Tense>> = { present: "past", "present-cont": "past-cont", "present-perf": "past-perf", past: "past-perf" };

const low = (s: string) => (s === "I" ? s : s.toLowerCase());
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** need is not used in the continuous. */
export const fits = (t: Talk) => !(WORKS[t.work].verb === "need" && (t.tense === "present-cont" || ["order", "forbid", "please", "let"].includes(t.kind)));

export function narrate(t: Talk): { direct: string; indirect: string; steps: Step[] } {
  const speaker = PERSON[t.who];
  const listener = PERSON[t.to];
  const work = WORKS[t.work];
  const command = t.kind === "order" || t.kind === "forbid" || t.kind === "please";
  const together = t.to === "me" || t.to === "us" ? ({ sub: "We", obj: "us", my: "our" } as Person) : PERSON["the boys"];
  // Who the words are about, inside the quotes and outside.
  const inside: Person = t.kind === "let" ? { sub: "We", obj: "us", my: "our" } : command || t.about === "you" ? { sub: "You", obj: "you", my: "your" } : { sub: "I", obj: "me", my: "my" };
  const outside = t.kind === "let" ? together : command || t.about === "you" ? listener : speaker;
  const [near, far] = command || t.kind === "let" ? TIME.future : TIME[t.tense];
  const rest = (p: Person, moved: boolean) => work.rest.replace("{my}", p.my).replace("here", moved ? "there" : "here");
  const phrase = (subject: Subject, tense: Tense | "can" | "would" | "could", ask: boolean) => {
    const base = formsOf(work.verb)!.base;
    if (tense === "can" || tense === "would" || tense === "could") return ask ? { aux: tense, main: base } : { aux: "", main: `${tense} ${base}` };
    return verbPhrase({ verb: work.verb, subject, tense, passive: false, shape: ask ? "ask" : "yes" })!;
  };

  const steps: Step[] = [];
  const to = t.says ? "says to" : "said to";
  const time = t.says ? near : far;
  const moved = !t.says;
  const words = (s: string) => s.trim().replace(/\s+/g, " ");

  if (command || t.kind === "let") {
    const quote = t.kind === "let" ? `Let us ${work.verb} ${rest(inside, false)} ${near}` : `${t.kind === "please" ? "Please " : t.kind === "forbid" ? "Do not " : ""}${work.verb} ${rest(inside, false)} ${near}`;
    const verb = { order: t.says ? "tells" : "told", forbid: t.says ? "tells" : "told", please: t.says ? "requests" : "requested", let: t.says ? "proposes to" : "proposed to" }[t.kind as "order"];
    steps.push({ name: "Reporting verb", from: to, to: verb, why: t.kind === "let" ? "Let us মানে প্রস্তাব: proposed to।" : t.kind === "please" ? "Please আছে, তাই requested।" : "আদেশ: told। বড় কেউ বললে ordered-ও চলে।" });
    const joint = t.kind === "let" ? `that ${low(together.sub)} should` : t.kind === "forbid" ? "not to" : "to";
    steps.push({ name: "জোড়ার শব্দ", from: t.kind === "let" ? "Let us" : t.kind === "forbid" ? "Do not" : t.kind === "please" ? "Please" : cap(work.verb), to: t.kind === "let" ? joint : `${joint} ${work.verb}`, why: t.kind === "let" ? (together.sub === "We" ? "আমি দলে আছি: we should।" : "আমি দলে নেই: they should।") : "that নয়, to + base form। tense বদলায় না।" });
    if (work.rest.includes("{my}")) steps.push({ name: "Pronoun", from: inside.my, to: outside.my, why: t.kind === "let" ? "দলটি যেমন, pronoun তেমন।" : `your শ্রোতার দিকে যায়: ${t.to}।` });
    return done(quote, `${t.who} ${verb} ${t.to} ${joint} ${work.verb} ${rest(outside, moved)} ${time}`);
  }

  const d = phrase(inside.sub, t.tense === "can" ? "can" : t.tense, t.kind !== "say");
  const shifted = t.says ? (t.tense === "can" ? "can" : t.tense) : t.tense === "future" ? "would" : t.tense === "can" ? "could" : BACK[t.tense]!;
  const i = phrase(outside.sub, shifted, false);
  const quote = t.kind === "say" ? `${inside.sub} ${d.main} ${rest(inside, false)} ${near}` : `${t.kind === "why" ? `why ${d.aux}` : d.aux} ${low(inside.sub)} ${d.main} ${rest(inside, false)} ${near}`;
  const verb = t.kind === "say" ? (t.says ? "tells" : "told") : t.says ? "asks" : "asked";
  const joint = { say: "that", ask: "if", why: "why" }[t.kind as "say"];
  steps.push({ name: "Reporting verb", from: to, to: verb, why: t.kind === "say" ? "কাকে বলা আছে, তাই told। to উঠে যায়।" : "প্রশ্ন, তাই asked।" });
  steps.push({ name: "জোড়ার শব্দ", from: "“ ”", to: joint, why: { say: "সাধারণ কথায় that।", ask: "হ্যাঁ-না প্রশ্নে if বা whether, that নয়।", why: "wh-শব্দ নিজেই জোড়ে।" }[t.kind as "say"] });
  steps.push({ name: "Pronoun", from: work.rest.includes("{my}") ? `${inside.sub}, ${inside.my}` : inside.sub, to: work.rest.includes("{my}") ? `${low(outside.sub)}, ${outside.my}` : low(outside.sub), why: t.about === "I" ? `I বক্তার দিকে যায়: ${t.who}।` : `you শ্রোতার দিকে যায়: ${t.to}।` });
  if (t.kind !== "say") steps.push({ name: "শব্দের ক্রম", from: `${d.aux} ${low(inside.sub)}`, to: `${low(outside.sub)} ${i.main.split(" ")[0]}`, why: "প্রশ্নের ক্রম আর নেই: আগে subject, পরে verb।" });
  steps.push({ name: "Tense", from: words(`${d.aux} ${d.main}`), to: i.main, why: t.says ? "says present, তাই tense একই থাকে।" : t.tense === "past" ? "past-এর এক ধাপ পেছনে past perfect।" : "said past, তাই এক ধাপ পেছনে।" });
  return done(quote, `${t.who} ${verb} ${t.to} ${joint} ${low(outside.sub)} ${i.main} ${rest(outside, moved)} ${time}`);

  function done(quoted: string, whole: string) {
    if (work.rest === "here") steps.push({ name: "জায়গা", from: "here", to: moved ? "there" : "here", why: t.says ? "says থাকলে একই থাকে।" : "কাছের শব্দ দূরের হলো।" });
    steps.push({ name: "সময়", from: near, to: time, why: near === far ? "এই শব্দটি কাছের নয়, তাই বদলায় না।" : t.says ? "says থাকলে একই থাকে।" : "কাছের শব্দ দূরের হলো।" });
    const end = t.kind === "ask" || t.kind === "why" ? "?" : ".";
    return { direct: `${t.who} ${to} ${t.to}, “${cap(words(quoted))}${end}”`, indirect: `${words(whole)}.`, steps };
  }
}
