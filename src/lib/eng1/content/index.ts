import type { Chapter } from "@/lib/ict/types";

import { clozeBox } from "./cloze-box";
import { clozeOpen } from "./cloze-open";
import { foundation } from "./foundation";
import { lifestyle } from "./lifestyle-b";
import { mcqShort } from "./mcq-short";
import { paragraph } from "./paragraph";
import { rearranging } from "./rearranging";
import { summing } from "./summing";
import { transfer } from "./transfer";

/*
 * HSC English 1st Paper (code 107): units 0 to 12 are the exam (foundation, questions 1 to 11, strategy), 13 to 25 the book, English
 * For Today. A unit without lessons is not written yet and shows "আসছে". Marks and sources: docs/ENGLISH1.md.
 */
type Row = [slug: string, title: string, en: string, marks: number, blurb: string, objectives: string[]];

const ROWS: Row[] = [
  ["foundation", "ভিত্তি: passage পড়া ও বাক্য গড়া", "Foundation", 0, "একদম শুরু থেকে। ইংরেজি passage দেখলে যাদের ভয় লাগে, তারা এখান থেকে শুরু করো।", ["অচেনা শব্দ থাকলেও passage-এর মূল কথা ধরতে", "নিজের ভাষায় ছোট শুদ্ধ বাক্য লিখতে"]],
  ["mcq-short-questions", "MCQ ও ছোট প্রশ্ন", "MCQ and short questions", 15, "Passage পড়ে পাঁচটি MCQ আর পাঁচটি ছোট প্রশ্ন।", ["উত্তরের জায়গা passage-এ দ্রুত খুঁজে পেতে", "নিজের ভাষায় দুই-তিন বাক্যে উত্তর লিখতে"]],
  ["information-transfer", "Information transfer ও flow chart", "Information transfer and flow chart", 10, "Passage থেকে তথ্য তুলে ছক বা flow chart পূরণ।", ["দরকারি তথ্যটুকু আলাদা করতে", "সব ঘর একই গঠনে লিখতে"]],
  ["summary", "Summary", "Summary", 10, "পুরো passage-এর মূল কথা অল্প কয়েক বাক্যে, নিজের ভাষায়।", ["মূল কথা আর উদাহরণ আলাদা করতে", "এক-তৃতীয়াংশে লেখা নামিয়ে আনতে"]],
  ["cloze-with-clues", "Cloze test, শব্দ দেওয়া থাকে", "Cloze test with clues", 5, "বাক্সের শব্দ বেছে দশটি ফাঁক পূরণ।", ["ফাঁকে কোন parts of speech লাগবে বুঝতে", "মানে আর গঠন মিলিয়ে শব্দ বাছতে"]],
  ["cloze-without-clues", "Cloze test, শব্দ দেওয়া থাকে না", "Cloze test without clues", 10, "কোনো শব্দ দেওয়া নেই, আগে-পরে দেখে নিজেই ঠিক শব্দ বসানো।", ["collocation ও preposition দেখে শব্দ আন্দাজ করতে", "একাধিক ঠিক উত্তরের মধ্যে সেরাটি বাছতে"]],
  ["rearranging", "Rearranging: এলোমেলো বাক্য সাজানো", "Rearranging", 10, "দশটি এলোমেলো বাক্য ঠিক ক্রমে সাজানো। নিয়ম জানলে পুরো নম্বর।", ["প্রথম ও শেষ বাক্য চিনতে", "নাম, সময়, ঘটনা আর connector ধরে জোড়া বাঁধতে", "৮ মিনিটে দশটি বাক্য সাজাতে"]],
  ["paragraph", "Paragraph", "Paragraph", 10, "নির্দিষ্ট ধরনে একটি অনুচ্ছেদ: তুলনা, কারণ ও ফল, তালিকা বা বর্ণনা।", ["topic sentence দিয়ে শুরু করতে", "ধরন অনুযায়ী সাজাতে"]],
  ["completing-story", "Completing story", "Completing story", 7, "শুরুটা দেওয়া থাকে, বাকি গল্প তোমার।", ["গল্পকে মোড় ও শেষ দিতে", "অতীত কালের verb ঠিক রাখতে"]],
  ["informal-letter-email", "Informal letter ও email", "Informal letter and email", 5, "বন্ধু বা আপনজনকে চিঠি বা ইমেইল।", ["ঘরোয়া চিঠির কাঠামো মনে রাখতে", "সহজ আন্তরিক ভাষায় লিখতে"]],
  ["graph-chart", "Graph ও chart", "Describing graphs and charts", 10, "ছবি বা ছকের তথ্য ভাষায় বলা।", ["মূল প্রবণতা এক বাক্যে বলতে", "বাড়া-কমা আর তুলনার শব্দ ঠিক বসাতে"]],
  ["theme", "Theme", "Theme writing", 8, "গল্প বা কবিতার মূল ভাব কয়েক বাক্যে।", ["কাহিনি আর ভাব আলাদা করতে", "কবি বা লেখকের বার্তা নিজের ভাষায় লিখতে"]],
  ["exam-strategy", "পরীক্ষার কৌশল", "Exam strategy", 0, "৩ ঘণ্টা ভাগ করা, কোনটি আগে, খাতা সাজানো।", ["১১টি প্রশ্নের সময় ভাগ করতে", "শেষ সপ্তাহের রিভিশন সাজাতে"]],
  ["education-and-life", "শিক্ষা ও জীবন", "Education and Life", 0, "The Parrot's Tale, Education and Technology, Children in School, Civic Engagement.", ["চারটি পাঠের মূল কথা বলতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["art-and-craft", "শিল্প ও কারুশিল্প", "Art and Craft", 0, "What is Beauty?, Folk Music, Art, Craft.", ["সৌন্দর্য, লোকগান ও কারুশিল্প নিয়ে লিখতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["myths-and-literature", "পুরাণ ও সাহিত্য", "Myths and Literature", 0, "Myths of Bengal, Icarus, The Legend of Gazi, Khona.", ["চারটি কাহিনি ক্রমে বলতে", "কাহিনি থেকে theme লিখতে"]],
  ["history", "ইতিহাস", "History", 0, "July Uprising, Transformative Speeches, Great Women.", ["ঘটনা ও মানুষ ঠিকভাবে মনে রাখতে", "ইতিহাসের passage থেকে তথ্য তুলতে"]],
  ["human-rights", "মানবাধিকার", "Human Rights", 0, "অধিকার নিয়ে পাঁচটি পাঠ, Coal Miners আর Frederick Douglass পর্যন্ত।", ["অধিকারের মূল শব্দগুলো ব্যবহার করতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["dreams", "স্বপ্ন", "Dreams", 0, "What is a Dream?, Dreams in Literature.", ["স্বপ্ন নিয়ে লেখা ও কবিতা বুঝতে", "কবিতার theme লিখতে"]],
  ["youthful-achievers", "তরুণদের জয়", "Youthful Achievers", 0, "Brojen Das, পাহাড় জয় আর অপরাজেয় মেয়েরা।", ["জীবনী থেকে তথ্য তুলতে", "কারও সাফল্য নিয়ে paragraph লিখতে"]],
  ["relationships", "সম্পর্ক", "Relationships", 0, "Family Relationship, Warmth in Relationships, A Mother in Mannville, Love.", ["গল্পের চরিত্র ও ভাব বুঝতে", "theme ও summary লিখতে"]],
  ["adolescence", "কৈশোর", "Adolescence", 0, "কৈশোরের ঝড়ঝাপটা, সমস্যা, Shilpi-র গল্প আর bullying-কে না বলা।", ["কৈশোরের বদল ও সমস্যা নিয়ে লিখতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["lifestyle", "জীবনযাপন", "Lifestyle", 0, "আদবকায়দা, অনলাইন শিষ্টাচার, খাবার, সুস্থতা আর কেনার নেশা।", ["পাঁচটি পাঠের মূল কথা নিজের ভাষায় বলতে", "MCQ, ছোট প্রশ্ন, flow chart ও summary লিখতে", "৭০টির বেশি নতুন শব্দ বাক্যে ব্যবহার করতে"]],
  ["peace-and-conflict", "শান্তি ও সংঘাত", "Peace and Conflict", 0, "সংঘাত নিয়ে কবিতা, The Old Man at the Bridge, গাজার গল্প, ছবিতে মতামত।", ["কবিতা ও গল্পের ভাব বুঝতে", "theme লিখতে"]],
  ["environment-and-nature", "পরিবেশ ও প্রকৃতি", "Environment and Nature", 0, "পানি, Greta Thunberg, বিপন্ন প্রাণী, পরিবেশের ন্যায়বিচার।", ["পরিবেশের passage থেকে তথ্য তুলতে", "কারণ ও ফল নিয়ে লিখতে"]],
  ["reading-for-pleasure", "আনন্দের পড়া", "Reading for Pleasure", 0, "Sultana's Dream, Thank You, Ma'am, Toba Tek Singh, তিনটি কবিতা আর একটি নাটক।", ["পুরো গল্প ও নাটক উপভোগ করতে", "মূল ভাব কয়েক বাক্যে বলতে"]],
];

/** The same numbers as MARKS (../kit.ts), which the site reads. */
export const ROW_MARKS = ROWS.map((r) => r[3]);

/** The lessons that are written, by unit number. */
const WRITTEN: Record<number, Pick<Chapter, "lessons" | "labs"> | undefined> = { 0: foundation, 1: mcqShort, 2: transfer, 3: summing, 4: clozeBox, 5: clozeOpen, 6: rearranging, 7: paragraph, 22: lifestyle };

export const UNITS: Chapter[] = ROWS.map(([slug, title, en, marks, blurb, objectives], n) => ({
  n,
  slug,
  title,
  en,
  blurb,
  intro: marks ? `${blurb} বোর্ড পরীক্ষায় ${marks.toLocaleString("bn-BD")} নম্বর।` : blurb,
  objectives,
  labs: [],
  lessons: [],
  ...WRITTEN[n],
}));
