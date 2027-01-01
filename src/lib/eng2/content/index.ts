import type { Chapter } from "@/lib/ict/types";

import { articles } from "./articles";
import { changingSentences } from "./changing";
import { completingSentences } from "./completing";
import { foundation } from "./foundation";
import { narration } from "./narration";
import { paragraph } from "./paragraph-b";
import { prepositions } from "./prepositions";
import { composition } from "./composition-b";
import { connectors } from "./connectors";
import { letters } from "./letters";
import { modifiers } from "./modifiers";
import { punctuation } from "./punctuation";
import { report } from "./report";
import { examStrategy } from "./strategy";
import { synonyms } from "./synonyms";
import { pronounReference } from "./pronoun";
import { rightFormOfVerbs } from "./rfv";
import { specialUses } from "./special-uses";

/*
 * HSC English 2nd Paper (code 108): one module for each question of the board paper, so a student always
 * knows what a lesson is worth. A module without lessons is not written yet and shows "আসছে".
 * Marks: docs/ENGLISH2.md.
 */
type Row = [slug: string, title: string, en: string, marks: number, blurb: string, objectives: string[]];

const ROWS: Row[] = [
  ["foundation", "Basic English", "Basic English", 0, "একদম শুরু থেকে। Grammar যাদের কঠিন লাগে, তারা এখান থেকে শুরু করবে।", ["Sentence-এ subject, verb আর object চিনতে", "parts of speech, tense আর clause বুঝতে"]],
  ["articles", "Articles", "Articles", 5, "কোথায় a, কোথায় an, কোথায় the, আর কোথায় ক্রস চিহ্ন।", ["প্রতিটি শূন্যস্থানে সঠিক article বসাতে", "কেন বসল, নিয়মসহ বলতে"]],
  ["prepositions", "Prepositions", "Prepositions", 5, "সময়, জায়গা আর যেসব শব্দের পরে নির্দিষ্ট preposition বসে।", ["at, on, in আর appropriate preposition আলাদা করতে", "Passage-এর অর্থ ধরে preposition বসাতে"]],
  ["special-uses", "Special Uses of Words and Phrases", "Special Uses of Words and Phrases", 5, "was born, had better, would rather, let alone, as if, what if, introductory there ও it।", ["প্রতিটি phrase কোথায় বসে, বুঝতে", "পরের verb ঠিক রূপে লিখতে"]],
  ["completing-sentences", "Completing Sentences", "Completing Sentences", 5, "Sentence-এর বাকি অংশ নিজের ভাষায়, ঠিক গঠনে লেখা।", ["conditional ও connector দেখে sentence শেষ করতে", "clause আর phrase-এর পার্থক্য রাখতে"]],
  ["right-form-of-verbs", "Right Form of Verbs", "Right Form of Verbs", 5, "Passage-এর প্রতিটি verb সময়, subject আর গঠন দেখে ঠিক রূপে বসানো।", ["সংকেত দেখে tense ঠিক করতে", "modal, passive, infinitive, gerund আর participle-এর রূপ লিখতে", "পুরো passage ১০ মিনিটে শেষ করতে"]],
  ["changing-sentences", "Changing Sentences", "Changing Sentences", 5, "অর্থ ঠিক রেখে sentence-এর রূপ বদলানো।", ["voice, degree ও simple, complex, compound বদলাতে", "affirmative, negative, interrogative আর exclamatory বদলাতে"]],
  ["narration", "Narration (Changing Speech)", "Narration (Changing Speech)", 5, "কারও মুখের কথা অন্যের ভাষায় বলা, আর উল্টোটা।", ["সব ধরনের sentence-এর narration বদলাতে", "পুরো সংলাপ একটি passage-এ লিখতে"]],
  ["pronoun-reference", "Pronoun Reference", "Pronoun Reference", 5, "pronoun কাকে বোঝাচ্ছে তা পরিষ্কার করা।", ["অস্পষ্ট pronoun ধরতে", "Sentence-টি স্পষ্ট করে আবার লিখতে"]],
  ["modifiers", "Modifiers", "Modifiers", 5, "নির্দেশ দেখে সঠিক জায়গায় সঠিক modifier বসানো।", ["pre-modifier আর post-modifier চিনতে", "participle, infinitive ও appositive দিয়ে sentence বড় করতে"]],
  ["connectors", "Sentence Connectors", "Sentence Connectors", 5, "Sentence-এর সাথে sentence-এর সম্পর্ক ধরে connector বসানো।", ["যোগ, বিপরীত, কারণ, ফল আর ক্রম বোঝাতে", "Passage-এর যুক্তি ধরে শূন্যস্থান পূরণ করতে"]],
  ["synonyms-antonyms", "Synonyms and Antonyms", "Synonyms and Antonyms", 5, "Passage-এ শব্দটি যে অর্থে এসেছে, সেই অর্থে synonym বা antonym।", ["প্রসঙ্গ দেখে শব্দের অর্থ ধরতে", "একই parts of speech-এ উত্তর লিখতে"]],
  ["punctuation", "Punctuation", "Punctuation", 5, "কমা, quotation, apostrophe, capital letter।", ["সংলাপে সব চিহ্ন ঠিকভাবে বসাতে", "কোন ভুলে নম্বর কাটে, জানতে"]],
  ["formal-letter-email", "Formal Letter and E-mail", "Formal Letter and E-mail", 8, "দরখাস্ত আর অফিসিয়াল ইমেইল, ঠিক কাঠামোয়।", ["কাঠামো না ভুলে চিঠি ও ইমেইল লিখতে", "ভদ্র ও স্পষ্ট ভাষায় দরকারটা বলতে"]],
  ["report", "Report Writing", "Report Writing", 8, "পত্রিকার জন্য report: শিরোনাম থেকে শেষ sentence।", ["কে, কী, কোথায়, কখন, কেন, কীভাবে সাজাতে", "Report-এর ভাষা ও কাঠামো রাখতে"]],
  ["paragraph", "Paragraph Writing", "Paragraph Writing", 10, "listing, narration, comparison, cause and effect, চার ধরনের paragraph।", ["topic sentence দিয়ে শুরু করে এক ভাবনায় থাকতে", "প্রশ্ন কোন ধরনের paragraph চায়, বুঝতে"]],
  ["composition", "Short Composition", "Short Composition", 14, "সবচেয়ে বেশি নম্বরের লেখা, পরিকল্পনা থেকে conclusion।", ["৫ মিনিটে পরিকল্পনা করতে", "যুক্তি ও উদাহরণ দিয়ে নিজের মত লিখতে"]],
  ["exam-strategy", "Exam Strategy: পরীক্ষার কৌশল", "Exam Strategy", 0, "৩ ঘণ্টা ভাগ করা, কোনটা আগে, খাতা সাজানো, শেষ মুহূর্তের রিভিশন।", ["১৬টি প্রশ্নে সময় ভাগ করতে", "সহজ নম্বর একটাও না হারাতে"]],
];

/** The same numbers as ../marks.ts, which the site reads. */
export const ROW_MARKS = ROWS.map((r) => r[3]);

/** The lessons that are written, by module number. */
const WRITTEN: Record<number, Pick<Chapter, "lessons" | "labs"> | undefined> = { 0: foundation, 1: articles, 2: prepositions, 3: specialUses, 4: completingSentences, 5: rightFormOfVerbs, 6: changingSentences, 7: narration, 8: pronounReference, 9: modifiers, 10: connectors, 11: synonyms, 12: punctuation, 13: letters, 14: report, 15: paragraph, 16: composition, 17: examStrategy };

export const MODULES: Chapter[] = ROWS.map(([slug, title, en, marks, blurb, objectives], n) => ({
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
