/*
 * Authors and tags of the quotes. Names and dates are Wikidata's (CC0, read on 28 Dec 2026; `wd` is the item), the
 * short lines about them are ours. A row the team has edited is left alone: only missing authors are added.
 */
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import * as s from "../../src/lib/db/schema";
import { authorKeys } from "../../src/lib/quotes/authors";
import { authorIndex, linkQuotes } from "../../src/lib/quotes/link";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DB = PgDatabase<PgQueryResultHKT, any, any>;

export type SeedAuthor = { wd: string; slug: string; bn: string; en: string; also?: string[]; bioBn: string; bioEn: string; born?: [number, string?]; died?: [number, string?] };

export const AUTHORS: SeedAuthor[] = [
  { wd: "Q7241", slug: "rabindranath-tagore", bn: "রবীন্দ্রনাথ ঠাকুর", en: "Rabindranath Tagore", also: ["রবীন্দ্রনাথ", "কবিগুরু রবীন্দ্রনাথ ঠাকুর", "Tagore"], bioBn: "কবি, গীতিকার ও দার্শনিক; সাহিত্যে নোবেলজয়ী", bioEn: "Bengali poet, songwriter and philosopher; Nobel laureate in literature", born: [1861, "05-07"], died: [1941, "08-07"] },
  { wd: "Q334818", slug: "kazi-nazrul-islam", bn: "কাজী নজরুল ইসলাম", en: "Kazi Nazrul Islam", also: ["নজরুল", "কাজী নজরুল", "Nazrul"], bioBn: "বাংলাদেশের জাতীয় কবি", bioEn: "National poet of Bangladesh", born: [1899, "05-24"], died: [1976, "08-29"] },
  { wd: "Q3116411", slug: "jibanananda-das", bn: "জীবনানন্দ দাশ", en: "Jibanananda Das", also: ["জীবনানন্দ"], bioBn: "আধুনিক বাংলা কবি", bioEn: "Modern Bengali poet", born: [1899, "02-17"], died: [1954, "10-22"] },
  { wd: "Q666864", slug: "michael-madhusudan-dutt", bn: "মাইকেল মধুসূদন দত্ত", en: "Michael Madhusudan Dutt", also: ["মধুসূদন দত্ত", "Michael Madhusudan Datta"], bioBn: "মহাকবি ও নাট্যকার", bioEn: "Bengali epic poet and playwright", born: [1824, "01-25"], died: [1873, "06-29"] },
  { wd: "Q6457087", slug: "sukanta-bhattacharya", bn: "সুকান্ত ভট্টাচার্য", en: "Sukanta Bhattacharya", also: ["সুকান্ত"], bioBn: "বাঙালি কবি", bioEn: "Bengali poet", born: [1926, "08-15"], died: [1947, "05-13"] },
  { wd: "Q4818810", slug: "atul-prasad-sen", bn: "অতুলপ্রসাদ সেন", en: "Atul Prasad Sen", also: ["Atulprasad Sen"], bioBn: "গীতিকার, সুরকার ও গায়ক", bioEn: "Bengali songwriter, composer and singer", born: [1871, "10-20"], died: [1934, "08-26"] },
  { wd: "Q3347988", slug: "lalon", bn: "লালন ফকির", en: "Lalon", also: ["লালন", "লালন শাহ", "লালন সাঁই", "ফকির লালন শাহ", "Lalon Shah", "Fakir Lalon Shah"], bioBn: "বাউল সাধক, গীতিকার ও সুরকার", bioEn: "Baul saint, poet and composer", died: [1890, "10-17"] },
  { wd: "Q913", slug: "socrates", bn: "সক্রেটিস", en: "Socrates", bioBn: "প্রাচীন গ্রিসের দার্শনিক", bioEn: "Philosopher of ancient Greece", born: [-470], died: [-399] },
  { wd: "Q9333", slug: "laozi", bn: "লাও জু", en: "Lao Tzu", also: ["লাওৎসি", "লাওজি", "Laozi", "Lao-tzu"], bioBn: "প্রাচীন চীনের দার্শনিক", bioEn: "Philosopher of ancient China" },
  { wd: "Q9191", slug: "rene-descartes", bn: "রেনে দেকার্ত", en: "René Descartes", also: ["র‍্যনে দেকার্ত", "দেকার্ত", "Descartes"], bioBn: "ফরাসি দার্শনিক, গণিতজ্ঞ ও বিজ্ঞানী", bioEn: "French philosopher, mathematician and scientist", born: [1596, "03-31"], died: [1650, "02-11"] },
  { wd: "Q937", slug: "albert-einstein", bn: "আলবার্ট আইনস্টাইন", en: "Albert Einstein", also: ["আইনস্টাইন", "Einstein"], bioBn: "তাত্ত্বিক পদার্থবিজ্ঞানী", bioEn: "Theoretical physicist", born: [1879, "03-14"], died: [1955, "04-18"] },
  { wd: "Q8023", slug: "nelson-mandela", bn: "নেলসন ম্যান্ডেলা", en: "Nelson Mandela", also: ["ম্যান্ডেলা", "Mandela"], bioBn: "দক্ষিণ আফ্রিকার সাবেক রাষ্ট্রপতি, বর্ণবৈষম্যবিরোধী নেতা", bioEn: "Former president of South Africa and anti-apartheid leader", born: [1918, "07-18"], died: [2013, "12-05"] },
];

export const TAGS: [slug: string, bn: string, en: string][] = [
  ["courage", "সাহস", "Courage"],
  ["learning", "শিক্ষা", "Learning"],
  ["friendship", "বন্ধুত্ব", "Friendship"],
  ["love", "ভালোবাসা", "Love"],
  ["life", "জীবন", "Life"],
  ["time", "সময়", "Time"],
  ["work", "পরিশ্রম", "Work"],
  ["success", "সাফল্য", "Success"],
  ["failure", "ব্যর্থতা", "Failure"],
  ["hope", "আশা", "Hope"],
  ["truth", "সত্য", "Truth"],
  ["freedom", "স্বাধীনতা", "Freedom"],
  ["justice", "ন্যায়", "Justice"],
  ["humanity", "মানবতা", "Humanity"],
  ["knowledge", "জ্ঞান", "Knowledge"],
  ["books", "বই", "Books"],
  ["nature", "প্রকৃতি", "Nature"],
  ["homeland", "দেশ", "Homeland"],
  ["language", "ভাষা", "Language"],
  ["patience", "ধৈর্য", "Patience"],
  ["kindness", "দয়া", "Kindness"],
  ["self", "নিজেকে জানা", "Knowing yourself"],
  ["happiness", "সুখ", "Happiness"],
  ["change", "পরিবর্তন", "Change"],
];

/** Tags for the first quotes, added only where none were set. */
const FIRST_TAGS: Record<string, string[]> = {
  "অপরীক্ষিত জীবন যাপনের যোগ্য নয়।": ["life", "self"],
  "The unexamined life is not worth living.": ["life", "self"],
  "আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।": ["homeland", "love"],
  "মোদের গরব, মোদের আশা, আ মরি বাংলা ভাষা!": ["language", "homeland"],
  "গাহি সাম্যের গান — মানুষের চেয়ে বড় কিছু নাই, নহে কিছু মহীয়ান।": ["humanity"],
  "বল বীর — বল উন্নত মম শির!": ["courage"],
  "সব লোকে কয় লালন কী জাত সংসারে।": ["humanity"],
  "আবার আসিব ফিরে ধানসিড়িটির তীরে — এই বাংলায়।": ["homeland", "nature"],
};

export async function seedQuoteAuthors(db: DB) {
  const known = await authorIndex(db);
  let added = 0;
  for (const a of AUTHORS) {
    const names = { nameBn: a.bn, nameEn: a.en, aliases: a.also ?? [] };
    const facts = { ...names, bioBn: a.bioBn, bioEn: a.bioEn, bornYear: a.born?.[0] ?? null, bornDay: a.born?.[1] ?? null, diedYear: a.died?.[0] ?? null, diedDay: a.died?.[1] ?? null };
    const id = authorKeys(names).map((k) => known.get(k)).find(Boolean);
    if (!id) {
      const done = await db.insert(s.quoteAuthors).values({ slug: a.slug, ...facts }).onConflictDoNothing().returning({ id: s.quoteAuthors.id });
      added += done.length;
      for (const k of authorKeys(names)) if (done[0]) known.set(k, done[0].id);
      // An author made from a quote's name alone gets the rest; anything the team wrote stays.
    } else await db.update(s.quoteAuthors).set(facts).where(sql`${s.quoteAuthors.id} = ${id} and ${s.quoteAuthors.bioBn} is null and ${s.quoteAuthors.bioEn} is null`);
  }
  for (const [slug, nameBn, nameEn] of TAGS) await db.insert(s.quoteTags).values({ slug, nameBn, nameEn }).onConflictDoNothing();
  for (const [text, tags] of Object.entries(FIRST_TAGS)) await db.update(s.quotes).set({ tags }).where(sql`${s.quotes.text} = ${text} and cardinality(${s.quotes.tags}) = 0`);
  const tied = await linkQuotes(db);
  console.log(`✓ quote authors: ${added} new, ${tied} quotes tied to their author`);
}
