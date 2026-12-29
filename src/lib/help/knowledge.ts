/*
 * Disha's general-knowledge lookup over knowledge-data.ts: no database, no network, no AI.
 * See that file for the key syntax. Pure: tested in knowledge.test.ts.
 */

import type { Lang } from "./agent-core";
import { KNOWLEDGE, type KnowledgeRow } from "./knowledge-data";
import { ABBREVIATIONS, CAPITALS, DISTRICTS, ELEMENTS, INVENTIONS, OPPOSITES } from "./knowledge-tables";
import { asksFor, readQuestion, toAscii, stemWord } from "./same";
import { clean } from "./talk";

type Entry = { id: string; groups: RegExp[]; overview: boolean; bn: string; en?: string };

const DIV_EN: Record<string, string> = { ঢাকা: "Dhaka", চট্টগ্রাম: "Chattogram", রাজশাহী: "Rajshahi", খুলনা: "Khulna", বরিশাল: "Barishal", সিলেট: "Sylhet", রংপুর: "Rangpur", ময়মনসিংহ: "Mymensingh" };
const plain = (s: string) => s.replace(/\s*\(.*\)$/, "");
const title = (s: string) => s.split("|")[0].replace(/\\b|\?|'/g, "").replace(/\b\w/g, (c) => c.toUpperCase());

/** Rows made from the fact tables (knowledge-tables.ts). */
function tableRows(): KnowledgeRow[] {
  const rows: KnowledgeRow[] = [];
  for (const [bn, en, div] of DISTRICTS)
    rows.push([`district_${en.split("|")[0]}`, `${bn}|${en}; বিভাগ|division|কোথায়|অবস্থিত|where`, `${bn} জেলা ${div} বিভাগে।`, `${title(en)} district is in ${DIV_EN[div]} division.`]);
  for (const div of Object.keys(DIV_EN)) {
    const list = DISTRICTS.filter((d) => d[2] === div);
    rows.push([`division_${DIV_EN[div]}`, `${div}|${DIV_EN[div].toLowerCase()}; বিভাগ|division; জেলা|district`, `${div} বিভাগে জেলা ${list.length.toLocaleString("bn-BD")}টি: ${list.map((d) => d[0]).join(", ")}।`, `${DIV_EN[div]} division has ${list.length} districts: ${list.map((d) => title(d[1])).join(", ")}.`]);
  }
  for (const [bn, en, capBn, capEn] of CAPITALS)
    rows.push([`capital_${en.split("|")[0]}`, `${bn}|${en}; রাজধানী|capital`, `${bn}-এর রাজধানী ${capBn}।`, `The capital of ${title(en)} is ${capEn}.`]);
  for (const [n, sym, bn, en] of ELEMENTS)
    rows.push([`element_${sym}`, `${plain(bn)}|${en}|\\b${sym.toLowerCase()}\\b মৌল; প্রতীক|সংকেত|symbol|পারমাণবিক সংখ্যা|atomic number`, `${bn}: প্রতীক ${sym}, পারমাণবিক সংখ্যা ${n.toLocaleString("bn-BD")}।`, `${title(en)}: symbol ${sym}, atomic number ${n}.`]);
  for (const [id, bnKeys, enKeys, bn, en] of INVENTIONS)
    rows.push([`invention_${id}`, `${bnKeys}|${enKeys}; আবিষ্কার|উদ্ভাবন|জনক|কে|কবে|invent|discover|who|father`, bn, en]);
  for (const [bnKeys, enKeys, bn, en] of ABBREVIATIONS)
    rows.push([`abbr_${enKeys.replace(/[^a-z]/g, "").slice(0, 12)}`, `${bnKeys}|${enKeys}; পূর্ণরূপ|পূর্ণ রূপ|মানে|কী|কি|full form|stand|meaning|what|কাজ`, bn, en]);
  OPPOSITES.forEach(([a, b], i) => {
    rows.push([`opp_${i}`, `${a}; বিপরীত|উল্টো|opposite`, `"${a}"-এর বিপরীত শব্দ "${b}"।`]);
    rows.push([`opp_${i}r`, `${b}; বিপরীত|উল্টো|opposite`, `"${b}"-এর বিপরীত শব্দ "${a}"।`]);
  });
  return rows;
}

let compiled: Entry[] | null = null;
function entries(): Entry[] {
  if (compiled) return compiled;
  compiled = [...KNOWLEDGE, ...tableRows()].map(([id, keys, bn, en]) => {
    const overview = keys.trimStart().startsWith("*");
    const groups = keys
      .replace(/^\s*\*/, "")
      .split(";")
      .map((g) => g.trim())
      .filter(Boolean)
      .map((g) => new RegExp(g, "iu"));
    return { id, groups, overview, bn, en };
  });
  return compiled;
}

/** Words that only ask for something ("tell me about…"), so "বাংলাদেশ সম্পর্কে বলো" is an overview question. */
const ABOUT = new Set(
  "সম্পর্কে নিয়ে বিষয়ে বলো বলুন বলেন বল বলতো বলো তো জানাও জানান জানতে চাই কী কি কিছু তথ্য দাও দিন একটু আমাকে আমায় সংক্ষেপে বিস্তারিত ব্যাখ্যা করো কর করুন পরিচিতি পরিচয় কেমন জানো জানেন জানিস এর আর ও তো দিশা ভাই আপু plz please about tell me what is are the a an explain info information on of describe know you do".split(" "),
);

function isOverviewAsk(text: string, matched: RegExpExecArray): boolean {
  const rest = (text.slice(0, matched.index) + " " + text.slice(matched.index + matched[0].length)).trim();
  if (!rest) return true;
  // Leftover case endings of the matched word ("বাংলাদেশের" → "ের") and short bits don't count.
  return rest.split(" ").every((w) => !w || w.length <= 2 || /^[\u09BE-\u09D7্ের]+/.test(w) || ABOUT.has(w));
}

/** Only the short form itself is asked about: nothing else of substance is left in the question. */
function shortFormAsk(text: string, e: Entry): boolean {
  let rest = text;
  for (const re of e.groups) rest = rest.replace(new RegExp(re.source, "giu"), " ");
  return rest.trim().split(/\s+/).every((w) => w.length <= 2 || /^[\u09BE-\u09D7্ের]+/.test(w) || ABOUT.has(w) || /^(পূর্ণ|রূপ|বোঝায়|বুঝায়|full|form|stands?|for|mean|does)$/.test(w));
}

/** Words around a question that change nothing about it. */
const EXTRA = new Set("পর্বত শৃঙ্গ সহজ পারে পারি একদম খুব মূল বাংলা ইংরেজি প্রধান সবচেয়ে মোট সাল সালে নাম নামে দেশ দেশের আন্দোলন যুদ্ধ হতে হয় হয়েছিল ছিল ছিলো how সূত্র উপায় কৌশল পড়া পড়াশোনা formula theorem law work works take effect remember study studying উঁচু বড় simple words main please easy great most".split(" ").flatMap((w) => [w, stemWord(w.normalize("NFC"))]));

/**
 * A row is found by its words alone, so what is left of the question decides whether it is this very
 * question: "why", "the difference" or a sum with its numbers needs more than a definition or a formula.
 */
function wholeAsk(text: string, message: string, lang: Lang, e: Entry): boolean {
  if (e.overview || e.id.startsWith("abbr_")) return true;
  const { kind, sums, not } = readQuestion(message, lang);
  let rest = text;
  let taken = "";
  for (const re of e.groups) rest = rest.replace(new RegExp(`(?:${re.source})[\\p{L}\\p{M}]*`, "giu"), (m) => ((taken += ` ${m}`), " "));
  const digits = (s: string) => (toAscii(s).match(/\d+/g) ?? []).length;
  if (sums.filter((x) => /\d/.test(x)).length >= 2 && digits(taken) === 0) return false;
  if (not) return false;
  const keys = e.groups.map((g) => g.source).join(" ").replace(/[|()?\\]/g, " ");
  // "The difference between speed and velocity": an answer that tells both of them apart is one.
  const both = kind === "diff" && /পার্থক্য|তফাত|differ|vs|;|—|\n/i.test(lang === "en" ? (e.en ?? "") : e.bn) && readQuestion(text, lang).core.filter((w) => w.length > 2).length === 2 && readQuestion(text, lang).core.every((w) => clean(lang === "en" ? (e.en ?? "") : e.bn).includes(w));
  if (!both && ["why", "diff", "bad", "example"].includes(kind) && !(kind === "example" && /যেমন|উদাহরণ|for example|such as|e\.g\./i.test(lang === "en" ? (e.en ?? "") : e.bn)) && !asksFor(kind, taken) && !asksFor(kind, keys) && !asksFor(kind, lang === "en" ? (e.en ?? "") : e.bn)) return false;
  // Whatever else was named must be in the answer too: an "electrochemical cell" isn't a cell of the body.
  const answer = clean(lang === "en" ? (e.en ?? "") : e.bn);
  return readQuestion(rest, lang).core.every((w) => w.length <= 2 || ABOUT.has(w) || EXTRA.has(w) || answer.includes(w));
}

export type KnowledgeHit = { id: string; text: string };

/** The best entry for this question, or null. Most groups wins; then the longest match. */
export function knowledgeAnswer(message: string, lang: Lang): KnowledgeHit | null {
  const text = clean(message);
  if (!text) return null;
  let best: { e: Entry; score: number } | null = null;
  for (const e of entries()) {
    if (lang === "en" && !e.en) continue;
    let len = 0;
    let ok = true;
    for (const re of e.groups) {
      const m = re.exec(text);
      if (!m) {
        ok = false;
        break;
      }
      if (e.overview && !isOverviewAsk(text, m)) {
        ok = false;
        break;
      }
      len += m[0].length;
    }
    // "বিসিএস প্রিলির সিলেবাস কী" is not asking what BCS stands for.
    if (ok && e.id.startsWith("abbr_") && !shortFormAsk(text, e)) ok = false;
    if (ok) ok = wholeAsk(text, message, lang, e);
    if (!ok) continue;
    const score = e.groups.length * 1000 + len;
    if (!best || score > best.score) best = { e, score };
  }
  if (!best) return null;
  return { id: best.e.id, text: lang === "en" ? best.e.en! : best.e.bn };
}

/** How many answers Disha knows without AI (tests and docs). */
export function knowledgeSize(): number {
  return entries().length;
}
