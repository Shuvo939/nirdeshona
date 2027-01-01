import { ictBn, type IctLabels } from "./ict";
import { proText } from "./ict-pro";
import { over, type Deep } from "./labels";

/*
 * What the HSC English 2nd Paper course calls differently from the kit's own words (lib/i18n/ict.ts):
 * a "chapter" is a module, the playground is the writing studio, and the tests follow the English paper.
 */
const bn: Deep<IctLabels> = {
  title: "HSC English 2nd",
  menuDesc: "প্রতিটি প্রশ্নের আলাদা অধ্যায়, grammar ল্যাব আর লেখার স্টুডিও",
  name: "HSC English 2nd Paper",
  tagline: "নিয়ম বোঝো, ল্যাবে চালিয়ে দেখো, বোর্ড-ধাঁচে অনুশীলন করো।",
  text: "বোর্ড প্রশ্নের প্রতিটি অংশের জন্য আলাদা অধ্যায়: বাংলায় ব্যাখ্যা, ইংরেজিতে উদাহরণ, নিজে করে দেখার ল্যাব আর উত্তরের সাথে কারণ।",
  enNote: "The rules are explained in Bangla; every example and exercise is in English.",
  app: {
    size: "{c}টি অধ্যায়, {l}টি পাঠ, {b}টি ল্যাব আর {q}টি প্রশ্ন",
    boardByChapter: "অধ্যায় ধরে",
    cqChapter: "অধ্যায় ধরে",
  },
  homeChapterPage: "অধ্যায়ে যা যা থাকছে",
  chapters: "অধ্যায়সমূহ",
  chapter: "অধ্যায়",
  chapterShort: "অধ্যায়",
  labNames: { marks: "Punctuation ল্যাব", vocab: "Synonym-Antonym স্টুডিও", words: "Preposition-এর তালিকা", connector: "Connector ল্যাব", modifier: "Modifier বিল্ডার", link: "Pronoun ল্যাব", narration: "Narration মেশিন", change: "Sentence বদলের ল্যাব", sentence: "Sentence বিশ্লেষক", tense: "Tense-এর সময়রেখা", article: "Article ল্যাব", preposition: "Preposition ল্যাব", verb: "Verb ল্যাব" },
  labText: { marks: "শব্দ ছুঁয়ে কমা, quotation আর capital letter বসাও। এক চিহ্নে অর্থ কীভাবে বদলায়, সঙ্গে সঙ্গে দেখো।", words: "Appropriate Preposition, কোনটি কোন বোর্ডে কতবার এসেছে তার হিসাবসহ। খোঁজো, কঠিনগুলো আলাদা রাখো, লিখে অনুশীলন করো।", vocab: "বোর্ড, কলেজ ও মডেল প্রশ্নে আসা শব্দ। খোঁজো, আসল বোর্ড প্রশ্ন দাও, নিজের মতো পরীক্ষা সাজাও, আর ভোলার আগেই রিভিশন দাও।", connector: "দুটি sentence-এর মাঝে connector বসাও। Sentence-টি কীভাবে জুড়ল আর মানে কী দাঁড়াল, সঙ্গে সঙ্গে দেখো।", modifier: "ছোট একটি sentence নাও, শব্দ আর phrase একটি একটি করে ঠিক জায়গায় বসাও। কোনটি noun-এর আগে, কোনটি পরে, দেখো।", link: "pronoun-এ চাপ দাও, তারপর যে noun-এর বদলে বসেছে তাতে। তীর টেনে দেখো কে কার সাথে যুক্ত, আর কোথায় বোঝা যায় না।", narration: "কে, কাকে, কী বলছে বেছে নাও। reporting verb, pronoun, tense আর সময়ের শব্দ ধাপে ধাপে বদলাতে দেখো।", change: "Voice আর degree নিজে বদলে দেখো। একটি কথা simple, complex, compound, negative আর প্রশ্নে কেমন হয়, তাও দেখো।", sentence: "Sentence-এর শব্দ বা অংশ ছুঁয়ে দেখো কোনটির কী কাজ, আর কেন। নিজে চিনে মিলিয়েও দেখা যায়।", tense: "বারোটি tense সময়রেখায় দেখো। সময়ের শব্দ লিখে জেনে নাও কোন tense, আর কাছাকাছি দুটি tense পাশাপাশি মেলাও।", article: "যেকোনো শব্দ লেখো, কানে শুনে a না an ঠিক করো। তারপর sentence দেখে বেছে নাও কোন article, আর কেন।", preposition: "একটি শব্দ লেখো, তার preposition, অর্থ আর sentence দেখো। সময়ের at, on, in আর জায়গার ছবিও আছে।", verb: "যেকোনো verb লেখো। প্রতিটি tense-এ, active আর passive-এ তার রূপ দেখো, আর ফাঁকের আগের শব্দ বদলে দেখো।" },
  labs: "Grammar ল্যাব",
  labsText: "Sentence বিশ্লেষণ, tense-এর সময়রেখা, verb-এর রূপ, নিজের হাতে বদলে দেখো।",
  playground: "লেখার স্টুডিও",
  playgroundText: "Letter, e-mail, report, paragraph আর composition ধাপে ধাপে লেখো।",
  challenges: "চ্যালেঞ্জ",
  challengesText: "৫ মিনিটে ২০টি প্রশ্ন, দেখো কত দ্রুত ঠিক করতে পারো।",
  practice: "অধ্যায়ভিত্তিক পরীক্ষা",
  practiceText: "বোর্ড-ধাঁচের সেট, উত্তরের সাথে নিয়ম ও কারণ।",
  practiceBtn: "এই অধ্যায়ের সেট",
  boardBtn: "বোর্ড প্রশ্ন অনুশীলন",
  tutorText: "নিয়ম, sentence বা লেখা, যেখানে আটকে যাও, জিজ্ঞেস করো। উত্তর না দিয়ে শেখায়।",
  objectives: "এই অধ্যায় শেষে তুমি পারবে",
  backToChapter: "অধ্যায়ে ফিরে যাও",
  testsPage: {
    text: "পুরো ১০০ নম্বরের মডেল টেস্ট, grammar-এর সেট আর লেখার পরীক্ষা।",
    modelText: "Grammar ৬০ আর লেখা ৪০, মোট ১০০ নম্বর, ৩ ঘণ্টা।",
    chapterTitle: "অধ্যায়ভিত্তিক সেট",
    chapterTest: "অধ্যায় টেস্ট",
  },
  left: {
    chapterCheck: "অধ্যায় যাচাই দাওনি",
    chapterCheckText: "বোর্ডের ধাঁচে একটি পুরো প্রশ্ন",
    nChecks: "{n}টি অধ্যায় যাচাই বাকি",
  },
  tools: {
    searchHint: "পাঠ, নিয়ম বা ল্যাব",
    searchIdeas: ["since", "had better", "passive", "gerund", "as if", "lest"],
    terms: "নিয়ম ও সংজ্ঞা",
    chapter: "অধ্যায়",
    chapterN: "অধ্যায় {n}",
    studyTabs: { formula: "গঠন" },
    set: {
      revisionText: "শুধু নিয়ম, গঠন, ছক, মূল কথা ও টিপস",
      fullText: "ব্যাখ্যা, ছবি, ল্যাব ও অনুশীলনসহ সব",
      boardText: "পাঠের শেষে বোর্ড প্রশ্ন দেখাও",
    },
    revisionOn: "রিভিশন মোড চালু: শুধু নিয়ম, গঠন, ছক আর মূল কথা দেখছ।",
  },
  shell: { code: "স্টুডিও", footer: "এইচএসসি ইংরেজি ২য় পত্র, নির্দেশনা কোর্স" },
  pro: { text: proText("eng2", "bn") },
  chapterCheck: {
    timed: "বোর্ড-ধাঁচের পূর্ণ সেট",
    title: "অধ্যায় {n} যাচাই",
    text: "বোর্ড যেভাবে প্রশ্ন দেয়, ঠিক সেভাবে একটি পুরো প্রশ্ন। প্রতিবার নতুন প্রশ্ন, ৬০% পেলে অধ্যায়টা পাকা।",
    nextTitle: "এরপর অধ্যায় {n}",
    startNext: "অধ্যায় {n} শুরু করো",
    lastTitle: "সব অধ্যায় শেষ",
    whole: "পুরো অধ্যায় যাচাই",
  },
  assess: "অধ্যায় মূল্যায়ন",
  assessText: "এই অধ্যায়ের প্রশ্নটি বোর্ড যেভাবে দেয়, ঠিক সেভাবে।",
  examText: "মোট ১০০ নম্বর, ৩ ঘণ্টা: grammar ৬০ (১২টি প্রশ্ন, প্রতিটি ৫) আর লেখা ৪০ (letter বা e-mail ৮, report ৮, paragraph ১০, composition ১৪)।",
};

const en: Deep<IctLabels> = {
  title: "HSC English 2nd",
  menuDesc: "A chapter for every question, grammar labs and a writing studio",
  name: "HSC English 2nd Paper",
  tagline: "Learn the rule, try it in the lab, practise it as the board asks it.",
  text: "One chapter for every question of the board paper: rules explained in Bangla, examples in English, labs to try and a reason with every answer.",
  enNote: "The rules are explained in Bangla; every example and exercise is in English.",
  app: { size: "{c} chapters, {l} lessons, {b} labs and {q} questions" },
  chapters: "Chapters",
  chapter: "Chapter",
  chapterShort: "Chapter",
  homeChapterPage: "In this chapter",
  labNames: { marks: "Punctuation lab", vocab: "Synonym and antonym studio", words: "Preposition list", connector: "Connector lab", modifier: "Modifier builder", link: "Pronoun lab", narration: "Narration machine", change: "Transformation lab", sentence: "Sentence lab", tense: "Tense timeline", article: "Article lab", preposition: "Preposition lab", verb: "Verb lab" },
  labText: { marks: "Touch the words to put commas, speech marks and capitals, and see at once how one mark changes the meaning.", words: "Appropriate prepositions, with the boards and years each came in. Search, keep the hard ones apart, practise by writing.", vocab: "Words asked in board, college and model papers: search them, answer a real board question, set your own test, and revise before you forget.", connector: "Put a connector between two sentences and see at once how they join and what it now means.", modifier: "Take a bare sentence and put words and phrases in their places, one by one. See what stands before the noun and what after.", link: "Touch a pronoun, then the noun it stands for. An arrow joins them; say so where nobody can tell.", narration: "Choose who says what to whom and watch the reporting verb, pronoun, tense and time change in turn.", change: "Change voice and degree yourself, and see one idea as simple, complex, compound, negative and a question.", sentence: "Touch a word or a part of a sentence and see its job and why, or name the jobs yourself.", tense: "The twelve tenses on a line of time, the tense a time phrase asks for, and easily confused tenses side by side.", article: "Put any word to the ear, a or an; then choose the article of a sentence and see why.", preposition: "The preposition a word takes, at / on / in for a time, and pictures of place and movement.", verb: "Any verb in every tense, active and passive, and the form asked for by the word before a gap." },
  labs: "Grammar labs",
  labsText: "Put in a word of your own and watch what changes.",
  playground: "Writing studio",
  playgroundText: "Letters, e-mails, reports, paragraphs and compositions, step by step.",
  challenges: "Challenges",
  challengesText: "20 questions in 5 minutes.",
  objectives: "After this chapter you can",
  testsPage: { text: "Grammar sets, writing papers and full model tests of 100 marks.", modelText: "Grammar 60 and writing 40, 100 marks in 3 hours.", chapterTitle: "Sets by chapter", chapterTest: "Chapter test" },
  tools: { chapter: "Chapter", chapterN: "Chapter {n}", searchHint: "A lesson, rule or lab", searchIdeas: ["since", "had better", "passive", "gerund", "as if", "lest"] },
  shell: { code: "Studio", footer: "HSC English 2nd Paper, a Nirdeshona course" },
  pro: { text: proText("eng2", "en") },
  chapterCheck: { timed: "Full sets in the board's style", title: "Chapter {n} check", text: "One whole question, asked just as the board asks it. A new one each time; 60% settles the chapter.", nextTitle: "Next: chapter {n}", startNext: "Start chapter {n}", lastTitle: "Every chapter done", whole: "Check the whole chapter" },
  assess: "Chapter assessment",
  assessText: "The chapter's question, asked just as the board asks it.",
  examText: "100 marks in 3 hours: grammar 60 (12 questions of 5) and writing 40 (letter or e-mail 8, report 8, paragraph 10, composition 14).",
};

/** The labels of the course, from the kit's labels in the same language. */
export const eng2Labels = (kit: typeof ictBn, lang: "bn" | "en"): IctLabels => over(kit, lang === "bn" ? bn : en);
