import { KITS } from "@/lib/course-kit/kit";
import { slipsIn } from "@/lib/course-kit/write";
import { ORDER_RULES } from "@/lib/eng1/order-rules";
import { CLOZE_RULES, CLUE_RULES } from "@/lib/eng1/rules";
import { RULES } from "@/lib/eng2/rules";

import { localiseLinks, type Lang } from "./agent-core";

/*
 * What Disha says about English grammar from our own rules, with no AI: "এই বাক্যটা passive কেন?" gets the rule and the
 * lesson that teaches it, "আমার narration-টা দেখো" what the rules can see in the text. Whatever needs the sentence
 * itself understood is offered after it, never pretended. Pure: no database, no answers of any practice set in it.
 */
type Rule = { name: string; why: string; lesson: string };
export type RuleRow = Rule & { ref: string; item: string; id: string; course: string; path: string };

const E2 = KITS.eng2, E1 = KITS.eng1;
/** The items of each paper whose gaps have rules, and the chapter that teaches them. */
const ITEMS: [item: string, path: string, course: string, rules: Record<string, Rule>][] = [
  ...(["foundation", "articles", "prepositions", "phrases", "complete", "verbs", "change", "narration", "pronouns", "modifiers", "connectors", "synonyms", "punctuation"] as const).map((id, i): [string, string, string, Record<string, Rule>] => [id, `${E2.path}/${E2.units[i]}`, "HSC English 2nd Paper", RULES[id]!]),
  ["clues", `${E1.path}/cloze-with-clues`, "HSC English 1st Paper", CLUE_RULES],
  ["cloze", `${E1.path}/cloze-without-clues`, "HSC English 1st Paper", CLOZE_RULES],
  ["rearrange", `${E1.path}/rearranging`, "HSC English 1st Paper", ORDER_RULES],
];
export const ALL_RULES: RuleRow[] = ITEMS.flatMap(([item, unit, course, rules]) => Object.entries(rules).map(([id, r]) => ({ ...r, ref: `${item}:${id}`, item, id, course, path: `${unit}/${r.lesson}` })));
const ruleOf = new Map(ALL_RULES.map((r) => [r.ref, r]));

/** What is asked about → the rules that answer it. The more exact ones first; `plain`: the word alone is grammar, others need a word of grammar beside them. */
const TOPICS: { re: RegExp; name: string; rules: string[]; plain?: true; lab?: string }[] = [
  { re: /\bpast perfect\b/, name: "Past perfect", rules: ["verbs:pastperf", "verbs:past"], plain: true, lab: "tense" },
  { re: /\bpresent perfect\b/, name: "Present perfect", rules: ["verbs:perfect", "verbs:past"], plain: true, lab: "tense" },
  { re: /\bpast continuous\b/, name: "Past continuous", rules: ["verbs:pastcont", "verbs:past"], plain: true, lab: "tense" },
  { re: /\bpresent continuous\b/, name: "Present continuous", rules: ["verbs:now", "verbs:present"], plain: true, lab: "tense" },
  { re: /\bpassive\b(?! voice)/, name: "Passive", rules: ["verbs:passive", "change:passive"], lab: "change" },
  { re: /\b(?:passive|active voice|voice change)\b|ভয়েস/, name: "Voice", rules: ["change:passive", "change:active", "change:special"], lab: "change" },
  { re: /\b(?:narration|(?:in)?direct speech|reported speech)\b|ন্যারেশন/, name: "Narration", rules: ["narration:say", "narration:time", "narration:truth", "narration:yesno", "narration:wh", "narration:order"], plain: true, lab: "narration" },
  { re: /\bno sooner\b/, name: "No sooner … than", rules: ["complete:sooner"], plain: true },
  { re: /\blest\b/, name: "lest", rules: ["complete:lest"], plain: true },
  { re: /\bas if\b|\bas though\b/, name: "as if", rules: ["phrases:asif", "complete:unreal"], plain: true },
  { re: /\blet alone\b/, name: "let alone", rules: ["phrases:alone"], plain: true },
  { re: /\bhad better\b/, name: "had better", rules: ["phrases:better"], plain: true },
  { re: /\bwould rather\b/, name: "would rather", rules: ["phrases:rather"], plain: true },
  { re: /\b(?:conditional|if clause)s?\b/, name: "If", rules: ["complete:ifone", "complete:iftwo", "complete:ifthree"], plain: true },
  { re: /\bsubject[- ]verb agreement\b/, name: "Subject-verb agreement", rules: ["verbs:agree"], plain: true },
  { re: /\bgerund\b/, name: "Gerund", rules: ["verbs:gerund", "verbs:participle"], plain: true },
  { re: /\bparticiple\b/, name: "Participle", rules: ["modifiers:ing", "modifiers:pp", "verbs:participle"], plain: true, lab: "modifier" },
  { re: /\binfinitive\b/, name: "Infinitive", rules: ["verbs:infinitive", "modifiers:inf"], plain: true },
  { re: /\bappositive\b/, name: "Appositive", rules: ["modifiers:clause"], plain: true, lab: "modifier" },
  { re: /\b(?:determiner|quantifier)s?\b/, name: "Determiner", rules: ["modifiers:det", "modifiers:quant"], plain: true, lab: "modifier" },
  { re: /\bpronoun reference\b/, name: "Pronoun reference", rules: ["pronouns:two", "pronouns:none", "pronouns:idea", "pronouns:number"], plain: true },
  { re: /\bapostrophe\b/, name: "Apostrophe", rules: ["punctuation:apos"], plain: true, lab: "marks" },
  { re: /\bcapital letter/, name: "Capital letter", rules: ["punctuation:start", "punctuation:name"], plain: true, lab: "marks" },
  { re: /\bcomma\b|কমা(?![ঀ-৿])/, name: "Comma", rules: ["punctuation:list", "punctuation:part", "punctuation:call", "punctuation:tag"], lab: "marks" },
  { re: /\b(?:simple|complex|compound)\b/, name: "Simple, complex, compound", rules: ["change:simple", "change:complex", "change:compound"], lab: "change" },
  { re: /\b(?:superlative|comparative|positive degree|degree)\b/, name: "Degree", rules: ["change:degree", "change:few"], lab: "change" },
  { re: /\barticles?\b|আর্টিকেল/, name: "Article", rules: ["articles:one", "articles:sound", "articles:again", "articles:unique", "articles:general"], lab: "article" },
  { re: /\brearrang/, name: "Rearranging", rules: ["rearrange:first", "rearrange:name", "rearrange:time", "rearrange:link", "rearrange:last"], plain: true },
];
/** Words that show a question is about English grammar ("passive" is also a word of biology). */
const GRAMMAR = /\b(?:voice|sentence|grammar|verb|tense|noun|clause|article|degree|speech|passive korte)\b|বাক্য|ব্যাকরণ|গ্রামার|ইংরেজি|সেন্টেন্স/;
const WHY = /(?:^|\s)(?:কেন|কেনো|কখন|কীভাবে|কিভাবে|নিয়ম|রুল)|নিয়ম|চিনব|বোঝার উপায়|\b(?:rules?|niyom|keno|kokhon|kivabe)\b/;
const LOOK = /(?:দেখো|দেখে (?:দা|দি)|দেখুন|ঠিক (?:আছে|হয়েছে|হলো)|ভুল (?:আছে|হলো|হয়েছে)|মিলিয়ে)|\b(?:check|dekho|dekhe d|thik ache|thik hoise)\b/;

/** The English sentence inside a message: four words or more in a row. */
export const sentenceIn = (message: string): string | null =>
  (message.match(/[A-Za-z“"'‘][A-Za-z0-9 ,.;:?!'’‘“”"()-]{14,}/g) ?? []).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 4).sort((a, b) => b.length - a.length)[0] ?? null;

export type GrammarReply = { text: string; suggestions: string[]; /** The rule whose lesson it leads to. */ from: RuleRow | null };

/** `inEnglish`: asked inside an English course. Null = not for the rules; the next steps answer. Only for Bangla talk: the rules are written in Bangla. */
export function grammarReply(message: string, inEnglish = false): GrammarReply | null {
  if (!/[ঀ-৿]/.test(message) || message.length > 1200) return null;
  const sentence = sentenceIn(message);
  // What they say about it, without the sentence itself.
  const words = (sentence ? message.replace(sentence, " ") : message).normalize("NFC").toLowerCase();
  const topic = TOPICS.find((t) => t.re.test(words) && (t.plain || inEnglish || GRAMMAR.test(words)));
  const look = LOOK.test(words);
  if (look && !WHY.test(words)) {
    if (!topic && !(inEnglish && sentence)) return null;
    if (!sentence) return { text: `লেখাটা এখানে দাও, আমি দেখে দিচ্ছি। তার আগে নিজে এগুলো মিলিয়ে নাও:\n\n${listed(topic!.rules)}${practise(topic!.lab)}`, suggestions: [], from: first(topic!.rules) };
    const slips = slipsIn(sentence);
    if (!slips.length) return null;
    return {
      text: `নিয়ম ধরে যা চোখে পড়ল:\n\n${slips.slice(0, 6).map((s) => `- **${s.at}** → ${s.say}`).join("\n")}\n\nএর বাইরেও ভুল থাকতে পারে। চাইলে পুরোটা পড়ে বুঝিয়ে দিই।`,
      suggestions: ["পুরোটা পড়ে ভুলগুলো বুঝিয়ে দাও"],
      from: topic ? first(topic.rules) : null,
    };
  }
  if (!topic || !WHY.test(words) || words.trim().split(/\s+/).length > 14) return null;
  return {
    text: `${listed(topic.rules)}${practise(topic.lab)}`,
    suggestions: [sentence ? "এই sentence-টা ধরে বুঝিয়ে দাও" : `${topic.name}-এর একটা উদাহরণ দাও`],
    from: first(topic.rules),
  };
}

const rowsOf = (refs: string[]) => refs.map((r) => ruleOf.get(r)!);
const listed = (refs: string[]) => (refs.length === 1 ? [`**${rowsOf(refs)[0]!.name}:** ${rowsOf(refs)[0]!.why}`] : rowsOf(refs).map((r) => `- **${r.name}:** ${r.why}`)).join("\n");
const practise = (lab?: string) => (lab ? `\n\n[ল্যাবে নিজে করে দেখো](${E2.path}/lab/${lab})` : "");
const first = (refs: string[]) => ruleOf.get(refs[0]!)!;
/** The reply as Disha says it, with the lesson that teaches the rule as its source. */
export const fromGrammar = (r: GrammarReply, locale: Lang) => ({
  text: localiseLinks(r.text, locale),
  sources: r.from ? [{ title: r.from.name, path: `/${locale}${r.from.path}` }] : undefined,
  suggestions: r.suggestions,
  source: "kb" as const,
});
export const TOPIC_RULES = TOPICS.flatMap((t) => t.rules);
export const TOPIC_LABS = [...new Set(TOPICS.flatMap((t) => t.lab ?? []))];
