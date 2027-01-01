import type { KitId } from "@/lib/course-kit/kit";

import type { Locale } from "./config";
import { ICT_FEATURES, type FeatureId } from "./ict-features";

/** What a course has instead of HSC ICT's; null: not a part of that course. */
type Own = Partial<Record<FeatureId, { bn: [title: string, text: string, how: string]; en: [title: string, text: string, how: string] } | null>>;
const ENG2: Own = {
  board: null,
  written: null,
  lesson: {
    bn: ["ধাপে ধাপে পাঠ", "এক পাঠে এক নিয়ম: বাংলায় সহজ ব্যাখ্যা, ইংরেজিতে উদাহরণ, ব্যতিক্রম, বোর্ডে যেভাবে আসে আর সাধারণ ভুল।", "নিচের “পরের” বোতামে একটার পর একটা পাঠ খুলবে; অধ্যায় শেষে যাচাই।"],
    en: ["Step-by-step lessons", "One rule in one lesson: a plain Bangla explanation, English examples, exceptions, how the board asks it and common mistakes.", "“Next” at the bottom opens one lesson after another; each chapter ends with a check."],
  },
  contents: {
    bn: ["পাঠ্যক্রম", "১৮টি অধ্যায়ের সব পাঠ আর যাচাই এক তালিকায়। শেষ করা পাঠে টিক থাকে।", "ওপরে বাঁয়ে তালিকার চিহ্নে চাপো।"],
    en: ["Contents", "Every lesson and check of the 18 chapters in one list, with ticks on what you finished.", "Tap the list icon at the top left."],
  },
  search: {
    bn: ["খোঁজো", "পাঠ, নিয়ম আর ল্যাব একসঙ্গে খোঁজো, বাংলা বা ইংরেজি যেকোনো শব্দে।", "ফোনে নিচের বারে, কম্পিউটারে ওপরের বারে।"],
    en: ["Search", "Find lessons, rules and labs together, in Bangla or English.", "In the bottom bar on phones, the top bar on computers."],
  },
  check: {
    bn: ["পাঠের যাচাই", "প্রতি পাঠের শেষে শূন্যস্থান, লিখে উত্তর আর সাজানোর প্রশ্ন। ভুল হলে কোন নিয়মে ভুল, সেটাও বলে।", "পাঠের একদম শেষে, আগের চেষ্টার ফলসহ।"],
    en: ["Lesson checks", "Blanks, written answers and ordering after every lesson, with the rule behind each answer.", "At the end of a lesson, with the results of your earlier tries."],
  },
  tests: {
    bn: ["সেট ও পরীক্ষা", "বোর্ড-ধাঁচের পূর্ণ সেট, সঙ্গে সঙ্গে নম্বর আর প্রতিটি উত্তরের নিয়ম।", "ওপরের A+ চিহ্নে চাপো।"],
    en: ["Sets and tests", "Full sets in the board's style, marked at once with the rule behind every answer.", "Tap the A+ icon at the top."],
  },
  labs: {
    bn: ["Grammar ল্যাব", "নিজের sentence দাও, verb-এর রূপ বদলাও, tense সময়রেখায় দেখো।", "নিচের বারে “ল্যাব”, অথবা পাঠের ভেতরের বোতামে।"],
    en: ["Grammar labs", "Put in a sentence of your own, change the verb and see the tense on a timeline.", "“Labs” in the bottom bar, or the buttons inside lessons."],
  },
  code: {
    bn: ["লেখার স্টুডিও", "Letter, e-mail, report, paragraph আর composition ধাপে ধাপে লেখো।", "নিচের বারে “স্টুডিও”।"],
    en: ["Writing studio", "Letters, e-mails, reports, paragraphs and compositions, step by step.", "“Studio” in the bottom bar."],
  },
  challenges: {
    bn: ["চ্যালেঞ্জ", "৫ মিনিটে ২০টি ছোট প্রশ্ন, দ্রুত আর ঠিক উত্তরের অভ্যাসের জন্য।", "নিচের বারে “চ্যালেঞ্জ”।"],
    en: ["Challenges", "20 short questions in 5 minutes, to get quick and right.", "“Challenges” in the bottom bar."],
  },
  tutor: {
    bn: ["দিশা", "দিশা, নির্দেশনার AI শিক্ষক। না বুঝলে লেখো বা ছবি দাও। নিয়ম বোঝায়, ইঙ্গিত দেয়, sentence-এর ভুল ধরে।", "পাঠের নিচের বারে “দিশা”।"],
    en: ["Disha", "Disha, Nirdeshona's AI teacher. Ask or send a photo when you are stuck: it explains the rule, hints and finds the mistake in a sentence.", "“Disha” in a lesson's bottom bar."],
  },
  study: {
    bn: ["রিভিশন", "পুরো কোর্সের নিয়ম, গঠন, ফ্ল্যাশকার্ড আর সারাংশ, পরীক্ষার আগের রাতের জন্য।", "আরও → রিভিশন।"],
    en: ["Revision", "Every rule, structure, flashcard and summary of the course, for the night before the exam.", "More → Revision."],
  },
};

const ENG1: Own = {
  ...ENG2,
  lesson: {
    bn: ["বইয়ের পাঠ ও প্রশ্নের পাঠ", "বইয়ের পাঠে মূল কথা, অংশ ধরে ব্যাখ্যা, শব্দ আর অনুশীলন। প্রশ্নের পাঠে নিয়ম, করে দেখানো উদাহরণ আর সাধারণ ভুল।", "নিচের “পরের পাঠ” চাপলে একটার পর একটা এগোও।"],
    en: ["Lessons on the book and on the questions", "The book: the main idea, part by part, words and practice. The questions: the rule, a worked example and common mistakes.", "“Next” at the bottom opens one lesson after another."],
  },
  contents: {
    bn: ["পাঠ্যক্রম", "বইয়ের ইউনিট আর পরীক্ষার প্রশ্ন, দুই ভাগে সব পাঠ এক তালিকায়। তোমার পরীক্ষার সাল বাছলে ইউনিট সেই বইয়ের ক্রমে সাজে।", "ওপরে বাঁয়ে তালিকার আইকনে চাপ দাও।"],
    en: ["Contents", "Every lesson in two parts, the book's units and the exam's questions. Choose your exam year and the units follow your book's order.", "Tap the list icon at the top left."],
  },
  search: {
    bn: ["খোঁজো", "পাঠ, শব্দ আর ল্যাব একসঙ্গে খোঁজো, বাংলা বা ইংরেজি যেকোনো শব্দে।", "ফোনে নিচের বারে, কম্পিউটারে ওপরের বারে।"],
    en: ["Search", "Find lessons, words and labs together, in Bangla or English.", "In the bottom bar on phones, the top bar on computers."],
  },
  check: {
    bn: ["পাঠের যাচাই", "প্রতি পাঠের শেষে MCQ, শূন্যস্থান, মেলানো আর সাজানোর প্রশ্ন, প্রতিটির কারণসহ।", "পাঠের একদম শেষে, আগের চেষ্টাগুলোর ফলও থাকে।"],
    en: ["Lesson checks", "MCQs, blanks, matching and ordering after every lesson, each with its reason.", "At the end of a lesson, with the results of your earlier tries."],
  },
  labs: {
    bn: ["ল্যাব", "এলোমেলো sentence টেনে সাজাও, তীর দেখে বোঝো কোন শব্দ কোন sentence-কে টানে।", "নিচের বারে “ল্যাব”, অথবা পাঠের ভেতরের বোতাম।"],
    en: ["Labs", "Drag mixed-up sentences into order and see by arrows which word pulls which.", "“Labs” in the bottom bar, or the buttons inside lessons."],
  },
  code: {
    bn: ["লেখার স্টুডিও", "Summary, paragraph, গল্প, চিঠি, graph আর theme ধাপে ধাপে লেখো।", "নিচের বারে “স্টুডিও”।"],
    en: ["Writing studio", "Summaries, paragraphs, stories, letters, graphs and themes, step by step.", "“Studio” in the bottom bar."],
  },
  tutor: {
    bn: ["দিশা", "দিশা, নির্দেশনার AI শিক্ষক। শব্দ, sentence বা পুরো passage, যেখানে আটকে যাও, জিজ্ঞেস করো।", "পাঠের নিচের বারে “দিশা”।"],
    en: ["Disha", "Disha, Nirdeshona's AI teacher. Ask about a word, a sentence or a whole paragraph.", "“Disha” in a lesson's bottom bar."],
  },
  study: {
    bn: ["রিভিশন", "পুরো কোর্সের শব্দ, গঠন, ফ্ল্যাশকার্ড আর মূল কথা, পরীক্ষার আগের রাতের জন্য।", "আরও → রিভিশন।"],
    en: ["Revision", "Every word, structure, flashcard and main idea of the course, for the night before the exam.", "More → Revision."],
  },
};
const OWN = { eng2: ENG2, eng1: ENG1 } satisfies Record<Exclude<KitId, "ict">, Own>;

/** The features of a course and the tour's words. */
export function featuresOf(kit: KitId, locale: Locale) {
  const F = ICT_FEATURES[locale];
  if (kit === "ict") return F;
  return {
    ...F,
    items: F.items.flatMap((f) => {
      const o = (OWN[kit] as Own)[f.id];
      if (o === null) return [];
      // The screen pictures are the ICT course's.
      return [{ ...f, shot: false, ...(o && { title: o[locale][0], text: o[locale][1], how: o[locale][2] }) }];
    }),
  };
}
