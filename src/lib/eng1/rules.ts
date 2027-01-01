import type { CheckId } from "@/lib/course-kit/write";

/* The rules behind the answers of questions 4 and 5, and the lessons that teach them and the parts of the writing questions. Safe for the browser. */
type Rule = { name: string; why: string; lesson: string };
const W = "what-the-gap-wants", F = "change-the-form", S = "small-words", M = "meaning-words";

export const CLUE_RULES: Record<string, Rule> = {
  noun: { name: "Noun", why: "Article, adjective বা preposition-এর পরে নাম লাগে, তাই শব্দটি noun হয়ে বসে।", lesson: W },
  adj: { name: "Adjective", why: "Noun-এর আগে বা be, become, seem-এর পরে গুণ বোঝানো শব্দ।", lesson: W },
  verb: { name: "Verb", why: "Subject-এর পরে কাজের শব্দ নেই, তাই এখানে verb।", lesson: W },
  adv: { name: "Adverb", why: "Verb বা adjective-কে বোঝাচ্ছে, তাই adverb, বেশির ভাগ -ly।", lesson: F },
  agree: { name: "Subject ও verb-এর মিল", why: "একজনের কথা ও present, তাই verb-এ s বা es।", lesson: F },
  past: { name: "Past form", why: "সময়টা অতীতের, তাই past form।", lesson: F },
  perfect: { name: "have / had + V3", why: "have, has বা had-এর পরে verb-এর তৃতীয় রূপ।", lesson: F },
  ing: { name: "-ing form", why: "Preposition বা কিছু verb-এর পরে, কিংবা চলমান কাজে -ing।", lesson: F },
  passive: { name: "be + V3", why: "কাজটি subject-এর ওপর হচ্ছে, তাই be-র পরে তৃতীয় রূপ।", lesson: F },
  plural: { name: "Plural", why: "একের বেশি, তাই noun-এ s বা es।", lesson: F },
  degree: { name: "Comparison", why: "than থাকলে comparative, the আর সবার মধ্যে হলে superlative।", lesson: F },
  prep: { name: "Preposition", why: "আগের বা পরের শব্দের সাথে এই preposition-ই বসে।", lesson: W },
  pron: { name: "Pronoun", why: "আগের noun-এর জায়গায় বসেছে।", lesson: W },
};
export const CLOZE_RULES: Record<string, Rule> = {
  link: { name: "Linking word", why: "দুই কথার সম্পর্ক দেখো: কারণ, ফল, উল্টো কথা না সময়।", lesson: S },
  prep: { name: "Preposition", why: "পাশের শব্দের সাথে এই preposition-ই বসে।", lesson: S },
  aux: { name: "Helping verb", why: "মূল verb-এর রূপ বলে দেয় আগে কোন helping verb লাগবে।", lesson: S },
  quant: { name: "পরিমাণের শব্দ", why: "কত বা কোনগুলো: গোনা যায় কি না আর অর্থ দেখে বসাও।", lesson: S },
  pron: { name: "Pronoun", why: "কার কথা বলা হচ্ছে, আগের noun দেখে ঠিক হয়।", lesson: S },
  article: { name: "Article", why: "প্রথমবার একটি হলে a বা an, চেনা হলে the।", lesson: S },
  noun: { name: "Noun", why: "এখানে নাম লাগে; কোনটি, তা পাশের sentence বলে দেয়।", lesson: M },
  adj: { name: "Adjective", why: "গুণ বোঝানো শব্দ; অর্থ মেলে পুরো sentence পড়ে।", lesson: M },
  verb: { name: "Verb", why: "কাজের শব্দ; অর্থ আর tense দুটোই মেলাতে হয়।", lesson: M },
  adv: { name: "Adverb", why: "কাজটি কীভাবে, কখন বা কতটা হয়।", lesson: M },
  degree: { name: "Comparison", why: "than, as … as বা the দেখে তুলনার রূপ।", lesson: M },
};

/** Which lesson of its chapter teaches what a check of a writing question is about. */
const all = (lesson: string, more: Partial<Record<CheckId, string>>): Partial<Record<CheckId, string>> => ({ length: lesson, repeat: lesson, long: lesson, starts: lesson, slips: lesson, points: lesson, ...more });
export const WRITE_LESSONS: Record<string, Partial<Record<CheckId, string>>> = {
  summary: all("summary-whole", { one: "summary-whole", own: "join-and-reword", points: "keep-or-cut", length: "keep-or-cut" }),
  paragraph: all("paragraph-whole", { one: "from-title-to-plan", topic: "from-title-to-plan", links: "problem-and-remedy", end: "from-title-to-plan", points: "from-title-to-plan" }),
  story: all("story-whole", { past: "shape-of-a-story", links: "shape-of-a-story", talk: "dialogue-and-detail", end: "shape-of-a-story", points: "shape-of-a-story" }),
  letter: all("email-and-whole-letter", { date: "frame-of-a-letter", greeting: "frame-of-a-letter", closing: "frame-of-a-letter", name: "frame-of-a-letter", to: "email-and-whole-letter", subject: "email-and-whole-letter", body: "say-it-to-a-friend", points: "say-it-to-a-friend" }),
  graph: all("chart-whole", { chart: "read-the-chart-first", figures: "read-the-chart-first", compare: "words-for-change", voice: "chart-whole", end: "chart-whole", points: "read-the-chart-first" }),
  theme: all("theme-whole", { one: "theme-whole", own: "theme-whole", names: "story-and-its-theme", points: "story-and-its-theme" }),
};
