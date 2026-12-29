/*
 * The quotes of the site, in batches of about a hundred (quotes/batch-N.json, quotes/drafts-N.json).
 * Each one is popular first (seen as a quote on three or more Bengali sites, counted over three million pages) and
 * then looked up in the source itself: those go live. Popular ones without a proved source wait as drafts.
 * A batch goes in once; what staff change, archive or bin afterwards is never written again.
 */
import { createHash } from "node:crypto";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import * as s from "../../src/lib/db/schema";
import { textKey } from "../../src/lib/quotes/text-key";
import batch1 from "./quotes/batch-1.json";
import batch2 from "./quotes/batch-2.json";
import batch3 from "./quotes/batch-3.json";
import batch4 from "./quotes/batch-4.json";
import batch5 from "./quotes/batch-5.json";
import batch6 from "./quotes/batch-6.json";
import batch7 from "./quotes/batch-7.json";
import drafts1 from "./quotes/drafts-1.json";
import drafts2 from "./quotes/drafts-2.json";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DB = PgDatabase<PgQueryResultHKT, any, any>;
export type BatchQuote = {
  text: string;
  author: string;
  source: string;
  locale: string;
  category: string;
  tags: string[];
  /** The page the words were read on; empty while the source is not proved. */
  url: string;
  /** On how many sites it was seen as a quote, and three of them. */
  n: number;
  places: string[];
  state?: string;
  /** Why it waits as a draft. */
  note?: string;
  original?: string;
  translator?: string;
  context?: string;
  meaning?: string;
};
export const BATCHES: Record<string, BatchQuote[]> = { "batch 1": batch1, "batch 2": batch2, "batch 3": batch3, "batch 4": batch4, "drafts 1": drafts1, "batch 5": batch5, "batch 6": batch6, "batch 7": batch7, "drafts 2": drafts2 };

const CHECKED_ON = new Date("2026-12-28T00:00:00Z");

/** The same quote always gets the same id, so a second run finds the first one's rows. */
export function quoteSeedId(q: { text: string; author: string }) {
  const h = createHash("sha256").update(`${textKey(q.author)}|${textKey(q.text)}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** What staff read under a quote: why it is doubtful, and where people use it. */
export const staffNoteOf = (q: BatchQuote) => [q.note, `Used as a quote on ${q.n} sites, for example ${q.places.join(" ")}`].filter(Boolean).join(" — ");

export async function seedQuoteBatches(db: DB) {
  const cats = new Map((await db.select({ id: s.categories.id, slug: s.categories.slug }).from(s.categories).innerJoin(s.sections, eq(s.sections.id, s.categories.sectionId)).where(eq(s.sections.slug, "quotes"))).map((c) => [c.slug, c.id]));
  const have = new Set((await db.select({ text: s.quotes.text }).from(s.quotes)).map((q) => textKey(q.text)));
  for (const [name, list] of Object.entries(BATCHES)) {
    const [done] = await db.select({ id: s.quotes.id }).from(s.quotes).where(inArray(s.quotes.id, list.map(quoteSeedId))).limit(1);
    if (done) continue;
    const rows = list.flatMap((q) => {
      if (have.has(textKey(q.text))) return [];
      const proved = q.state !== "unsure";
      return [{
        id: quoteSeedId(q), categoryId: cats.get(q.category) ?? null, locale: q.locale, text: q.text, author: q.author, source: q.source || null, tags: q.tags,
        translator: q.translator ?? null, original: q.original ?? null, context: q.context ?? null, meaning: q.meaning ?? null, staffNote: staffNoteOf(q),
        ...(proved ? { sourceState: "checked" as const, checkedUrl: q.url, checkedAt: CHECKED_ON, status: "published" as const } : { sourceState: "unsure" as const, status: "draft" as const }),
      }];
    });
    const added = rows.length ? await db.insert(s.quotes).values(rows).onConflictDoNothing().returning({ id: s.quotes.id }) : [];
    console.log(`✓ quotes, ${name}: ${added.length} new`);
  }
}

const WS = "https://bn.wikisource.org/wiki/";
const PG = "https://www.gutenberg.org/ebooks/";
/** The first quotes of the site, found in the source itself afterwards. */
const FOUND: { text: string; source: string; url: string }[] = [
  { text: "আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।", source: "গীতবিতান, স্বদেশ ১", url: `${WS}গীতবিতান/স্বদেশ/১` },
  { text: "আমরা সবাই রাজা আমাদের এই রাজার রাজত্বে।", source: "গীতবিতান, স্বদেশ ১০", url: `${WS}গীতবিতান/স্বদেশ/১০` },
  { text: "বল বীর — বল উন্নত মম শির!", source: "অগ্নি-বীণা, “বিদ্রোহী”", url: `${WS}অগ্নি-বীণা/বিদ্রোহী` },
  { text: "সব লোকে কয় লালন কী জাত সংসারে।", source: "লালন-গীতিকা", url: `${WS}পাতা:লালন-গীতিকা.djvu/৭৬` },
  { text: "গাহি সাম্যের গান — মানুষের চেয়ে বড় কিছু নাই, নহে কিছু মহীয়ান।", source: "সাম্যবাদী, “মানুষ”", url: "https://www.bangla-kobita.com/kazinazrulislam/manush/" },
  { text: "আবার আসিব ফিরে ধানসিড়িটির তীরে — এই বাংলায়।", source: "রূপসী বাংলা", url: `${WS}রূপসী_বাংলা/১৪` },
  { text: "এ বিশ্বকে এ শিশুর বাসযোগ্য করে যাব আমি — নবজাতকের কাছে এ আমার দৃঢ় অঙ্গীকার।", source: "ছাড়পত্র", url: `${WS}সুকান্ত_সমগ্র/ছাড়পত্র/ছাড়পত্র` },
  { text: "হে বঙ্গ, ভাণ্ডারে তব বিবিধ রতন।", source: "চতুর্দ্দশপদী-কবিতাবলি, “বঙ্গভাষা”", url: `${WS}চতুর্দ্দশপদী-কবিতাবলি/বঙ্গভাষা` },
  { text: "The unexamined life is not worth living.", source: "Plato, Apology", url: `${PG}1656` },
  { text: "I think, therefore I am.", source: "Discourse on the Method, Part IV", url: `${PG}59` },
  { text: "Where the mind is without fear and the head is held high.", source: "Gitanjali, 35", url: `${PG}7164` },
  { text: "Imagination is more important than knowledge.", source: "The Saturday Evening Post, 26 October 1929", url: "https://quoteinvestigator.com/2013/01/01/einstein-imagination/" },
];
/** The ones still in doubt, and why: for staff (Admin → Quotes → Sources), never shown to readers. */
const DOUBT: Record<string, string> = {
  "মোদের গরব, মোদের আশা, আ মরি বাংলা ভাষা!": "The song is his, but no page with the printed text was found. Look it up in গীতিগুঞ্জ.",
  "শিক্ষা হলো সবচেয়ে শক্তিশালী অস্ত্র, যা দিয়ে তুমি পৃথিবী বদলে দিতে পারো।": "Said to be from his Mindset Network speech, 16 July 2003; the wording was not seen in the speech itself.",
  "Education is the most powerful weapon which you can use to change the world.": "Said to be from his Mindset Network speech, 16 July 2003; reports differ (“you can use”, “we can use”) and the speech itself was not seen.",
  "A journey of a thousand miles begins with a single step.": "Chapter 64, but in Legge's translation: “The journey of a thousand li commenced with a single step.” Name the translation these words are from.",
  "হাজার মাইলের যাত্রা শুরু হয় একটি পদক্ষেপ দিয়ে।": "The thought is in Tao Te Ching 64; name the Bengali translation, or say it is our own.",
  "অপরীক্ষিত জীবন যাপনের যোগ্য নয়।": "The thought is in Plato's Apology; name the Bengali translation, or say it is our own.",
  "আমি চিন্তা করি, তাই আমি আছি।": "From Discourse on the Method, Part IV; name the Bengali translation, or say it is our own.",
  "কল্পনাশক্তি জ্ঞানের চেয়েও গুরুত্বপূর্ণ।": "From The Saturday Evening Post, 26 October 1929; name the Bengali translation, or say it is our own.",
};

/** Marks the first quotes as found or doubtful, only where nobody on the team has looked yet. */
export async function reviewFirstQuotes(db: DB) {
  const untouched = (text: string) => and(eq(s.quotes.text, text), eq(s.quotes.sourceState, "unsure"), isNull(s.quotes.checkedBy), isNull(s.quotes.checkedUrl), isNull(s.quotes.staffNote));
  let [found, doubt] = [0, 0];
  for (const f of FOUND) found += (await db.update(s.quotes).set({ sourceState: "checked", source: f.source, checkedUrl: encodeURI(f.url), checkedAt: CHECKED_ON, shareImage: null }).where(untouched(f.text)).returning({ id: s.quotes.id })).length;
  for (const [text, staffNote] of Object.entries(DOUBT)) doubt += (await db.update(s.quotes).set({ staffNote }).where(untouched(text)).returning({ id: s.quotes.id })).length;
  if (found || doubt) console.log(`✓ first quotes: ${found} found in the source, ${doubt} still in doubt`);
}

/** The very first quotes go into an empty table only; staff look after them from then on. */
export const noQuotesYet = async (db: DB) => (await db.select({ n: sql<number>`count(*)::int` }).from(s.quotes))[0].n === 0;
