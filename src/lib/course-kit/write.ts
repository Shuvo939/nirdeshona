/*
 * Writing in English (letter, e-mail, report, paragraph, composition): a topic of the studio, and what can be checked by rules
 * alone: the parts of the form, length, paragraphs, words used too often, common slips. No AI, no guess about how good the ideas
 * are: that is said openly. Runs in the browser while the learner writes, and on the server when the text is handed in.
 */
import type { Chart } from "@/lib/eng1/chart";
import { numbersIn } from "@/lib/eng1/chart";

import { copied, tells } from "./read-set";

export type WriteKind = "letter" | "email" | "report" | "paragraph" | "composition" | "summary" | "story" | "friend" | "mail" | "graph" | "theme";
export type ParagraphSort = "listing" | "story" | "compare" | "cause";
export type Level3 = "pass" | "good" | "top";
export const LEVELS3: Level3[] = ["pass", "good", "top"];

/** What the page of a topic gets. */
export type WritePaper = {
  kind: WriteKind;
  sort?: ParagraphSort;
  /** What the text is about: a passage to sum up, a story or poem, the beginning of a story. */
  passage?: string[];
  /** The chart to describe. */
  chart?: Chart;
  /** The question, as a paper would put it. */
  ask: string;
  words: [from: number, to: number];
  minutes: number;
  /** To gather ideas: a question in Bangla, with an example of what one may note. */
  ideas: { q: string; eg: string }[];
  /** The parts in order: what each is for. */
  plan: { part: string; say: string }[];
  /** Ways to begin; ___ is the learner's. */
  openers: string[];
  phrases: string[];
  vocab: [word: string, bn: string][];
};
/** What comes after handing in: three answers to the same question, and why each is where it is. */
export type WriteModels = Partial<Record<Level3, { text: string; why: string[] }>>;
export type WriteTopic = { id: string; title: string; level: 1 | 2 | 3; paper: WritePaper; models: WriteModels; /** What a full answer says: looked for on the server only. */ points?: { say: string; any: string[] }[] };

export type CheckId =
  | "date" | "to" | "subject" | "greeting" | "body" | "closing" | "name" | "order"
  | "headline" | "byline" | "facts" | "voice" | "past"
  | "one" | "topic" | "links" | "end" | "title" | "paras"
  | "own" | "points" | "names" | "chart" | "figures" | "compare" | "talk"
  | "length" | "repeat" | "long" | "starts" | "slips";
/** `ok` null: looked at and worth a thought, but not counted as wrong. */
export type Check = { id: CheckId; ok: boolean | null; /** Bits of the text it is about. */ at?: string[]; n?: number };

export const wordsOf = (s: string) => s.match(/[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*/g) ?? [];
export const linesOf = (s: string) => s.replace(/\r/g, "").split("\n").map((l) => l.trim());
const parasOf = (s: string) => s.replace(/\r/g, "").split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
export const sentencesOf = (s: string) => s.replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|No|a\.m|p\.m|e\.g|i\.e)\./gi, "$1").split(/(?<=[.?!]["”’]?)\s+|\n+/).map((x) => x.trim()).filter((x) => /[A-Za-z]/.test(x));

const MONTH = "(?:January|February|March|April|May|June|July|August|September|October|November|December)";
const DATE = new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?,? (?:of )?${MONTH}\\b|\\b${MONTH} \\d{1,2}(?:st|nd|rd|th)?\\b|\\b\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}\\b`, "i");
const GREET = /^(dear\b.{0,40}|(respected )?(sir|madam|sir or madam|sir\/madam|editor))\s*[,:]?$/i;
const CLOSE = /^(yours (faithfully|sincerely|obediently|truly)|(best|kind|warm) regards|regards|with (best )?regards|sincerely|thank you|thanking you)\s*[,.]?$/i;
/** To a friend or at home. */
const HELLO = /^((my )?dear(est)?\b.{1,40}|(hi|hello)\b.{0,30})\s*[,!]?$/i;
const BYE = /^(yours? (ever|loving|loving(ly)?|affectionate(ly)?|sincerely|truly)\b.{0,20}|(with |lots of |much )?love|(your )?(loving|affectionate|ever loving) \w+( \w+)?|your (dear |best )?(friend|brother|sister|son|daughter|cousin)|(with )?(best|warm|all my good) wishes|take care|see you( soon)?|cheers)\s*[,.!]?$/i;
const TITLE_TO = /\b(principal|headmaster|head teacher|headmistress|teacher|manager|editor|chairman|mayor|officer|commissioner|director|secretary|president|engineer|coordinator|librarian)\b/i;

/** Links between sentences, by what they do. */
export const LINKS: Record<"add" | "contrast" | "result" | "cause" | "time" | "example" | "sum", string[]> = {
  add: ["moreover", "besides", "furthermore", "in addition", "also", "firstly", "first of all", "secondly", "thirdly", "another", "again", "next"],
  contrast: ["however", "but", "on the other hand", "whereas", "while", "unlike", "although", "though", "yet", "in contrast", "nevertheless"],
  result: ["therefore", "as a result", "so", "thus", "consequently", "for this reason", "that is why", "hence"],
  cause: ["because", "since", "due to", "because of", "as", "the main reason", "one reason"],
  time: ["then", "after", "before", "when", "suddenly", "at last", "finally", "soon", "later", "meanwhile", "at first", "one day", "in the evening", "in the morning"],
  example: ["for example", "for instance", "such as"],
  sum: ["in short", "in conclusion", "to conclude", "to sum up", "finally", "in brief", "above all", "all in all"],
};
export const linksIn = (text: string, groups: (keyof typeof LINKS)[] = Object.keys(LINKS) as (keyof typeof LINKS)[]) => {
  const t = ` ${text.toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ")} `;
  return [...new Set(groups.flatMap((g) => LINKS[g]))].filter((w) => t.includes(` ${w} `));
};
const SORT_LINKS: Record<ParagraphSort, (keyof typeof LINKS)[]> = { listing: ["add"], story: ["time"], compare: ["contrast"], cause: ["cause", "result"] };

/** Spellings that are often wrong, and what is meant. */
const SPELL: Record<string, string> = {
  greatful: "grateful", greatfully: "gratefully", faithfull: "faithful",
  recieve: "receive", recieved: "received", beleive: "believe", freind: "friend", freinds: "friends", seperate: "separate", goverment: "government", enviroment: "environment", enviromental: "environmental", libary: "library", collage: "college", principle: "principal",
  neccessary: "necessary", necesary: "necessary", tommorow: "tomorrow", tomorow: "tomorrow", begining: "beginning", untill: "until", truely: "truly", faithfuly: "faithfully", sincerly: "sincerely", obidiently: "obediently", grammer: "grammar", studing: "studying", writting: "writing",
  comming: "coming", occured: "occurred", occurence: "occurrence", buisness: "business", diffrent: "different", intresting: "interesting", knowlege: "knowledge", knowladge: "knowledge", benifit: "benefit", benifits: "benefits", succesful: "successful", sucess: "success",
  definately: "definitely", wich: "which", teh: "the", alot: "a lot", accomodation: "accommodation", acheive: "achieve", adress: "address", calender: "calendar", cemetary: "cemetery", commitee: "committee", developement: "development", dissapoint: "disappoint", embarass: "embarrass",
  excercise: "exercise", familar: "familiar", foriegn: "foreign", garantee: "guarantee", happend: "happened", immediatly: "immediately", independant: "independent", maintainance: "maintenance", noticable: "noticeable", oppertunity: "opportunity", opportunites: "opportunities", polution: "pollution",
  posible: "possible", prefered: "preferred", proffesor: "professor", publically: "publicly", realy: "really", reccomend: "recommend", resturant: "restaurant", sentance: "sentence", similer: "similar", speach: "speech", studens: "students", suprise: "surprise", techer: "teacher", therfore: "therefore",
  usefull: "useful", vehical: "vehicle", vehicals: "vehicles", villege: "village", wether: "whether", wonderfull: "wonderful", becouse: "because", becuase: "because", peoples: "people", informations: "information", advices: "advice", furnitures: "furniture", equipments: "equipment", homeworks: "homework",
};
/** Common slips of grammar: what is found, and what to write. Only patterns that are wrong nearly every time. */
const SLIPS: [RegExp, string][] = [
  [/\bdiscuss(?:ed|es|ing)? about\b/gi, "discuss (about ছাড়া)"],
  [/\b(?:am|is|are) agree\b/gi, "agree"],
  [/\bdid not (?:went|came|saw|took|gave|had|did|was|got|found|made)\b|\bdidn['’]t (?:went|came|saw|took|gave|had|was|got|found|made)\b/gi, "did not + base form"],
  [/\b(?:can|could|will|would|should|must|may|might) (?:went|came|goes|comes|has|is|are|was|were|does|made|took)\b/gi, "modal + base form"],
  [/\bcan able to\b/gi, "can / is able to"],
  [/\bmore (?:better|easier|bigger|faster|stronger|cheaper|happier)\b/gi, "more ছাড়া: better, easier"],
  [/\bdespite of\b/gi, "despite / in spite of"],
  [/\baccording to me\b/gi, "in my opinion"],
  [/\breturn(?:ed)? back\b/gi, "return"],
  [/\bcope up with\b/gi, "cope with"],
  [/\bone of the (?!most|best|worst|biggest|largest|main|few|many|major|great|oldest|finest|busiest|richest|poorest)[a-z]*[^s\W](?= (?:is|was|in|of|that)\b)/gi, "one of the + plural noun"],
  [/\b(?:he|she|it) (?:do|have|go|want|need|like|make|take)\b(?! not)/g, "he / she / it-এর পরে verb-এ s"],
  [/\b(?:they|we|you) (?:is|was|has|does)\b/gi, "they / we / you + are, were, have, do"],
  [/\ba (?:hour|honest|umbrella|apple|egg|idea|important|old|early|easy|examination|exam|accident|email|e-mail|English|interesting|excellent)\b/g, "an"],
  [/\ban (?:university|useful|one|union|uniform|European|unique|year)\b/gi, "a"],
  [/\byour['’]s (?:faithfully|sincerely|obediently)\b/gi, "Yours … (’ ছাড়া)"],
  [/\bmarried with\b/gi, "married to"],
  [/\brequest(?:ed|ing)? (?:you |him |her |them )?for (?:repair|give|provide|set|open|allow|increase)\b/gi, "request … to + verb"],
  [/\b(?:in|by) behalf of\b/gi, "on behalf of"],
  [/\bkindly please\b/gi, "kindly বা please, একটি"],
  [/\blook(?:ing)? forward to (?:hear|see|receive|meet|get)\b/gi, "look forward to + verb-ing"],
  [/\b(?:for|about) (?:set up|increase|establish|provide|repair) (?:the|a|an)\b/gi, "for + verb-ing"],
  [/\bsince (?:two|three|four|five|six|seven|many|several|a few|\d+) (?:days|weeks|months|years|hours)\b/gi, "for + সময়ের দৈর্ঘ্য"],
  [/\bin the last (?:Monday|Friday|Sunday|week|month|year)\b(?! of)/gi, "last week (in the ছাড়া)"],
];
/** Slips found: what was written, what is meant. */
export function slipsIn(text: string): { at: string; say: string }[] {
  const out: { at: string; say: string }[] = [];
  for (const w of new Set(wordsOf(text))) {
    const right = SPELL[w.toLowerCase()];
    // "collage" and "principle" are words too: only where the school is meant.
    if (!right || (w.toLowerCase() === "principle" && !/\bThe Principle\b|\bprinciple of (?:our|the) (?:college|school)/.test(text)) || (w.toLowerCase() === "collage" && !/\b(?:our|my|the) collage\b/i.test(text))) continue;
    out.push({ at: w, say: right });
  }
  for (const [re, say] of SLIPS) for (const m of text.match(re) ?? []) out.push({ at: m, say });
  for (const m of text.match(/(?:^|[\s"“(])i(?=[\s'’,.])/gm) ?? []) if (m.trim()) out.push({ at: "i", say: "I" });
  if (text.includes("___")) out.push({ at: "___", say: "ফাঁকটি পূরণ করো" });
  for (const s of sentencesOf(text)) if (/^[a-z]/.test(s) && !/@|:\/\//.test(s) && !/[?!]["”’]\s+$/.test(text.slice(0, Math.max(0, text.indexOf(s))))) out.push({ at: s.split(/\s+/).slice(0, 3).join(" "), say: "Capital letter-এ শুরু" });
  for (const m of text.match(/\b(\w+) \1\b/gi) ?? []) if (!/^(had|that) /i.test(m)) out.push({ at: m, say: "একই শব্দ দুবার" });
  return out.filter((x, i) => out.findIndex((y) => y.at === x.at && y.say === x.say) === i).slice(0, 12);
}

const COMMON = new Set("the a an and or but of to in on at for from by with as is are was were be been being am have has had do does did will would shall should can could may might must not no it its he she they we you i me my our your his her their them us him this that these those there here who which what when where why how all also so if than then very more most some any many much one two three first out up down into over about after before because sir madam dear yours faithfully said say".split(" "));
/** Words that come far too often for the length of the text. */
export function repeatsIn(text: string, given = ""): { w: string; n: number }[] {
  const own = new Set(wordsOf(given.toLowerCase()).map((w) => w.replace(/s$/, "")));
  const n = new Map<string, number>();
  const all = wordsOf(text.toLowerCase());
  for (const w of all) {
    const k = w.replace(/s$/, "");
    if (w.length > 3 && !COMMON.has(w) && !own.has(k)) n.set(k, (n.get(k) ?? 0) + 1);
  }
  return [...n].filter(([, c]) => c >= Math.max(5, Math.ceil(all.length * 0.03))).sort((a, b) => b[1] - a[1]).map(([w, c]) => ({ w, n: c }));
}

/** The body of a letter or e-mail: between the greeting and the closing. To a friend both are of another kind. */
function parts(text: string, friend = false) {
  const lines = linesOf(text);
  const greet = lines.findIndex((l) => (friend ? HELLO : GREET).test(l));
  let close = -1;
  for (let i = lines.length - 1; i > Math.max(greet, 0); i--)
    if (friend ? BYE.test(lines[i]) : /^(yours|(best |kind |warm )?regards|with (best )?regards|sincerely)\b/i.test(lines[i]) && CLOSE.test(lines[i])) {
      close = i;
      break;
    }
  return { lines, greet, close, body: lines.slice(greet + 1, close < 0 ? undefined : close).filter(Boolean) };
}

/** Numbers a description may give: those of the chart, its names (years), and what comes of two of them. */
function unknownNumbers(c: Chart, text: string) {
  const v = c.series.flatMap((s) => s.values);
  const ok = new Set([...v, ...c.x.flatMap(numbersIn), ...numbersIn(c.title), ...numbersIn(c.label ?? ""), 100]);
  const years = c.x.flatMap(numbersIn);
  for (const list of [v, years]) for (const a of list) for (const b of list) ok.add(Math.abs(a - b)), list === v && ok.add(a + b);
  // Some of one row added together ("gas, oil and coal give 82%"), and what each column comes to.
  for (const s of c.series) for (let m = 1; s.values.length <= 8 && m < 1 << s.values.length; m++) ok.add(s.values.reduce((a, x, i) => a + (m & (1 << i) ? x : 0), 0));
  if (c.series.length > 1) c.x.forEach((_, i) => ok.add(c.series.reduce((a, s) => a + s.values[i], 0)));
  const near = (n: number) => [...ok].some((x) => Math.abs(x - n) < 0.051 || (x % 1 !== 0 && Math.round(x) === n));
  return [...new Set(numbersIn(text).filter((n) => !near(n) && n > c.x.length))];
}
const PAST = /\b(was|were|had|said|told|took|began|came|went|saw|ran|gave|found|felt|got|left|knew|thought|could|did|stood|sat|fell|heard|put|held|kept|broke|brought|caught|made|met|rose|sent|shook|spoke|threw|woke|wrote|ate|lay|hung|grew|flew|drew|drove|dug|bent|bit|beat|sang|rang|read|swept|tore|wore|won|lost|paid|sold|bought|built|taught|slept|\w{3,}ed)\b/gi;
const STORY_TIME = /\b(then|after|before|when|while|until|till|as soon as|suddenly|at last|finally|soon|later|meanwhile|at first|first|next|now|once|at once|one day|one evening|that evening|that night|that day|this time|for a while|just then|since then|from that day|in the evening|in the morning|at night|at noon|at dawn|by dawn|by now|the next (?:day|morning|evening))\b/gi;
const COMPARE = /\b(more|less|fewer|higher|lower|larger|smaller|greater|highest|lowest|largest|smallest|most|least|than|while|whereas|compared|twice|double[ds]?|half|equals?|equally|same|times|as (?:many|much))\b/gi;

/** Everything that rules can say of a text, in the order a reader meets it. Empty text: nothing is said. */
export function checkWriting(p: Pick<WritePaper, "kind" | "sort" | "words" | "ask" | "passage" | "chart">, text: string): Check[] {
  if (wordsOf(text).length < 5) return [];
  const out: Check[] = [];
  const add = (id: CheckId, ok: boolean | null, more: Omit<Check, "id" | "ok"> = {}) => out.push({ id, ok, ...more });
  let prose = text;
  if (p.kind === "letter" || p.kind === "email") {
    const { lines, greet, close, body } = parts(text);
    const head = lines.slice(0, greet < 0 ? 8 : greet);
    const subject = lines.findIndex((l) => /^sub(ject)?\s*[:.]\s*\S/i.test(l));
    const to = p.kind === "email" ? head.findIndex((l) => /^to\s*:\s*\S/i.test(l)) : head.findIndex((l) => TITLE_TO.test(l) && !/^sub/i.test(l));
    if (p.kind === "letter") add("date", head.some((l) => DATE.test(l)));
    add("to", to >= 0);
    add("subject", subject < 0 ? false : wordsOf(lines[subject]).length - 1 <= 14 ? true : null, subject < 0 ? {} : { n: wordsOf(lines[subject]).length - 1 });
    add("greeting", greet >= 0 && /[,:]$/.test(lines[greet]));
    add("body", body.length >= 2, { n: body.length });
    add("closing", close >= 0 && /^[A-Z]\w+( [a-z]+)*,$/.test(lines[close]), close < 0 ? {} : { at: [lines[close]] });
    // A closing with a slip in it ("Yours faithfuly") still has the name under it.
    const bye = close >= 0 ? close : lines.findLastIndex((l, i) => i > greet && /^(yours?|your’?'?s|best|kind|regards?)\b/i.test(l) && wordsOf(l).length <= 3);
    add("name", bye >= 0 && lines.slice(bye + 1).some((l) => /[A-Za-z]/.test(l)));
    const seq = [to, subject, greet, close].filter((x) => x >= 0);
    if (seq.length > 2) add("order", seq.every((x, i) => !i || x > seq[i - 1]));
    prose = body.join("\n");
  } else if (p.kind === "friend" || p.kind === "mail") {
    const { lines, greet, close, body } = parts(text, true);
    const head = lines.slice(0, greet < 0 ? 6 : greet);
    const at = (re: RegExp) => head.findIndex((l) => re.test(l));
    const [to, subject] = [at(/^to\s*:\s*\S/i), at(/^sub(ject)?\s*[:.]\s*\S/i)];
    if (p.kind === "friend") add("date", head.some((l) => DATE.test(l)));
    else add("to", to >= 0), add("subject", subject >= 0);
    add("greeting", greet >= 0 && /[,!]$/.test(lines[greet]));
    add("body", body.length >= 2, { n: body.length });
    add("closing", close >= 0, {});
    add("name", close >= 0 && lines.slice(close + 1).some((l) => /[A-Za-z]/.test(l)));
    prose = body.join("\n");
  } else if (p.kind === "summary" || p.kind === "theme") {
    const ps = parasOf(text);
    add("one", ps.length === 1, { n: ps.length });
    prose = ps.join("\n");
    const from = (p.passage ?? []).join(" ");
    const run = copied(prose, from);
    add("own", run.split(" ").length < 8, run.split(" ").length < 8 ? {} : { at: [`“${run}”`] });
    if (p.kind === "theme") {
      // The people of the story: names inside its sentences, and the nouns given with "a".
      const names = [...new Set(from.match(/(?<=[a-z,;]["”]? )[A-Z][a-z]{2,}\b/g) ?? [])].filter((w) => !/^(God|Bangladesh|English|Bangla|Bengali)$/.test(w));
      const used = names.filter((w) => new RegExp(`\\b${w}\\b`).test(prose));
      add("names", used.length === 0, { at: used });
    }
  } else if (p.kind === "story") {
    const ps = parasOf(text);
    const titled = ps.length > 1 && wordsOf(ps[0]).length <= 10 && !/[.?!”"]$/.test(ps[0]);
    prose = (titled ? ps.slice(1) : ps).join("\n");
    // What people say may be in any tense; a line of the teller's own ("Kindness has no size.") may be in the present.
    const outside = prose.replace(/"[^"]*"/g, " ").replace(/“[^”]*”/g, " ");
    const told = sentencesOf(outside).length;
    add("past", (outside.match(PAST) ?? []).length >= Math.max(3, told / 2) && (outside.match(/\b(is|are|goes|comes|says|sees|has)\b/g) ?? []).length <= Math.max(2, told / 8));
    const then = [...new Set((prose.match(STORY_TIME) ?? []).map((w) => w.toLowerCase()))];
    add("links", then.length >= 2, { at: then });
    add("talk", /["“][^"”]{2,}["”]/.test(prose) ? true : null);
    add("end", /[.!?]["”]?$/.test(prose));
  } else if (p.kind === "graph" && p.chart) {
    const ps = parasOf(text);
    prose = ps.join("\n");
    add("chart", /\b(graph|chart|table|diagram|figure)\b/i.test(sentencesOf(prose)[0] ?? "") && /\b(shows?|presents?|illustrates?|gives?|describes?|depicts?|compares?|displays?)\b/i.test(sentencesOf(prose)[0] ?? ""));
    const wrong = unknownNumbers(p.chart, prose);
    const given = new Set(numbersIn(prose).filter((n) => p.chart!.series.some((s) => s.values.includes(n))));
    add("figures", !wrong.length && given.size >= Math.min(4, new Set(p.chart.series.flatMap((s) => s.values)).size), { at: wrong.map(String), n: given.size });
    add("compare", new Set((prose.match(COMPARE) ?? []).map((w) => w.toLowerCase())).size >= 2);
    const mine = prose.match(/\b(I|my|we should|should)\b/g) ?? [];
    add("voice", mine.length === 0, { at: [...new Set(mine)] });
    add("end", linksIn(sentencesOf(prose).at(-1) ?? "", ["sum", "result"]).length > 0 || /\b(overall|clear|evident|seen)\b/i.test(sentencesOf(prose).at(-1) ?? "") || null);
  } else if (p.kind === "report") {
    const ps = parasOf(text);
    const head = ps[0] ?? "";
    add("headline", wordsOf(head).length <= 14 && !/[.]$/.test(head) && ps.length > 1);
    const by = ps.slice(1, 3).find((l) => /^(by |a staff|staff |our |from (our|a)|.{0,40}\b(reporter|correspondent)\b)/i.test(l) && wordsOf(l).length <= 12);
    add("byline", !!by);
    const rest = ps.slice(1).filter((l) => l !== by);
    prose = rest.join("\n");
    const lead = rest[0] ?? "";
    add("facts", DATE.test(rest.slice(0, 2).join(" ")) || /\b(yesterday|today|last (night|week|month|\w+day)|on (Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day)\b/i.test(lead));
    const outside = prose.replace(/["“][^"”]*["”]/g, " ");
    const mine = outside.match(/\b(I|my|me)\b/g) ?? [];
    add("voice", mine.length === 0, { at: [...new Set(mine)] });
    add("past", (outside.match(/\b(was|were|had|said|told|took|began|came|went|\w{3,}ed)\b/gi) ?? []).length >= Math.max(3, sentencesOf(outside).length / 2));
    add("body", rest.length >= 2, { n: rest.length });
  } else {
    const ps = parasOf(text);
    const titled = ps.length > 1 && wordsOf(ps[0]).length <= 10 && !/[.?!]$/.test(ps[0]);
    const body = titled ? ps.slice(1) : ps;
    prose = body.join("\n");
    if (p.kind === "paragraph") {
      add("one", body.length === 1, { n: body.length });
      const first = wordsOf(sentencesOf(body[0] ?? "")[0] ?? "").length;
      add("topic", first >= 5 && first <= 28, { n: first });
      const found = linksIn(prose, SORT_LINKS[p.sort ?? "listing"]);
      add("links", found.length >= 2, { at: found });
    } else {
      add("title", titled);
      add("paras", body.length >= 4, { n: body.length });
      const found = linksIn(prose);
      add("links", found.length >= 5, { at: found });
    }
    const last = sentencesOf(body.at(-1) ?? "");
    add("end", p.kind === "composition" ? linksIn(body.at(-1) ?? "", ["sum", "result"]).length > 0 || null : wordsOf(last.at(-1) ?? "").length >= 5);
  }
  const n = wordsOf(prose).length;
  add("length", n >= p.words[0] && n <= Math.round(p.words[1] * 1.15), { n });
  const twice = repeatsIn(prose, [p.ask, ...(p.passage ?? []), p.chart?.title ?? "", ...(p.chart?.x ?? []), ...(p.chart?.series.map((x) => x.name) ?? [])].join(" "));
  add("repeat", twice.length ? null : true, { at: twice.map((x) => `${x.w} (${x.n})`) });
  const all = sentencesOf(prose);
  const long = all.filter((s) => wordsOf(s).length > 32);
  add("long", long.length ? null : true, { at: long.map((s) => `${s.split(/\s+/).slice(0, 5).join(" ")}…`) });
  const start = all.map((s) => (wordsOf(s)[0] ?? "").toLowerCase());
  const same = start.filter((w, i) => w && w === start[i + 1] && w === start[i + 2]);
  add("starts", same.length ? null : true, { at: [...new Set(same)] });
  // A story goes on from the words of the question, so it may begin in the middle of a sentence.
  const slips = slipsIn(p.kind === "story" ? prose.replace(/^[a-z]/, (x) => x.toUpperCase()) : text);
  add("slips", slips.length === 0, { at: slips.map((s) => `${s.at} → ${s.say}`) });
  return out;
}
/** What counts: every check that is right or wrong; the ones to think about are not counted. */
export const checkScore = (c: Check[]) => ({ right: c.filter((x) => x.ok === true).length, total: c.filter((x) => x.ok !== null).length });

/** Marks a text handed in, by the same rules, and gives the three answers. */
export function markWriting(t: WriteTopic, given: string[]) {
  const text = given.join("");
  const checks = checkWriting(t.paper, text);
  // What the answer should say. Words are looked for, not meaning: one missing is only worth a thought.
  if (checks.length && t.points?.length) {
    const out = t.points.filter((p) => !tells(text, p.any)).map((p) => p.say);
    checks.unshift({ id: "points", ok: !out.length || (out.length === 1 ? null : false), at: out, n: t.points.length - out.length });
  }
  return { ...checkScore(checks), checks, models: t.models };
}
export type WriteResult = ReturnType<typeof markWriting>;
