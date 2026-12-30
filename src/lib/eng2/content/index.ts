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
  ["foundation", "ভিত্তি: বাক্য, parts of speech, tense", "Foundation", 0, "একদম শুরু থেকে। ব্যাকরণ যাদের কঠিন লাগে, তারা এখান থেকে শুরু করবে।", ["বাক্যে subject, verb আর object চিনতে", "parts of speech, tense আর clause বুঝতে"]],
  ["articles", "Articles: a, an, the, না কিছুই না", "Articles", 5, "কোথায় a, কোথায় an, কোথায় the, আর কোথায় ক্রস চিহ্ন।", ["প্রতিটি শূন্যস্থানে সঠিক article বসাতে", "কেন বসল, নিয়মসহ বলতে"]],
  ["prepositions", "Prepositions", "Prepositions", 5, "সময়, জায়গা আর যেসব শব্দের পরে নির্দিষ্ট preposition বসে।", ["at, on, in আর appropriate preposition আলাদা করতে", "অনুচ্ছেদের অর্থ ধরে preposition বসাতে"]],
  ["special-uses", "বিশেষ শব্দ ও বাক্যাংশ", "Special uses of words and phrases", 5, "was born, had better, would rather, let alone, as if, what if, introductory there ও it।", ["প্রতিটি বাক্যাংশ কোথায় বসে, বুঝতে", "পরের verb ঠিক রূপে লিখতে"]],
  ["completing-sentences", "Completing sentences", "Completing sentences", 5, "বাক্যের বাকি অংশ নিজের ভাষায়, ঠিক গঠনে লেখা।", ["conditional ও connector দেখে বাক্য শেষ করতে", "clause আর phrase-এর পার্থক্য রাখতে"]],
  ["right-form-of-verbs", "Right form of verbs", "Right form of verbs", 5, "অনুচ্ছেদের প্রতিটি verb সময়, subject আর গঠন দেখে ঠিক রূপে বসানো।", ["সংকেত দেখে tense ঠিক করতে", "modal, passive, infinitive, gerund আর participle-এর রূপ লিখতে", "পুরো অনুচ্ছেদ ১০ মিনিটে শেষ করতে"]],
  ["changing-sentences", "Changing sentences", "Changing sentences", 5, "অর্থ ঠিক রেখে বাক্যের রূপ বদলানো।", ["voice, degree ও simple, complex, compound বদলাতে", "affirmative, negative, interrogative আর exclamatory বদলাতে"]],
  ["narration", "Narration", "Narration", 5, "কারও মুখের কথা অন্যের ভাষায় বলা, আর উল্টোটা।", ["সব ধরনের বাক্যের narration বদলাতে", "পুরো সংলাপ একটি অনুচ্ছেদে লিখতে"]],
  ["pronoun-reference", "Pronoun reference", "Pronoun reference", 5, "pronoun কাকে বোঝাচ্ছে তা পরিষ্কার করা।", ["অস্পষ্ট pronoun ধরতে", "বাক্যটি স্পষ্ট করে আবার লিখতে"]],
  ["modifiers", "Modifiers", "Modifiers", 5, "নির্দেশ দেখে সঠিক জায়গায় সঠিক modifier বসানো।", ["pre-modifier আর post-modifier চিনতে", "participle, infinitive ও appositive দিয়ে বাক্য বড় করতে"]],
  ["connectors", "Sentence connectors", "Sentence connectors", 5, "বাক্যের সাথে বাক্যের সম্পর্ক ধরে connector বসানো।", ["যোগ, বিপরীত, কারণ, ফল আর ক্রম বোঝাতে", "অনুচ্ছেদের যুক্তি ধরে শূন্যস্থান পূরণ করতে"]],
  ["synonyms-antonyms", "Synonyms ও antonyms", "Synonyms and antonyms", 5, "অনুচ্ছেদে শব্দটি যে অর্থে এসেছে, সেই অর্থে সমার্থক বা বিপরীত শব্দ।", ["প্রসঙ্গ দেখে শব্দের অর্থ ধরতে", "একই parts of speech-এ উত্তর লিখতে"]],
  ["punctuation", "Punctuation", "Punctuation", 5, "কমা, উদ্ধৃতি, apostrophe, বড় হাতের অক্ষর।", ["সংলাপে সব চিহ্ন ঠিকভাবে বসাতে", "কোন ভুলে নম্বর কাটে, জানতে"]],
  ["formal-letter-email", "Formal letter ও email", "Formal letter and email", 8, "দরখাস্ত আর অফিসিয়াল ইমেইল, ঠিক কাঠামোয়।", ["কাঠামো না ভুলে চিঠি ও ইমেইল লিখতে", "ভদ্র ও স্পষ্ট ভাষায় দরকারটা বলতে"]],
  ["report", "Report", "Report writing", 8, "পত্রিকার জন্য প্রতিবেদন: শিরোনাম থেকে শেষ বাক্য।", ["কে, কী, কোথায়, কখন, কেন, কীভাবে সাজাতে", "প্রতিবেদনের ভাষা ও কাঠামো রাখতে"]],
  ["paragraph", "Paragraph", "Paragraph", 10, "listing, narration, comparison, cause and effect, চার ধরনের অনুচ্ছেদ।", ["topic sentence দিয়ে শুরু করে এক ভাবনায় থাকতে", "প্রশ্ন কোন ধরনের অনুচ্ছেদ চায়, বুঝতে"]],
  ["composition", "Composition", "Free writing", 14, "সবচেয়ে বেশি নম্বরের লেখা, পরিকল্পনা থেকে শেষ অনুচ্ছেদ।", ["৫ মিনিটে পরিকল্পনা করতে", "যুক্তি ও উদাহরণ দিয়ে নিজের মত লিখতে"]],
  ["exam-strategy", "পরীক্ষার কৌশল", "Exam strategy", 0, "৩ ঘণ্টা ভাগ করা, কোনটা আগে, খাতা সাজানো, শেষ মুহূর্তের রিভিশন।", ["১৬টি প্রশ্নে সময় ভাগ করতে", "সহজ নম্বর একটাও না হারাতে"]],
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
