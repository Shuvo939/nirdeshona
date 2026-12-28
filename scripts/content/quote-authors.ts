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

export type SeedAuthor = { wd?: string; slug: string; bn: string; en: string; also?: string[]; bioBn: string; bioEn: string; born?: [number, string?]; died?: [number, string?]; /** Holy books and political figures: never guessed from a reader's taste (lib/quotes/quiet.ts). */ quiet?: boolean };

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
  { wd: "Q7285742", slug: "rajanikanta-sen", bn: "রজনীকান্ত সেন", en: "Rajanikanta Sen", also: ["কান্তকবি রজনীকান্ত সেন"], bioBn: "কবি, গীতিকার ও সুরকার; ‘কান্তকবি’ নামে পরিচিত", bioEn: "Bengali poet and composer", born: [1865, "07-26"], died: [1910, "09-13"] },
  { wd: "Q9045", slug: "chanakya", bn: "চাণক্য", en: "Chanakya", also: ["কৌটিল্য", "Kautilya"], bioBn: "প্রাচীন ভারতের দার্শনিক ও অর্থনীতিবিদ", bioEn: "Teacher and thinker of ancient India" },
  { wd: "Q2153", slug: "subhas-chandra-bose", bn: "সুভাষচন্দ্র বসু", en: "Subhas Chandra Bose", also: ["নেতাজি সুভাষচন্দ্র বসু", "নেতাজি"], bioBn: "ভারতের স্বাধীনতা আন্দোলনের নেতা", bioEn: "Leader of the Indian independence movement", born: [1897, "01-23"], died: [1945, "08-18"], quiet: true },
  { wd: "Q377881", slug: "bankim-chandra-chatterjee", bn: "বঙ্কিমচন্দ্র চট্টোপাধ্যায়", en: "Bankim Chandra Chatterjee", also: ["বঙ্কিমচন্দ্র", "Bankim Chandra Chattopadhyay"], bioBn: "উনিশ শতকের বাঙালি ঔপন্যাসিক ও সাংবাদিক", bioEn: "Bengali novelist and journalist of the 19th century", born: [1838, "06-26"], died: [1894, "04-08"] },
  { wd: "Q735112", slug: "sukumar-ray", bn: "সুকুমার রায়", en: "Sukumar Ray", bioBn: "শিশুসাহিত্যিক, ছড়াকার ও নাট্যকার", bioEn: "Bengali writer of nonsense verse, stories and plays", born: [1887, "10-30"], died: [1923, "09-10"] },
  { wd: "Q47008374", slug: "sunirmal-basu", bn: "সুনির্মল বসু", en: "Sunirmal Basu", bioBn: "বাঙালি কবি ও শিশুসাহিত্যিক", bioEn: "Bengali poet and children's writer", born: [1902, "07-20"], died: [1957, "02-25"] },
  { wd: "Q2501700", slug: "bharatchandra-ray", bn: "ভারতচন্দ্র রায়", en: "Bharatchandra Ray", also: ["ভারতচন্দ্র রায়গুণাকর", "রায়গুণাকর ভারতচন্দ্র"], bioBn: "অষ্টাদশ শতকের বাঙালি কবি", bioEn: "Bengali poet of the 18th century", born: [1712], died: [1760] },
  { slug: "narayan-chandra-vidyaratna", bn: "নারায়ণচন্দ্র বিদ্যারত্ন", en: "Narayan Chandra Vidyaratna", bioBn: "‘নীতিকণা’ বইয়ের লেখক", bioEn: "Author of the verse book Nitikana" },
  { wd: "Q692", slug: "william-shakespeare", bn: "উইলিয়াম শেকসপিয়র", en: "William Shakespeare", also: ["শেক্সপিয়ার", "উইলিয়াম শেক্সপিয়ার", "Shakespeare"], bioBn: "ইংরেজ কবি ও নাট্যকার", bioEn: "English playwright and poet", born: [1564], died: [1616, "04-23"] },
  { wd: "Q4604", slug: "confucius", bn: "কনফুসিয়াস", en: "Confucius", also: ["কনফিউশিয়াস"], bioBn: "প্রাচীন চীনের দার্শনিক", bioEn: "Philosopher of ancient China", born: [-551], died: [-479] },
  { wd: "Q131149", slug: "henry-david-thoreau", bn: "হেনরি ডেভিড থরো", en: "Henry David Thoreau", also: ["থরো", "Thoreau"], bioBn: "মার্কিন প্রাবন্ধিক, কবি ও প্রকৃতিপ্রেমী", bioEn: "American essayist, poet and naturalist", born: [1817, "07-12"], died: [1862, "05-06"] },
  { wd: "Q47737", slug: "kahlil-gibran", bn: "কাহলিল জিবরান", en: "Kahlil Gibran", also: ["খলিল জিবরান", "Khalil Gibran"], bioBn: "লেবাননে জন্ম নেওয়া কবি, লেখক ও চিত্রশিল্পী", bioEn: "Lebanese-born writer, poet and painter", born: [1883, "01-06"], died: [1931, "04-10"] },
  { wd: "Q37388", slug: "francis-bacon", bn: "ফ্রান্সিস বেকন", en: "Francis Bacon", bioBn: "ইংরেজ দার্শনিক ও রাষ্ট্রনায়ক", bioEn: "English philosopher and statesman", born: [1561, "01-22"], died: [1626, "04-09"] },
  { wd: "Q273708", slug: "francois-de-la-rochefoucauld", bn: "লা রোশফুকো", en: "François de La Rochefoucauld", also: ["La Rochefoucauld"], bioBn: "ফরাসি লেখক, নীতিবাক্যের জন্য বিখ্যাত", bioEn: "French author of maxims and memoirs", born: [1613, "09-15"], died: [1680, "03-17"] },
  { wd: "Q48226", slug: "ralph-waldo-emerson", bn: "রালফ ওয়াল্ডো এমারসন", en: "Ralph Waldo Emerson", also: ["রাল্ফ ওয়াল্ডো এমার্সন", "Emerson"], bioBn: "মার্কিন প্রাবন্ধিক ও দার্শনিক", bioEn: "American essayist and philosopher", born: [1803, "05-25"], died: [1882, "04-27"] },
  { wd: "Q38203", slug: "helen-keller", bn: "হেলেন কেলার", en: "Helen Keller", bioBn: "দৃষ্টি ও শ্রবণশক্তিহীন মার্কিন লেখক ও অধিকারকর্মী", bioEn: "Deafblind American author and activist", born: [1880, "06-27"], died: [1968, "06-01"] },
  { wd: "Q34969", slug: "benjamin-franklin", bn: "বেঞ্জামিন ফ্রাঙ্কলিন", en: "Benjamin Franklin", bioBn: "মার্কিন লেখক, বিজ্ঞানী ও রাষ্ট্রনায়ক", bioEn: "American writer, scientist and statesman", born: [1706, "01-17"], died: [1790, "04-17"] },
  { wd: "Q127332", slug: "charlotte-bronte", bn: "শার্লট ব্রন্টি", en: "Charlotte Brontë", bioBn: "ইংরেজ ঔপন্যাসিক, ‘জেন আয়ার’-এর লেখক", bioEn: "English novelist, author of Jane Eyre", born: [1816, "04-21"], died: [1855, "03-31"] },
  { wd: "Q30875", slug: "oscar-wilde", bn: "অস্কার ওয়াইল্ড", en: "Oscar Wilde", bioBn: "আইরিশ কবি ও নাট্যকার", bioEn: "Irish poet and playwright", born: [1854, "10-16"], died: [1900, "11-30"] },
  { wd: "Q859", slug: "plato", bn: "প্লেটো", en: "Plato", bioBn: "প্রাচীন গ্রিসের দার্শনিক, সক্রেটিসের শিষ্য", bioEn: "Philosopher of ancient Greece, pupil of Socrates" },
  { wd: "Q183144", slug: "epictetus", bn: "এপিকটেটাস", en: "Epictetus", bioBn: "গ্রিক স্টোয়িক দার্শনিক", bioEn: "Greek Stoic philosopher" },
  { wd: "Q185696", slug: "louisa-may-alcott", bn: "লুইসা মে অ্যালকট", en: "Louisa May Alcott", bioBn: "মার্কিন ঔপন্যাসিক, ‘লিটল উইমেন’-এর লেখক", bioEn: "American novelist, author of Little Women", born: [1832, "11-29"], died: [1888, "03-06"] },
  { wd: "Q5686", slug: "charles-dickens", bn: "চার্লস ডিকেন্স", en: "Charles Dickens", also: ["Dickens"], bioBn: "ইংরেজ ঔপন্যাসিক", bioEn: "English novelist", born: [1812, "02-07"], died: [1870, "06-09"] },
  { wd: "Q50020", slug: "john-stuart-mill", bn: "জন স্টুয়ার্ট মিল", en: "John Stuart Mill", also: ["J. S. Mill"], bioBn: "ব্রিটিশ দার্শনিক ও অর্থনীতিবিদ", bioEn: "British philosopher and political economist", born: [1806, "05-20"], died: [1873, "05-07"] },
  { wd: "Q36322", slug: "jane-austen", bn: "জেন অস্টেন", en: "Jane Austen", bioBn: "ইংরেজ ঔপন্যাসিক", bioEn: "English novelist", born: [1775, "12-16"], died: [1817, "07-18"] },
  { wd: "Q868", slug: "aristotle", bn: "অ্যারিস্টটল", en: "Aristotle", also: ["এরিস্টটল"], bioBn: "প্রাচীন গ্রিসের দার্শনিক ও বিজ্ঞানী", bioEn: "Philosopher and scientist of ancient Greece", born: [-384], died: [-322] },
  { wd: "Q9381", slug: "adam-smith", bn: "অ্যাডাম স্মিথ", en: "Adam Smith", bioBn: "স্কটিশ দার্শনিক ও অর্থনীতিবিদ", bioEn: "Scottish philosopher and economist", born: [1723], died: [1790, "07-17"] },
  { wd: "Q37151", slug: "sun-tzu", bn: "সান জু", en: "Sun Tzu", also: ["সুন সু", "Sunzi"], bioBn: "প্রাচীন চীনের সেনাপতি ও রণকৌশলবিদ", bioEn: "General and strategist of ancient China" },
  { wd: "Q1430", slug: "marcus-aurelius", bn: "মার্কাস অরেলিয়াস", en: "Marcus Aurelius", also: ["মার্কাস অরিলিয়স"], bioBn: "রোমান সম্রাট ও স্টোয়িক দার্শনিক", bioEn: "Roman emperor and Stoic philosopher", born: [121, "04-26"], died: [180, "03-17"] },
  { wd: "Q215562", slug: "frederick-douglass", bn: "ফ্রেডেরিক ডগলাস", en: "Frederick Douglass", bioBn: "মার্কিন লেখক ও দাসপ্রথাবিরোধী নেতা", bioEn: "American writer and leader against slavery", born: [1818], died: [1895, "02-20"] },
  { wd: "Q319871", slug: "booker-t-washington", bn: "বুকার টি. ওয়াশিংটন", en: "Booker T. Washington", also: ["বুকার ওয়াশিংটন"], bioBn: "মার্কিন শিক্ষাবিদ ও লেখক", bioEn: "American educator and author", born: [1856], died: [1915, "11-14"] },
  { wd: "Q101638", slug: "mary-wollstonecraft", bn: "মেরি ওলস্টোনক্রাফট", en: "Mary Wollstonecraft", bioBn: "ইংরেজ লেখক, নারী অধিকারের প্রথম দিকের প্রবক্তা", bioEn: "English writer, an early voice for women's rights", born: [1759, "04-27"], died: [1797, "09-10"] },
  { wd: "Q41568", slug: "michel-de-montaigne", bn: "মিশেল দ্য মঁতেইন", en: "Michel de Montaigne", also: ["Montaigne"], bioBn: "ফরাসি প্রাবন্ধিক ও দার্শনিক", bioEn: "French essayist and philosopher", born: [1533, "02-28"], died: [1592, "09-13"] },
  { wd: "Q125249", slug: "william-james", bn: "উইলিয়াম জেমস", en: "William James", bioBn: "মার্কিন দার্শনিক ও মনোবিদ", bioEn: "American philosopher and psychologist", born: [1842, "01-11"], died: [1910, "08-26"] },
  { wd: "Q37160", slug: "david-hume", bn: "ডেভিড হিউম", en: "David Hume", bioBn: "স্কটিশ দার্শনিক ও ইতিহাসবিদ", bioEn: "Scottish philosopher and historian", born: [1711], died: [1776, "08-25"] },
  { wd: "Q35900", slug: "omar-khayyam", bn: "ওমর খৈয়াম", en: "Omar Khayyam", bioBn: "পারস্যের কবি, গণিতবিদ ও জ্যোতির্বিদ", bioEn: "Persian poet, mathematician and astronomer", born: [1048], died: [1131] },
  { wd: "Q2054", slug: "seneca", bn: "সেনেকা", en: "Seneca", also: ["Seneca the Younger"], bioBn: "রোমান স্টোয়িক দার্শনিক ও নাট্যকার", bioEn: "Roman Stoic philosopher and dramatist", died: [65] },
  { wd: "Q1035", slug: "charles-darwin", bn: "চার্লস ডারউইন", en: "Charles Darwin", also: ["ডারউইন"], bioBn: "ব্রিটিশ প্রকৃতিবিদ", bioEn: "English naturalist", born: [1809, "02-12"], died: [1882, "04-19"] },
  { wd: "Q37103", slug: "florence-nightingale", bn: "ফ্লোরেন্স নাইটিঙ্গেল", en: "Florence Nightingale", bioBn: "আধুনিক নার্সিংয়ের প্রতিষ্ঠাতা", bioEn: "Founder of modern nursing", born: [1820, "05-12"], died: [1910, "08-13"] },
  { wd: "Q9358", slug: "friedrich-nietzsche", bn: "ফ্রিডরিখ নিৎশে", en: "Friedrich Nietzsche", also: ["ফ্রিডরিখ নিচে", "নিৎশে"], bioBn: "জার্মান দার্শনিক", bioEn: "German philosopher", born: [1844, "10-15"], died: [1900, "08-25"] },
  { slug: "quran", bn: "আল-কুরআন", en: "The Quran", also: ["কুরআন", "Quran"], bioBn: "ইসলামের পবিত্র গ্রন্থ", bioEn: "The holy book of Islam", quiet: true },
  { slug: "hadith", bn: "হাদিস", en: "Hadith", also: ["হাদীস"], bioBn: "মহানবী হযরত মুহাম্মদ (সা.)-এর বাণী ও কাজের বর্ণনা", bioEn: "Reports of the words and deeds of the Prophet Muhammad (peace be upon him)", quiet: true },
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
  ["faith", "বিশ্বাস", "Faith"],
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
    const facts = { ...names, bioBn: a.bioBn, bioEn: a.bioEn, bornYear: a.born?.[0] ?? null, bornDay: a.born?.[1] ?? null, diedYear: a.died?.[0] ?? null, diedDay: a.died?.[1] ?? null, ...(a.quiet && { quiet: true }) };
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
