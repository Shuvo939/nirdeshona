import type { Chapter } from "@/lib/ict/types";

import { clozeBox } from "./cloze-box";
import { clozeOpen } from "./cloze-open";
import { foundation } from "./foundation";
import { graph } from "./graph";
import { informal } from "./informal";
import { achievers } from "./achievers";
import { artAndCraft } from "./art-b";
import { education } from "./education-b";
import { dreams } from "./dreams";
import { history } from "./history";
import { adolescence } from "./teens";
import { environment } from "./nature-b";
import { pleasure } from "./pleasure-b";
import { peaceAndConflict } from "./peace-b";
import { relationships } from "./relations";
import { humanRights } from "./rights-b";
import { lifestyle } from "./lifestyle-b";
import { mythsAndLiterature } from "./myth-b";
import { mcqShort } from "./mcq-short";
import { paragraph } from "./paragraph";
import { rearranging } from "./rearranging";
import { story } from "./story";
import { summing } from "./summing";
import { strategy } from "./strategy";
import { theme } from "./theme";
import { transfer } from "./transfer";

/*
 * HSC English 1st Paper (code 107): units 0 to 12 are the exam (foundation, questions 1 to 11, strategy), 13 to 25 the book, English
 * For Today. A unit without lessons is not written yet and shows "আসছে". Marks and sources: docs/ENGLISH1.md.
 */
type Row = [slug: string, title: string, en: string, marks: number, blurb: string, objectives: string[]];

const ROWS: Row[] = [
  ["foundation", "Basic English", "Basic English", 0, "একদম শুরু থেকে। ইংরেজি passage দেখলে যাদের ভয় লাগে, তারা এখান থেকে শুরু করো।", ["অচেনা শব্দ থাকলেও passage-এর মূল কথা ধরতে", "নিজের ভাষায় ছোট শুদ্ধ sentence লিখতে"]],
  ["mcq-short-questions", "MCQ and Short Questions", "MCQ and Short Questions", 15, "Passage পড়ে পাঁচটি MCQ আর পাঁচটি ছোট প্রশ্ন।", ["উত্তরের জায়গা passage-এ দ্রুত খুঁজে পেতে", "নিজের ভাষায় দুই-তিন sentence-এ উত্তর লিখতে"]],
  ["information-transfer", "Information Transfer and Flow Chart", "Information Transfer and Flow Chart", 10, "Passage থেকে তথ্য তুলে ছক বা flow chart পূরণ।", ["দরকারি তথ্যটুকু আলাদা করতে", "সব ঘর একই গঠনে লিখতে"]],
  ["summary", "Summary", "Summary", 10, "পুরো passage-এর মূল কথা অল্প কয়েক sentence-এ, নিজের ভাষায়।", ["মূল কথা আর উদাহরণ আলাদা করতে", "এক-তৃতীয়াংশে লেখা নামিয়ে আনতে"]],
  ["cloze-with-clues", "Cloze Test with Clues", "Cloze Test with Clues", 5, "বাক্সের শব্দ বেছে দশটি ফাঁক পূরণ।", ["ফাঁকে কোন parts of speech লাগবে বুঝতে", "মানে আর গঠন মিলিয়ে শব্দ বাছতে"]],
  ["cloze-without-clues", "Cloze Test without Clues", "Cloze Test without Clues", 10, "কোনো শব্দ দেওয়া নেই, আগে-পরে দেখে নিজেই ঠিক শব্দ বসানো।", ["collocation ও preposition দেখে শব্দ আন্দাজ করতে", "একাধিক ঠিক উত্তরের মধ্যে সেরাটি বাছতে"]],
  ["rearranging", "Rearranging", "Rearranging", 10, "দশটি এলোমেলো sentence ঠিক ক্রমে সাজানো। নিয়ম জানলে পুরো নম্বর।", ["প্রথম ও শেষ sentence চিনতে", "নাম, সময়, ঘটনা আর connector ধরে জোড়া বাঁধতে", "৮ মিনিটে দশটি sentence সাজাতে"]],
  ["paragraph", "Paragraph Writing", "Paragraph Writing", 10, "নির্দিষ্ট ধরনে একটি paragraph: তুলনা, কারণ ও ফল, তালিকা বা বর্ণনা।", ["topic sentence দিয়ে শুরু করতে", "ধরন অনুযায়ী সাজাতে"]],
  ["completing-story", "Completing Story", "Completing Story", 7, "শুরুটা দেওয়া থাকে, বাকি গল্প তোমার।", ["গল্পকে মোড় ও শেষ দিতে", "অতীত কালের verb ঠিক রাখতে"]],
  ["informal-letter-email", "Informal Letter and E-mail", "Informal Letter and E-mail", 5, "বন্ধু বা আপনজনকে চিঠি বা ইমেইল।", ["ঘরোয়া চিঠির কাঠামো মনে রাখতে", "সহজ আন্তরিক ভাষায় লিখতে"]],
  ["graph-chart", "Describing Graphs and Charts", "Describing Graphs and Charts", 10, "ছবি বা ছকের তথ্য ভাষায় বলা।", ["মূল প্রবণতা এক sentence-এ বলতে", "বাড়া-কমা আর তুলনার শব্দ ঠিক বসাতে"]],
  ["theme", "Theme Writing", "Theme Writing", 8, "গল্প বা কবিতার মূল ভাব কয়েক sentence-এ।", ["কাহিনি আর ভাব আলাদা করতে", "কবি বা লেখকের বার্তা নিজের ভাষায় লিখতে"]],
  ["exam-strategy", "Exam Strategy: পরীক্ষার কৌশল", "Exam Strategy", 0, "৩ ঘণ্টা ভাগ করা, কোনটি আগে, খাতা সাজানো।", ["১১টি প্রশ্নের সময় ভাগ করতে", "শেষ সপ্তাহের রিভিশন সাজাতে"]],
  ["education-and-life", "Education and Life", "Education and Life", 0, "The Parrot's Tale, Education and Technology, Children in School, Civic Engagement.", ["চারটি পাঠের মূল কথা বলতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["art-and-craft", "Art and Craft", "Art and Craft", 0, "What is Beauty?, Folk Music, Art, Craft.", ["সৌন্দর্য, লোকগান ও কারুশিল্প নিয়ে লিখতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["myths-and-literature", "Myths and Literature", "Myths and Literature", 0, "Myths of Bengal, Icarus, The Legend of Gazi, Khona.", ["চারটি কাহিনি ক্রমে বলতে", "কাহিনি থেকে theme লিখতে"]],
  ["history", "History", "History", 0, "July Uprising, Transformative Speeches, Great Women.", ["ঘটনা ও মানুষ ঠিকভাবে মনে রাখতে", "ইতিহাসের passage থেকে তথ্য তুলতে"]],
  ["human-rights", "Human Rights", "Human Rights", 0, "অধিকার নিয়ে পাঁচটি পাঠ, Coal Miners আর Frederick Douglass পর্যন্ত।", ["অধিকারের মূল শব্দগুলো ব্যবহার করতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["dreams", "Dreams", "Dreams", 0, "What is a Dream?, Dreams in Literature.", ["স্বপ্ন নিয়ে লেখা ও কবিতা বুঝতে", "কবিতার theme লিখতে"]],
  ["youthful-achievers", "Youthful Achievers", "Youthful Achievers", 0, "Brojen Das, পাহাড় জয় আর অপরাজেয় মেয়েরা।", ["জীবনী থেকে তথ্য তুলতে", "কারও সাফল্য নিয়ে paragraph লিখতে"]],
  ["relationships", "Relationships", "Relationships", 0, "Family Relationship, Warmth in Relationships, A Mother in Mannville, Love.", ["গল্পের চরিত্র ও ভাব বুঝতে", "theme ও summary লিখতে"]],
  ["adolescence", "Adolescence", "Adolescence", 0, "কৈশোরের ঝড়ঝাপটা, সমস্যা, Shilpi-র গল্প আর bullying-কে না বলা।", ["কৈশোরের বদল ও সমস্যা নিয়ে লিখতে", "পাঠ থেকে আসা প্রশ্নের উত্তর লিখতে"]],
  ["lifestyle", "Lifestyle", "Lifestyle", 0, "আদবকায়দা, অনলাইন শিষ্টাচার, খাবার, সুস্থতা আর কেনার নেশা।", ["পাঁচটি পাঠের মূল কথা নিজের ভাষায় বলতে", "MCQ, ছোট প্রশ্ন, flow chart ও summary লিখতে", "৭০টির বেশি নতুন শব্দ sentence-এ ব্যবহার করতে"]],
  ["peace-and-conflict", "Peace and Conflict", "Peace and Conflict", 0, "সংঘাত নিয়ে কবিতা, The Old Man at the Bridge, গাজার গল্প, ছবিতে মতামত।", ["কবিতা ও গল্পের ভাব বুঝতে", "theme লিখতে"]],
  ["environment-and-nature", "Environment and Nature", "Environment and Nature", 0, "পানি, Greta Thunberg, বিপন্ন প্রাণী, পরিবেশের ন্যায়বিচার।", ["পরিবেশের passage থেকে তথ্য তুলতে", "কারণ ও ফল নিয়ে লিখতে"]],
  ["reading-for-pleasure", "Reading for Pleasure", "Reading for Pleasure", 0, "Sultana's Dream, Thank You, Ma'am, Toba Tek Singh, তিনটি কবিতা আর একটি নাটক।", ["পুরো গল্প ও নাটক উপভোগ করতে", "মূল ভাব কয়েক sentence-এ বলতে"]],
];

/** The same numbers as MARKS (../kit.ts), which the site reads. */
export const ROW_MARKS = ROWS.map((r) => r[3]);

/** The lessons that are written, by unit number. */
const WRITTEN: Record<number, Pick<Chapter, "lessons" | "labs"> | undefined> = { 0: foundation, 1: mcqShort, 2: transfer, 3: summing, 4: clozeBox, 5: clozeOpen, 6: rearranging, 7: paragraph, 8: story, 9: informal, 10: graph, 11: theme, 12: strategy, 13: education, 14: artAndCraft, 15: mythsAndLiterature, 16: history, 17: humanRights, 18: dreams, 19: achievers, 20: relationships, 21: adolescence, 23: peaceAndConflict, 24: environment, 25: pleasure, 22: lifestyle };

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
