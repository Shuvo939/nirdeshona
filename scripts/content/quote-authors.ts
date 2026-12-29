/*
 * Authors and tags of the quotes. Names and dates are Wikidata's (CC0, read on 28 and 29 Dec 2026; `wd` is the item), the
 * short lines about them are ours. A row the team has edited is left alone: only missing authors are added.
 */
import { and, isNull, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import * as s from "../../src/lib/db/schema";
import { inPieces } from "../../src/lib/packs/write";
import { authorKeys } from "../../src/lib/quotes/authors";
import { authorIndex, linkQuotes } from "../../src/lib/quotes/link";
import { quoteStarts } from "../../src/lib/quotes/starts";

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
  { wd: "Q4665322", slug: "abdul-gaffar-choudhury", bn: "আবদুল গাফফার চৌধুরী", en: "Abdul Gaffar Choudhury", also: ["আব্দুল গাফ্‌ফার চৌধুরী"], bioBn: "সাংবাদিক ও লেখক, ‘আমার ভাইয়ের রক্তে রাঙানো’ গানের রচয়িতা", bioEn: "Journalist and writer of the song of 21 February", born: [1934, "12-12"], died: [2022, "05-19"] },
  { wd: "Q164047", slug: "alexander-pope", bn: "আলেকজান্ডার পোপ", en: "Alexander Pope", bioBn: "ইংরেজ কবি", bioEn: "English poet", born: [1688, "05-21"], died: [1744, "05-30"] },
  { slug: "bengali-proverb", bn: "বাংলা প্রবাদ", en: "Bengali proverb", also: ["প্রবাদ", "প্রবাদ বাক্য"], bioBn: "যুগ যুগ ধরে মানুষের মুখে মুখে চলে আসা কথা", bioEn: "Sayings passed on by word of mouth for generations" },
  { wd: "Q2659595", slug: "chandidas", bn: "চণ্ডীদাস", en: "Chandidas", also: ["চন্ডীদাস"], bioBn: "মধ্যযুগের বৈষ্ণব পদাবলির কবি", bioEn: "Medieval poet of Vaishnava lyrics" },
  { wd: "Q13058010", slug: "jnanadas", bn: "জ্ঞানদাস", en: "Jnanadas", bioBn: "মধ্যযুগের বৈষ্ণব পদাবলির কবি", bioEn: "Medieval poet of Vaishnava lyrics" },
  { wd: "Q1392093", slug: "sunil-gangopadhyay", bn: "সুনীল গঙ্গোপাধ্যায়", en: "Sunil Gangopadhyay", bioBn: "বাঙালি কবি ও ঔপন্যাসিক", bioEn: "Bengali poet and novelist", born: [1934, "09-07"], died: [2012, "10-23"] },
  { wd: "Q1268517", slug: "dwijendralal-ray", bn: "দ্বিজেন্দ্রলাল রায়", en: "Dwijendralal Ray", also: ["ডি. এল. রায়", "D. L. Roy"], bioBn: "কবি, নাট্যকার ও গীতিকার", bioEn: "Bengali poet, playwright and songwriter", born: [1863, "07-19"], died: [1913, "05-17"] },
  { wd: "Q734564", slug: "shamsur-rahman", bn: "শামসুর রাহমান", en: "Shamsur Rahman", also: ["শামসুর রহমান"], bioBn: "বাংলাদেশের কবি", bioEn: "Bangladeshi poet", born: [1929], died: [2006, "08-17"] },
  { wd: "Q7377498", slug: "rudra-mohammad-shahidullah", bn: "রুদ্র মুহম্মদ শহীদুল্লাহ", en: "Rudra Mohammad Shahidullah", also: ["রুদ্র মুহম্মদ শহিদুল্লাহ"], bioBn: "বাংলাদেশের কবি ও গীতিকার", bioEn: "Bangladeshi poet and lyricist", born: [1956, "10-16"], died: [1991, "06-21"] },
  { wd: "Q3347319", slug: "kamini-roy", bn: "কামিনী রায়", en: "Kamini Roy", bioBn: "কবি ও সমাজকর্মী, ব্রিটিশ ভারতের প্রথম দিকের নারী স্নাতক", bioEn: "Bengali poet and one of British India's first woman graduates", born: [1864, "10-12"], died: [1933, "09-27"] },
  { slug: "marx-and-engels", bn: "কার্ল মার্ক্স ও ফ্রিডরিখ এঙ্গেলস", en: "Karl Marx and Friedrich Engels", also: ["কার্ল মার্ক্স", "কার্ল মার্কস", "Karl Marx"], bioBn: "‘কমিউনিস্ট ইশতেহার’-এর লেখক", bioEn: "Authors of The Communist Manifesto", quiet: true },
  { slug: "upanishads", bn: "উপনিষদ", en: "The Upanishads", also: ["Upanishads"], bioBn: "প্রাচীন ভারতের ধর্ম ও দর্শনের গ্রন্থ", bioEn: "Ancient Indian texts of religion and philosophy", quiet: true },
  { wd: "Q47478", slug: "swami-vivekananda", bn: "স্বামী বিবেকানন্দ", en: "Swami Vivekananda", also: ["বিবেকানন্দ", "Vivekananda"], bioBn: "সন্ন্যাসী ও দার্শনিক", bioEn: "Hindu monk and philosopher", born: [1863, "01-12"], died: [1902, "07-04"], quiet: true },
  { wd: "Q5701463", slug: "helal-hafiz", bn: "হেলাল হাফিজ", en: "Helal Hafiz", bioBn: "বাংলাদেশের কবি, ‘যে জলে আগুন জ্বলে’র লেখক", bioEn: "Bangladeshi poet", born: [1948, "10-07"], died: [2024, "12-13"] },
  { wd: "Q4665912", slug: "abdullah-abu-sayeed", bn: "আবদুল্লাহ আবু সায়ীদ", en: "Abdullah Abu Sayeed", also: ["আব্দুল্লাহ আবু সায়ীদ"], bioBn: "শিক্ষক ও লেখক, বিশ্বসাহিত্য কেন্দ্রের প্রতিষ্ঠাতা", bioEn: "Teacher and writer, founder of Bishwo Shahitto Kendro", born: [1940, "07-25"] },
  { wd: "Q6448228", slug: "kusumkumari-das", bn: "কুসুমকুমারী দাশ", en: "Kusumkumari Das", bioBn: "কবি, জীবনানন্দ দাশের মা", bioEn: "Bengali poet, mother of Jibanananda Das", born: [1875, "09-21"], died: [1948, "12-25"] },
  { wd: "Q20603905", slug: "kaliprasanna-ghosh", bn: "কালীপ্রসন্ন ঘোষ", en: "Kaliprasanna Ghosh", also: ["Kali Prasanna Ghosh"], bioBn: "লেখক ও সাংবাদিক", bioEn: "Bengali writer and journalist", born: [1843, "07-23"], died: [1910, "10-29"] },
  { wd: "Q7660404", slug: "syed-mujtaba-ali", bn: "সৈয়দ মুজতবা আলী", en: "Syed Mujtaba Ali", bioBn: "রম্যরচয়িতা ও ঔপন্যাসিক", bioEn: "Bengali author and scholar", born: [1904, "09-13"], died: [1974, "02-11"] },
  { wd: "Q5924406", slug: "nirmalendu-goon", bn: "নির্মলেন্দু গুণ", en: "Nirmalendu Goon", bioBn: "বাংলাদেশের কবি", bioEn: "Bangladeshi poet", born: [1945, "06-21"] },
  { wd: "Q9441", slug: "gautama-buddha", bn: "গৌতম বুদ্ধ", en: "Gautama Buddha", also: ["বুদ্ধ", "The Buddha", "Buddha"], bioBn: "বৌদ্ধধর্মের প্রবর্তক", bioEn: "Founder of Buddhism", quiet: true },
  { wd: "Q13059878", slug: "sanjib-chandra-chattopadhyay", bn: "সঞ্জীবচন্দ্র চট্টোপাধ্যায়", en: "Sanjib Chandra Chattopadhyay", bioBn: "‘পালামৌ’-এর লেখক", bioEn: "Bengali author of Palamau", born: [1834], died: [1889, "04-18"] },
  { wd: "Q8027", slug: "martin-luther-king-jr", bn: "মার্টিন লুথার কিং জুনিয়র", en: "Martin Luther King Jr.", also: ["মার্টিন লুথার কিং"], bioBn: "মার্কিন নাগরিক অধিকার আন্দোলনের নেতা", bioEn: "Leader of the American civil rights movement", born: [1929, "01-15"], died: [1968, "04-04"], quiet: true },
  { wd: "Q3347955", slug: "subhash-mukhopadhyay", bn: "সুভাষ মুখোপাধ্যায়", en: "Subhash Mukhopadhyay", bioBn: "বাঙালি কবি", bioEn: "Bengali poet", born: [1919, "02-12"], died: [2003, "07-08"] },
  { wd: "Q2561447", slug: "madan-mohan-tarkalankar", bn: "মদনমোহন তর্কালঙ্কার", en: "Madan Mohan Tarkalankar", bioBn: "কবি ও ‘শিশুশিক্ষা’র লেখক", bioEn: "Bengali poet and author of the primer Shishu Shiksha", born: [1817], died: [1858, "03-09"] },
  { wd: "Q6936627", slug: "munier-choudhury", bn: "মুনীর চৌধুরী", en: "Munier Choudhury", bioBn: "নাট্যকার ও শিক্ষাবিদ, শহীদ বুদ্ধিজীবী", bioEn: "Playwright and teacher, killed in December 1971", born: [1925, "11-27"], died: [1971, "12-14"] },
  { wd: "Q7492916", slug: "sheikh-fazlul-karim", bn: "শেখ ফজলল করিম", en: "Sheikh Fazlul Karim", also: ["শেখ ফজলুল করিম"], bioBn: "বাঙালি কবি ও লেখক", bioEn: "Bengali poet and writer", born: [1882, "04-09"], died: [1936, "09-28"] },
  { wd: "Q16346409", slug: "rangalal-bandyopadhyay", bn: "রঙ্গলাল বন্দ্যোপাধ্যায়", en: "Rangalal Bandyopadhyay", bioBn: "বাঙালি কবি, ‘পদ্মিনী উপাখ্যান’-এর লেখক", bioEn: "Bengali poet, author of Padmini Upakhyan", died: [1887, "05-13"] },
  { slug: "bhagavad-gita", bn: "শ্রীমদ্ভগবদ্গীতা", en: "The Bhagavad Gita", also: ["গীতা", "ভগবদ্গীতা", "Bhagavad Gita"], bioBn: "হিন্দুধর্মের পবিত্র গ্রন্থ", bioEn: "Holy book of Hinduism", quiet: true },
  { wd: "Q17714", slug: "stephen-hawking", bn: "স্টিফেন হকিং", en: "Stephen Hawking", also: ["স্টিভেন হকিং"], bioBn: "তাত্ত্বিক পদার্থবিজ্ঞানী ও লেখক", bioEn: "Theoretical physicist and author", born: [1942, "01-08"], died: [2018, "03-14"] },
  { wd: "Q1683785", slug: "jasimuddin", bn: "জসীমউদ্‌দীন", en: "Jasimuddin", also: ["জসীম উদ্‌দীন", "পল্লীকবি জসীমউদ্‌দীন"], bioBn: "বাংলাদেশের পল্লীকবি", bioEn: "Bangladeshi poet of village life", born: [1903, "01-01"], died: [1976, "03-13"] },
  { slug: "bible", bn: "বাইবেল", en: "The Bible", also: ["Bible"], bioBn: "খ্রিষ্টধর্মের পবিত্র গ্রন্থ", bioEn: "Holy book of Christianity", quiet: true },
  { wd: "Q7426956", slug: "satyendranath-dutta", bn: "সত্যেন্দ্রনাথ দত্ত", en: "Satyendranath Dutta", bioBn: "‘ছন্দের জাদুকর’ নামে পরিচিত কবি", bioEn: "Bengali poet known for his metres", born: [1882, "02-11"], died: [1922, "06-25"] },
  { wd: "Q13057550", slug: "krishna-chandra-majumder", bn: "কৃষ্ণচন্দ্র মজুমদার", en: "Krishna Chandra Majumder", bioBn: "কবি, ‘সদ্ভাবশতক’-এর লেখক", bioEn: "Bengali poet, author of Sadbhab Shatak", died: [1907, "01-13"] },
  { wd: "Q19837", slug: "steve-jobs", bn: "স্টিভ জবস", en: "Steve Jobs", bioBn: "অ্যাপলের সহপ্রতিষ্ঠাতা", bioEn: "Co-founder of Apple", born: [1955, "02-24"], died: [2011, "10-05"] },
  { wd: "Q32732", slug: "malala-yousafzai", bn: "মালালা ইউসুফজাই", en: "Malala Yousafzai", bioBn: "মেয়েদের শিক্ষার অধিকারকর্মী, নোবেল শান্তি পুরস্কারজয়ী", bioEn: "Activist for girls' education, Nobel Peace Prize laureate", born: [1997, "07-12"] },
  { wd: "Q1615", slug: "neil-armstrong", bn: "নিল আর্মস্ট্রং", en: "Neil Armstrong", bioBn: "মার্কিন নভোচারী, চাঁদে পা রাখা প্রথম মানুষ", bioEn: "American astronaut, first person on the Moon", born: [1930, "08-05"], died: [2012, "08-25"] },
  { wd: "Q3351012", slug: "abdul-hakim", bn: "আবদুল হাকিম", en: "Abdul Hakim", also: ["আব্দুল হাকিম"], bioBn: "মধ্যযুগের কবি, ‘নূরনামা’র লেখক", bioEn: "Medieval Bengali poet, author of Nurnama" },
  { wd: "Q7238239", slug: "pramatha-chaudhuri", bn: "প্রমথ চৌধুরী", en: "Pramatha Chaudhuri", also: ["বীরবল"], bioBn: "প্রাবন্ধিক, ‘সবুজপত্র’-এর সম্পাদক", bioEn: "Bengali essayist, editor of Sabuj Patra", born: [1868, "08-07"], died: [1946, "09-02"] },
  { wd: "Q7408822", slug: "samaresh-majumdar", bn: "সমরেশ মজুমদার", en: "Samaresh Majumdar", bioBn: "বাঙালি ঔপন্যাসিক, ‘সাতকাহন’-এর লেখক", bioEn: "Bengali novelist, author of Satkahon", died: [2023, "05-08"] },
  { wd: "Q12422015", slug: "khana", bn: "খনা", en: "Khana", also: ["খনার বচন"], bioBn: "কৃষি ও আবহাওয়ার লোকবচন যাঁর নামে চলে", bioEn: "The name under which old farming and weather sayings are told" },
  { wd: "Q3347343", slug: "ramprasad-sen", bn: "রামপ্রসাদ সেন", en: "Ramprasad Sen", also: ["সাধক রামপ্রসাদ"], bioBn: "আঠারো শতকের কবি ও গীতিকার, শ্যামাসংগীতের জন্য বিখ্যাত", bioEn: "Eighteenth-century Bengali poet and songwriter" },
  { wd: "Q6527", slug: "jean-jacques-rousseau", bn: "জঁ-জাক রুসো", en: "Jean-Jacques Rousseau", also: ["রুশো", "রুসো", "Rousseau"], bioBn: "দার্শনিক ও লেখক", bioEn: "Philosopher and writer, born in Geneva", born: [1712, "06-28"], died: [1778, "07-02"] },
  { wd: "Q404622", slug: "sarat-chandra-chattopadhyay", bn: "শরৎচন্দ্র চট্টোপাধ্যায়", en: "Sarat Chandra Chattopadhyay", also: ["শরৎচন্দ্র"], bioBn: "বাঙালি ঔপন্যাসিক ও গল্পকার", bioEn: "Bengali novelist and short story writer", born: [1876, "09-15"], died: [1938, "01-16"] },
  { wd: "Q1987411", slug: "ramnidhi-gupta", bn: "রামনিধি গুপ্ত", en: "Ramnidhi Gupta", also: ["নিধু বাবু", "নিধুবাবু"], bioBn: "বাংলা টপ্পা গানের গীতিকার", bioEn: "Bengali songwriter of tappa", born: [1741], died: [1839, "04-06"] },
  { wd: "Q263067", slug: "evelyn-beatrice-hall", bn: "ইভলিন বিয়াট্রিস হল", en: "Evelyn Beatrice Hall", also: ["S. G. Tallentyre"], bioBn: "ইংরেজ লেখক, ভলতেয়ারের জীবনীকার", bioEn: "English writer, biographer of Voltaire", born: [1868, "09-28"], died: [1956, "04-13"] },
  { wd: "Q9696", slug: "john-f-kennedy", bn: "জন এফ. কেনেডি", en: "John F. Kennedy", also: ["কেনেডি"], bioBn: "যুক্তরাষ্ট্রের ৩৫তম রাষ্ট্রপতি", bioEn: "35th president of the United States", born: [1917, "05-29"], died: [1963, "11-22"], quiet: true },
  { wd: "Q6080707", slug: "ishwar-chandra-gupta", bn: "ঈশ্বরচন্দ্র গুপ্ত", en: "Ishwar Chandra Gupta", also: ["ঈশ্বর গুপ্ত"], bioBn: "কবি ও ‘সংবাদ প্রভাকর’-এর সম্পাদক", bioEn: "Bengali poet, editor of Sambad Prabhakar", born: [1812, "03-06"], died: [1859, "01-23"] },
  { wd: "Q93343", slug: "percy-bysshe-shelley", bn: "পি. বি. শেলি", en: "Percy Bysshe Shelley", also: ["পার্সি বিশি শেলি", "শেলি", "Shelley"], bioBn: "ইংরেজ রোমান্টিক কবি", bioEn: "English Romantic poet", born: [1792, "08-04"], died: [1822, "07-08"] },
  { wd: "Q7243", slug: "leo-tolstoy", bn: "লেভ তলস্তয়", en: "Leo Tolstoy", also: ["লিও তলস্তয়", "লিও টলস্টয়", "Tolstoy"], bioBn: "রুশ ঔপন্যাসিক", bioEn: "Russian novelist", born: [1828, "09-09"], died: [1910, "11-20"] },
  { slug: "harish-chandra-mitra", bn: "হরিশচন্দ্র মিত্র", en: "Harish Chandra Mitra", bioBn: "উনিশ শতকের কবি", bioEn: "Bengali poet of the nineteenth century" },
  { slug: "popular-saying", bn: "প্রচলিত", en: "Popular saying", bioBn: "মুখে মুখে চলা কথা, কে বলেছেন জানা যায়নি", bioEn: "Widely repeated; who first said it is not known" },
  { wd: "Q9513", slug: "apj-abdul-kalam", bn: "এ. পি. জে. আবদুল কালাম", en: "A. P. J. Abdul Kalam", also: ["এপিজে আবদুল কালাম"], bioBn: "বিজ্ঞানী ও ভারতের সাবেক রাষ্ট্রপতি", bioEn: "Scientist and former president of India", born: [1931, "10-15"], died: [2015, "07-27"] },
  { wd: "Q517", slug: "napoleon-bonaparte", bn: "নেপোলিয়ন বোনাপার্ট", en: "Napoleon Bonaparte", also: ["নেপোলিয়ন", "Napoleon"], bioBn: "ফরাসি সেনানায়ক ও সম্রাট", bioEn: "French general and emperor", born: [1769, "08-15"], died: [1821, "05-05"], quiet: true },
  { wd: "Q5284", slug: "bill-gates", bn: "বিল গেটস", en: "Bill Gates", bioBn: "মাইক্রোসফটের সহপ্রতিষ্ঠাতা", bioEn: "Co-founder of Microsoft", born: [1955, "10-28"] },
  { wd: "Q8743", slug: "thomas-edison", bn: "টমাস আলভা এডিসন", en: "Thomas Edison", also: ["টমাস এডিসন", "Thomas Alva Edison"], bioBn: "মার্কিন উদ্ভাবক", bioEn: "American inventor", born: [1847, "02-11"], died: [1931, "10-18"] },
  { wd: "Q4670576", slug: "abul-fazal", bn: "আবুল ফজল", en: "Abul Fazal", bioBn: "বাংলাদেশের প্রাবন্ধিক ও শিক্ষাবিদ", bioEn: "Bangladeshi essayist and educator", born: [1903, "07-01"], died: [1983, "05-04"] },
  { wd: "Q191375", slug: "sheikh-mujibur-rahman", bn: "শেখ মুজিবুর রহমান", en: "Sheikh Mujibur Rahman", also: ["বঙ্গবন্ধু শেখ মুজিবুর রহমান"], bioBn: "বাংলাদেশের প্রথম রাষ্ট্রপতি", bioEn: "First president of Bangladesh", born: [1920, "03-17"], died: [1975, "08-15"], quiet: true },
  { wd: "Q12052777", slug: "humayun-ahmed", bn: "হুমায়ূন আহমেদ", en: "Humayun Ahmed", bioBn: "বাংলাদেশের কথাসাহিত্যিক ও নির্মাতা", bioEn: "Bangladeshi novelist and film-maker", born: [1948, "11-13"], died: [2012, "07-19"] },
  { wd: "Q3143161", slug: "humayun-azad", bn: "হুমায়ুন আজাদ", en: "Humayun Azad", bioBn: "বাংলাদেশের কবি, ঔপন্যাসিক ও ভাষাবিজ্ঞানী", bioEn: "Bangladeshi poet, novelist and linguist", born: [1947, "04-28"], died: [2004, "08-12"] },
  { wd: "Q107000", slug: "mirza-ghalib", bn: "মির্জা গালিব", en: "Mirza Ghalib", also: ["গালিব", "Ghalib"], bioBn: "উর্দু ও ফারসি ভাষার কবি", bioEn: "Poet of Urdu and Persian", born: [1797, "12-27"], died: [1869, "02-15"] },
  { wd: "Q43347", slug: "rumi", bn: "জালালউদ্দিন রুমি", en: "Rumi", also: ["রুমি", "জালাল উদ্দিন মুহাম্মদ রুমি", "Jalaluddin Rumi"], bioBn: "তেরো শতকের ফারসি কবি ও সুফি সাধক", bioEn: "Persian poet and Sufi of the 13th century", born: [1207, "09-30"], died: [1273, "12-17"] },
  { wd: "Q12881", slug: "paulo-coelho", bn: "পাওলো কোয়েলহো", en: "Paulo Coelho", also: ["পাওলো কোয়েলো"], bioBn: "ব্রাজিলীয় লেখক, ‘দি আলকেমিস্ট’-এর জন্য বিখ্যাত", bioEn: "Brazilian author of The Alchemist", born: [1947, "08-24"] },
  { wd: "Q905", slug: "franz-kafka", bn: "ফ্রানৎস কাফকা", en: "Franz Kafka", also: ["কাফকা"], bioBn: "প্রাগের জার্মানভাষী কথাসাহিত্যিক", bioEn: "German-language writer from Prague", born: [1883, "07-03"], died: [1924, "06-03"] },
  { wd: "Q76409", slug: "charles-bukowski", bn: "চার্লস বুকভস্কি", en: "Charles Bukowski", bioBn: "জার্মানিতে জন্ম নেওয়া মার্কিন কবি ও ঔপন্যাসিক", bioEn: "German-born American poet and novelist", born: [1920, "08-16"], died: [1994, "03-09"] },
  { wd: "Q34670", slug: "albert-camus", bn: "আলবেয়ার কামু", en: "Albert Camus", also: ["আলবের কাম্যু"], bioBn: "ফরাসি দার্শনিক ও লেখক", bioEn: "French philosopher and writer", born: [1913, "11-07"], died: [1960, "01-04"] },
  { wd: "Q7245", slug: "mark-twain", bn: "মার্ক টোয়েন", en: "Mark Twain", bioBn: "মার্কিন লেখক ও রসিক", bioEn: "American author and humorist", born: [1835, "11-30"], died: [1910, "04-21"] },
  { wd: "Q40909", slug: "virginia-woolf", bn: "ভার্জিনিয়া উলফ", en: "Virginia Woolf", bioBn: "ইংরেজ ঔপন্যাসিক ও প্রাবন্ধিক", bioEn: "English novelist and essayist", born: [1882, "01-25"], died: [1941, "03-28"] },
  { wd: "Q4441", slug: "emily-dickinson", bn: "এমিলি ডিকিনসন", en: "Emily Dickinson", bioBn: "মার্কিন কবি", bioEn: "American poet", born: [1830, "12-10"], died: [1886, "05-15"] },
  { wd: "Q3346436", slug: "shakti-chattopadhyay", bn: "শক্তি চট্টোপাধ্যায়", en: "Shakti Chattopadhyay", bioBn: "ভারতীয় বাঙালি কবি", bioEn: "Bengali poet from India", born: [1933], died: [1995, "03-23"] },
  { wd: "Q20685389", slug: "mahadev-saha", bn: "মহাদেব সাহা", en: "Mahadev Saha", bioBn: "বাংলাদেশের কবি", bioEn: "Bangladeshi poet", born: [1944, "08-05"] },
  { wd: "Q4670581", slug: "abul-hasan", bn: "আবুল হাসান", en: "Abul Hasan", bioBn: "বাংলাদেশের কবি ও সাংবাদিক", bioEn: "Bangladeshi poet and journalist", born: [1947], died: [1975, "11-26"] },
  { wd: "Q7282680", slug: "rafiq-azad", bn: "রফিক আজাদ", en: "Rafiq Azad", bioBn: "বাংলাদেশের কবি", bioEn: "Bangladeshi poet", born: [1943], died: [2016, "03-12"] },
  { wd: "Q3348651", slug: "al-mahmud", bn: "আল মাহমুদ", en: "Al Mahmud", bioBn: "বাংলাদেশের কবি ও কথাসাহিত্যিক", bioEn: "Bangladeshi poet and novelist", born: [1936, "07-11"], died: [2019, "02-15"] },
  { wd: "Q6956765", slug: "nabarun-bhattacharya", bn: "নবারুণ ভট্টাচার্য", en: "Nabarun Bhattacharya", bioBn: "ভারতীয় বাঙালি কবি ও কথাসাহিত্যিক", bioEn: "Bengali poet and novelist from India", born: [1948, "06-23"], died: [2014, "07-31"] },
  { wd: "Q4281153", slug: "joy-goswami", bn: "জয় গোস্বামী", en: "Joy Goswami", bioBn: "ভারতীয় বাঙালি কবি", bioEn: "Bengali poet from India", born: [1954, "11-10"] },
  { wd: "Q4803209", slug: "asad-chowdhury", bn: "আসাদ চৌধুরী", en: "Asad Chowdhury", bioBn: "বাংলাদেশের কবি", bioEn: "Bangladeshi poet", born: [1943, "02-11"], died: [2023, "10-05"] },
  { wd: "Q7660443", slug: "syed-shamsul-haque", bn: "সৈয়দ শামসুল হক", en: "Syed Shamsul Haque", bioBn: "বাংলাদেশের কবি, নাট্যকার ও ঔপন্যাসিক", bioEn: "Bangladeshi poet, playwright and novelist", born: [1935, "12-27"], died: [2016, "09-27"] },
  { wd: "Q4914503", slug: "binoy-majumdar", bn: "বিনয় মজুমদার", en: "Binoy Majumdar", bioBn: "ভারতীয় বাঙালি কবি", bioEn: "Bengali poet from India", born: [1934, "09-17"], died: [2006, "12-11"] },
  { wd: "Q7488743", slug: "shankha-ghosh", bn: "শঙ্খ ঘোষ", en: "Shankha Ghosh", bioBn: "ভারতীয় বাঙালি কবি ও প্রাবন্ধিক", bioEn: "Bengali poet and essayist from India", born: [1932, "02-05"], died: [2021, "04-21"] },
  { slug: "bhaskar-chakraborty", bn: "ভাস্কর চক্রবর্তী", en: "Bhaskar Chakraborty", bioBn: "ভারতীয় বাঙালি কবি", bioEn: "Bengali poet from India" },
  { wd: "Q61623264", slug: "sadat-hossain", bn: "সাদাত হোসাইন", en: "Sadat Hossain", bioBn: "বাংলাদেশের লেখক ও নির্মাতা", bioEn: "Bangladeshi writer and film-maker", born: [1984, "06-29"] },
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
  ["honesty", "সততা", "Honesty"],
  ["forgiveness", "ক্ষমা", "Forgiveness"],
  ["peace", "শান্তি", "Peace"],
  ["women", "নারী", "Women"],
  ["equality", "সাম্য", "Equality"],
  ["sorrow", "কষ্ট", "Sorrow"],
  ["character", "চরিত্র", "Character"],
  ["youth", "তারুণ্য", "Youth"],
  ["dream", "স্বপ্ন", "Dreams"],
  ["parents", "মা-বাবা", "Parents"],
  ["moderation", "পরিমিতি", "Moderation"],
  ["death", "মৃত্যু", "Death"],
  ["pride", "অহংকার", "Pride"],
  ["proverb", "প্রবাদ", "Proverbs"],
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
  // Only these still wait for the facts: the team has not written anything about them.
  const bare = new Set((await db.select({ id: s.quoteAuthors.id }).from(s.quoteAuthors).where(and(isNull(s.quoteAuthors.bioBn), isNull(s.quoteAuthors.bioEn)))).map((a) => a.id));
  const fresh: (typeof s.quoteAuthors.$inferInsert)[] = [];
  for (const a of AUTHORS) {
    const names = { nameBn: a.bn, nameEn: a.en, aliases: a.also ?? [] };
    const facts = { ...names, bioBn: a.bioBn, bioEn: a.bioEn, bornYear: a.born?.[0] ?? null, bornDay: a.born?.[1] ?? null, diedYear: a.died?.[0] ?? null, diedDay: a.died?.[1] ?? null, ...(a.quiet && { quiet: true }) };
    const id = authorKeys(names).map((k) => known.get(k)).find(Boolean);
    if (!id) {
      const made = crypto.randomUUID();
      fresh.push({ id: made, slug: a.slug, ...facts });
      for (const k of authorKeys(names)) known.set(k, made);
      // An author made from a quote's name alone gets the rest; anything the team wrote stays.
    } else if (bare.has(id)) await db.update(s.quoteAuthors).set(facts).where(sql`${s.quoteAuthors.id} = ${id} and ${s.quoteAuthors.bioBn} is null and ${s.quoteAuthors.bioEn} is null`);
  }
  let added = 0;
  await inPieces(fresh, async (x) => (added += (await db.insert(s.quoteAuthors).values(x).onConflictDoNothing().returning({ id: s.quoteAuthors.id })).length));
  await db.insert(s.quoteTags).values(TAGS.map(([slug, nameBn, nameEn]) => ({ slug, nameBn, nameEn }))).onConflictDoNothing();
  await db.execute(sql`
    update quotes q set tags = array(select jsonb_array_elements_text(t.value))
    from jsonb_each(${JSON.stringify(FIRST_TAGS)}::text::jsonb) t
    where q.text = t.key and cardinality(q.tags) = 0`)
  const tied = await linkQuotes(db);
  console.log(`✓ quote authors: ${added} new, ${tied} quotes tied to their author`);
  const starts = await quoteStarts(db);
  if (starts) console.log(`✓ quote priorities: ${starts} starting numbers`);
}
