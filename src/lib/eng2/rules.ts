import type { CheckId } from "@/lib/course-kit/write";

/*
 * The rules behind the answers of the grammar questions: each gap of a set names one, a wrong answer is
 * explained with it, and it leads to its lesson. Safe for the browser: no answers here.
 */
export type Rule = { name: string; why: string; lesson: string };
/** The foundation module's check: what each of its lessons gives. */
export const FOUNDATION_RULES = {
  be: { name: "am, is, are, was, were", why: "Sentence-এ অন্য verb নেই, তাই be verb লাগে। একজন হলে is / was, অনেকে হলে are / were।", lesson: "be-verbs" },
  do: { name: "do, does, did", why: "not বা প্রশ্নে মূল verb-এর আগে do / does / did বসে, মূল verb তখন base form।", lesson: "do-does-did" },
  present: { name: "Present: s / es", why: "অভ্যাস বা সব সময়ের কথা। Subject he, she, it বা একজন হলে verb-এ s / es, অনেকে হলে নয়।", lesson: "tense-map" },
  past: { name: "Past: V2", why: "ঘটনাটি আগের কোনো সময়ে শেষ, তাই V2।", lesson: "tense-map" },
  ing: { name: "be + V-ing", why: "আগে is, are, was বা were আছে আর কাজটি চলছে, তাই V-ing।", lesson: "tense-map" },
  pron: { name: "Pronoun-এর রূপ", why: "কাজ করে: he, she, they। কাজটি যার ওপর হয়: him, her, them। কার জিনিস: his, her, their।", lesson: "nouns-and-pronouns" },
  plural: { name: "একটি না অনেক", why: "two, many-র পরে বা অনেকের কথা হলে noun plural।", lesson: "nouns-and-pronouns" },
  job: { name: "Parts of Speech", why: "Noun-এর আগে adjective (kind heart), কাজটি কীভাবে হয় বোঝাতে adverb (speak clearly)।", lesson: "word-jobs" },
} as const satisfies Record<string, Rule>;
export const VERB_RULES = {
  present: { name: "Simple present", why: "অভ্যাস, সাধারণ সত্য বা সব সময়ের কথা, তাই simple present।", lesson: "present-signals" },
  now: { name: "Present continuous", why: "কাজটি এখন চলছে বা ধীরে ধীরে ঘটছে, তাই am / is / are + V-ing।", lesson: "present-signals" },
  future: { name: "Future", why: "সামনে যা ঘটবে, তাই will + base form।", lesson: "present-signals" },
  perfect: { name: "Present perfect", why: "অতীতে শুরু বা শেষ, কিন্তু ফল বা সময় এখন পর্যন্ত এসেছে, তাই has / have + V3।", lesson: "perfect-since-for" },
  past: { name: "Simple past", why: "ঘটনাটি অতীতের একটি নির্দিষ্ট সময়ে শেষ, তাই V2।", lesson: "past-and-past-perfect" },
  pastcont: { name: "Past continuous", why: "অতীতের কোনো মুহূর্তে কাজটি চলছিল, তাই was / were + V-ing।", lesson: "past-and-past-perfect" },
  pastperf: { name: "Past perfect", why: "অতীতের দুটি কাজের মধ্যে এটি আগে ঘটেছে, তাই had + V3।", lesson: "past-and-past-perfect" },
  agree: { name: "Subject-verb agreement", why: "আসল subject singular না plural, verb সেটার সাথে মেলে।", lesson: "subject-verb-agreement" },
  passive: { name: "Passive", why: "Subject নিজে কাজটি করে না, কাজটি তার ওপর হয়, তাই be + V3।", lesson: "passive-verbs" },
  base: { name: "Base form", why: "Modal, do / does / did, had better, would rather, বা let / make + object-এর পরে verb-এর মূল রূপ বসে।", lesson: "base-form" },
  gerund: { name: "Gerund (V-ing)", why: "Preposition-এর পরে, কিছু নির্দিষ্ট verb-এর পরে, বা subject হিসেবে V-ing বসে।", lesson: "gerund-ing" },
  infinitive: { name: "to + base form", why: "উদ্দেশ্য বোঝাতে আর want, hope, ask, have-এর মতো শব্দের পরে to + base form।", lesson: "infinitive-participle" },
  participle: { name: "Participle", why: "Sentence-এ আসল verb আগেই আছে। এই শব্দ noun বা sentence-এর বর্ণনা: নিজে করলে V-ing, তার ওপর হলে V3।", lesson: "infinitive-participle" },
  unreal: { name: "If, wish, as if, it is time", why: "যা সত্যি নয় বা এখনো হয়নি, তার জন্য verb এক ধাপ অতীতে যায়।", lesson: "unreal-forms" },
} as const satisfies Record<string, Rule>;

export const ARTICLE_RULES = {
  one: { name: "a / an: নতুন একটি", why: "একটি জিনিস, গোনা যায়, আর শ্রোতা এখনো জানে না কোনটি, তাই a বা an।", lesson: "a-an-uses" },
  sound: { name: "a না an: ধ্বনি", why: "পরের শব্দের প্রথম অক্ষর নয়, প্রথম ধ্বনি শোনো। স্বরধ্বনি হলে an, না হলে a।", lesson: "a-or-an" },
  again: { name: "the: আগে বলা হয়েছে", why: "জিনিসটির কথা আগে এসেছে বা অবস্থা থেকেই বোঝা যায় কোনটি, তাই the।", lesson: "the-known" },
  defined: { name: "the: পরের অংশ চিনিয়ে দেয়", why: "পরের of, who, which বা to-এর অংশ বলে দেয় ঠিক কোনটি, তাই the।", lesson: "the-known" },
  unique: { name: "the: একটিই আছে", why: "পৃথিবীতে বা ওই জায়গায় এমন জিনিস একটিই, তাই the।", lesson: "the-special" },
  super: { name: "the: superlative ও ক্রম", why: "best, largest, first, same, only-র মতো শব্দ একটিকেই বোঝায়, তাই the।", lesson: "the-special" },
  class: { name: "the: পুরো দল", why: "the + adjective মানে সেই ধরনের সব মানুষ, আর the + singular মানে পুরো জাতি।", lesson: "the-special" },
  thename: { name: "নামের আগে the", why: "নদী, সাগর, পর্বতমালা, দ্বীপপুঞ্জ, পত্রিকা, ধর্মগ্রন্থ আর of বা States আছে এমন নামের আগে the বসে।", lesson: "names" },
  noname: { name: "নামের আগে কিছু নয়", why: "মানুষ, শহর, জেলা, বেশির ভাগ দেশ, একক পাহাড়, হ্রদ, ভাষা আর দিন-মাসের নামের আগে article বসে না।", lesson: "names" },
  general: { name: "সাধারণ কথায় কিছু নয়", why: "Plural বা গোনা যায় না এমন শব্দ দিয়ে সাধারণ কথা বলা হচ্ছে, তাই article বসে না।", lesson: "zero-article" },
  place: { name: "school, bus, lunch-এ কিছু নয়", why: "আসল কাজের জন্য school, bed বা hospital-এ যাওয়া, by + যানবাহন, খাবার বেলা আর খেলার আগে article বসে না।", lesson: "zero-article" },
  phrase: { name: "বাঁধা phrase", why: "এটি একটি বাঁধা phrase, article বদলায় না।", lesson: "set-phrases" },
} as const satisfies Record<string, Rule>;

export const PREP_RULES = {
  time: { name: "সময়: at, on, in, since, for", why: "সময়ের বিন্দু হলে at, দিন হলে on, বড় সময় হলে in। শুরু বোঝাতে since, দৈর্ঘ্য বোঝাতে for।", lesson: "time" },
  place: { name: "জায়গা", why: "ভেতরে হলে in, গায়ে বা উপরে হলে on, একটি বিন্দু হলে at। দুজনের মধ্যে between, দলের মধ্যে among।", lesson: "place" },
  move: { name: "যাওয়া-আসা", why: "গন্তব্যে to, ভেতরে ঢুকলে বা রূপ বদলালে into, পার হলে across, ভেতর দিয়ে through, কোথা থেকে হলে from।", lesson: "movement-and-means" },
  means: { name: "কে করল, কী দিয়ে", why: "মানুষ, উপায় বা যানবাহন হলে by, হাতের জিনিস বা সঙ্গী হলে with।", lesson: "movement-and-means" },
  verb: { name: "Verb-এর জোড়া", why: "এই verb সব সময় এই preposition-টিই নেয়, জোড়া হিসেবে মনে রাখো।", lesson: "verb-preposition" },
  adj: { name: "Adjective-এর জোড়া", why: "এই adjective সব সময় এই preposition-টিই নেয়, জোড়া হিসেবে মনে রাখো।", lesson: "adjective-preposition" },
  noun: { name: "Noun-এর জোড়া", why: "এই noun-এর সাথে এই preposition বসে। প্রশ্ন করো: কিসের, কিসে, কিসের জন্য, কিসের ওপর?", lesson: "nouns-and-phrases" },
  phrase: { name: "বাঁধা phrase", why: "এটি একটি বাঁধা phrase, পুরোটা একসাথে মনে রাখো।", lesson: "nouns-and-phrases" },
  sense: { name: "এক শব্দ, অনেক preposition", why: "এই শব্দের সাথে একাধিক preposition বসে। পরের শব্দ আর অর্থ দেখে বাছতে হয়।", lesson: "one-word-many" },
} as const satisfies Record<string, Rule>;

/** Special uses of words and phrases (question 3): what each phrase needs before and after it. */
export const PHRASE_RULES = {
  born: { name: "was / were born", why: "জন্মের কথা, পরে স্থান বা সময়। জন্ম অতীতের ঘটনা, তাই was বা were।", lesson: "was-born" },
  must: { name: "have to / has to", why: "বাধ্যতা বা দরকার, পরে verb-এর base form। do, does, did, will-এর পরে সব সময় have to।", lesson: "have-to" },
  rather: { name: "would rather", why: "দুটির মধ্যে একটি বেশি পছন্দ: would rather + base form … than + base form।", lesson: "would-rather-had-better" },
  better: { name: "had better", why: "এখনকার জন্য জোরালো পরামর্শ: had better + base form। না মানলে ক্ষতি, তাই পরে প্রায়ই or আসে।", lesson: "would-rather-had-better" },
  alone: { name: "let alone", why: "আগে negative, সহজ কাজ; পরে আরও কঠিনটি। অর্থ \"দূরের কথা\"।", lesson: "let-alone" },
  whatif: { name: "what if", why: "\"যদি এমন হয়, তাহলে কী হবে?\" প্রশ্নের শুরুতে বসে, পরে subject + verb।", lesson: "as-soon-as-what-if" },
  soon: { name: "as soon as", why: "একটি কাজ হতেই আরেকটি: as soon as + subject + verb, তারপর আসল sentence।", lesson: "as-soon-as-what-if" },
  asif: { name: "as if / as though", why: "আসলে নয়, কিন্তু মনে হয় যেন: পরে subject + were বা past form।", lesson: "as-if" },
  like: { name: "what's … like", why: "\"কেমন?\" স্বভাব, স্বাদ, আবহাওয়া বা অভিজ্ঞতা জানতে চাওয়া হয়েছে।", lesson: "what-like" },
  look: { name: "what does … look like", why: "\"দেখতে কেমন?\" উত্তরে চেহারা, রং বা আকার আছে।", lesson: "what-like" },
  there: { name: "Introductory there", why: "কোথাও কিছু আছে বা ছিল, এই নতুন খবর: there + be + noun।", lesson: "there-and-it" },
  it: { name: "it", why: "সময়, দূরত্ব, আবহাওয়া, আগে বলা জিনিস, বা it is … to / that গঠন।", lesson: "there-and-it" },
} as const satisfies Record<string, Rule>;

/** Completing sentences (question 4): what the first half asks of the rest. */
export const COMPLETE_RULES = {
  ifone: { name: "If, unless: বাস্তব শর্ত", why: "If বা unless-এর অংশে present, আসল sentence-এ will, can বা may + base form।", lesson: "three-ifs" },
  iftwo: { name: "If + past: কল্পনা", why: "এখনকার অবাস্তব কথা: if-এর অংশে past বা were, অন্য অংশে would + base form।", lesson: "three-ifs" },
  ifthree: { name: "If + had: যা আর হবে না", why: "অতীতের হারানো সুযোগ: if-এর অংশে had + V3, অন্য অংশে would have + V3।", lesson: "three-ifs" },
  unreal: { name: "It is time, wish, as if", why: "যা এখনো হয়নি বা সত্যি নয়, তাই verb এক ধাপ অতীতে: past form বা were; আগের ঘটনা হলে had + V3।", lesson: "time-wish-as-if" },
  sooner: { name: "No sooner … than, as soon as", why: "দুটি কাজ পরপর। No sooner had … than বা Hardly had … when-এর পরে simple past।", lesson: "two-actions" },
  time: { name: "when, while, before, since, until", why: "দুই কাজের সময় মেলাও: past-এর সাথে past, before-এর পরে V-ing বা পুরো clause।", lesson: "two-actions" },
  purpose: { name: "so that, to: উদ্দেশ্য", why: "কেন কাজটি করা: so that + subject + can / could / may / might, বা to + base form।", lesson: "purpose-and-lest" },
  lest: { name: "lest", why: "পাছে এমন না হয়: lest + subject + should + base form। lest নিজেই negative, তাই not বসে না।", lesson: "purpose-and-lest" },
  result: { name: "so … that: ফল", why: "এত বেশি যে এই ফল হলো: that-এর পরে পুরো clause, একই সময়ের tense-এ।", lesson: "so-that-too-to" },
  tooto: { name: "too … to", why: "এত বেশি যে করা যায় না: too + adjective + to + base form। not লাগে না।", lesson: "so-that-too-to" },
  reason: { name: "because, as, because of", why: "because বা as-এর পরে subject + verb, because of-এর পরে noun বা V-ing।", lesson: "reason-and-contrast" },
  contrast: { name: "though, in spite of", why: "though-এর sentence-এ উল্টো ফল আসে, but বসে না। in spite of-এর পরে noun বা V-ing।", lesson: "reason-and-contrast" },
  relative: { name: "who, which, that, where", why: "আগের noun-টির পরিচয় দেওয়া: who, which, that-এর পরেই verb, where-এর পরে subject + verb।", lesson: "who-what-where" },
  noun: { name: "what, how, that-এর clause", why: "verb-এর পরে what, how, where বা that এলে সোজা ক্রমে subject + verb, বা how / what + to + base form।", lesson: "who-what-where" },
  phrase: { name: "by, without + V-ing", why: "preposition-এর পরে পুরো sentence বসে না। noun বা V-ing বসে।", lesson: "clause-or-phrase" },
} as const satisfies Record<string, Rule>;

/** Changing sentences (question 6): what each instruction asks for. */
export const CHANGE_RULES = {
  passive: { name: "Active থেকে passive", why: "object সামনে, be আগের tense-এ, তারপর V3, শেষে by + subject।", lesson: "active-to-passive" },
  active: { name: "Passive থেকে active", why: "by-এর পরের জন সামনে আসে, be বাদ যায়, verb সেই tense-এই থাকে।", lesson: "active-to-passive" },
  special: { name: "প্রশ্ন ও আদেশের passive", why: "প্রশ্নে be, have বা will সামনে; আদেশে Let + object + be + V3; Please থাকলে You are requested to।", lesson: "passive-special" },
  negative: { name: "Affirmative থেকে negative", why: "অর্থ একই রেখে না আনতে হয়: only-তে none but বা nothing but, must-এ cannot but, না হলে not + উল্টো শব্দ।", lesson: "affirmative-negative" },
  affirmative: { name: "Negative থেকে affirmative", why: "not বাদ দিয়ে শব্দটি উল্টে দাও, যাতে অর্থ একই থাকে।", lesson: "affirmative-negative" },
  ask: { name: "Assertive থেকে interrogative", why: "Affirmative কথার প্রশ্নে not আসে, negative কথার প্রশ্নে not চলে যায়।", lesson: "question-statement" },
  tell: { name: "Interrogative থেকে assertive", why: "প্রশ্নটির জানা উত্তরটিই লেখো: Who does not মানে Everybody, Who can মানে Nobody can।", lesson: "question-statement" },
  exclaim: { name: "Exclamatory", why: "very + adjective হলে How, a very + adjective + noun হলে What a, শেষে subject + verb।", lesson: "exclamatory-imperative" },
  plain: { name: "Exclamatory বা আদেশ থেকে assertive", why: "How বা What a-র জায়গায় very; If বা Would that-এর জায়গায় I wish; আদেশে You should।", lesson: "exclamatory-imperative" },
  degree: { name: "একাই সেরা: তিন degree", why: "the -est, -er than any other + singular, No other … so … as। দুজন হলে জায়গা বদলে not so … as।", lesson: "three-degrees" },
  few: { name: "one of the, very few, as … as", why: "সেরাদের একজন হলে one of the, than most other, Very few; তিনটির পরেই plural। সমান হলে as … as আর not … -er than।", lesson: "very-few-and-as" },
  simple: { name: "Simple করা", why: "ছোট clause-টিকে phrase করো: V-ing, in spite of, without, because of, too … to, to + base।", lesson: "simple-complex" },
  complex: { name: "Complex করা", why: "phrase বা সমান অংশটিকে As, When, Though, If, who দিয়ে subject আর verb-সহ clause করো।", lesson: "simple-complex" },
  compound: { name: "Compound করা", why: "দুটি সমান clause: যোগে and, উল্টোয় but, না করলে or, কারণে and so।", lesson: "compound-sentences" },
} as const satisfies Record<string, Rule>;

/** Narration (question 7): the kind of speech decides everything else. */
export const NARRATION_RULES = {
  say: { name: "সাধারণ কথা", why: "said to থেকে told, that, তারপর I বক্তার আর you শ্রোতার দিকে, tense এক ধাপ পেছনে।", lesson: "one-step-back" },
  time: { name: "সময় ও জায়গার শব্দ", why: "কাছের শব্দ দূরের হয়: today থেকে that day, tomorrow থেকে the next day, ago থেকে before, here থেকে there।", lesson: "time-and-place" },
  truth: { name: "tense বদলায় না", why: "চিরসত্য, প্রবাদ আর কল্পনার if-sentence-এ tense যেমন আছে তেমনই থাকে।", lesson: "what-stays" },
  yesno: { name: "হ্যাঁ-না প্রশ্ন", why: "asked + if বা whether, তারপর subject আগে, verb পরে। do, does, did উঠে যায়।", lesson: "yes-no-questions" },
  wh: { name: "Wh- প্রশ্ন", why: "asked + wh-শব্দ, তারপর subject আগে, verb পরে। if বা that বসে না।", lesson: "wh-questions" },
  order: { name: "আদেশ ও উপদেশ", why: "told, ordered বা advised + মানুষ + to + base form। না হলে not to।", lesson: "orders-and-requests" },
  request: { name: "অনুরোধ", why: "Please উঠে যায়, আসে requested + মানুষ + to + base form।", lesson: "orders-and-requests" },
  let: { name: "Let us", why: "প্রস্তাব: proposed to + মানুষ + that + we বা they + should।", lesson: "let-in-narration" },
  exclaim: { name: "আবেগের কথা", why: "exclaimed with joy বা sorrow that। How আর What a-র জায়গায় very।", lesson: "exclamations-and-wishes" },
  wish: { name: "শুভকামনা ও সম্ভাষণ", why: "May থেকে wished বা prayed that … might। ধন্যবাদে thanked, বিদায়ে bade, সকালে wished।", lesson: "exclamations-and-wishes" },
  reply: { name: "Yes ও No", why: "শুধু Yes: replied in the affirmative, No: in the negative। পুরো কথা থাকলে replied that + subject + verb।", lesson: "whole-dialogue" },
  direct: { name: "Indirect থেকে direct", why: "told বা asked থেকে said to, কমা আর quotation mark, tense এক ধাপ সামনে, দূরের শব্দ কাছে।", lesson: "indirect-to-direct" },
} as const satisfies Record<string, Rule>;

/** Pronoun reference (question 8): what is wrong with the pronoun decides what stands in its place. */
export const PRONOUN_RULES = {
  two: { name: "দুই noun, এক pronoun", why: "pronoun-টি দুটি noun-এর যেকোনোটি হতে পারে, তাই নামটি লিখতে হয়।", lesson: "two-nouns-one-pronoun" },
  none: { name: "noun-ই নেই", why: "pronoun-টি যাকে বোঝায়, সেই noun লেখা নেই। মানানসই noun বসাতে হয়।", lesson: "no-noun-at-all" },
  idea: { name: "পুরো কথাকে দেখায়", why: "This বা It একটি পুরো কাজকে দেখাচ্ছে। কাজটির নাম লেখো: This habit, This practice।", lesson: "this-it-which" },
  number: { name: "সংখ্যা মেলে না", why: "Singular noun-এ he, she, it, plural-এ they, them, their।", lesson: "number-and-person" },
  person: { name: "মাঝপথে person বদল", why: "যে person দিয়ে শুরু, সেটিই চলবে: we … we, you … you।", lesson: "number-and-person" },
  each: { name: "each, every, neither", why: "এগুলো singular, তাই his বা her, their নয়।", lesson: "each-every-neither" },
  relative: { name: "who, which, whose", why: "মানুষ হলে who, জিনিস হলে which, মালিক বোঝালে whose। কমার পরে that নয়।", lesson: "who-which-whose" },
  gender: { name: "লিঙ্গ মেলে না", why: "পুরুষ he, নারী she, জিনিস it।", lesson: "he-him-his-himself" },
  form: { name: "I না me, he না him", why: "verb বা preposition-এর পরে object রূপ: me, him, her, us, them।", lesson: "he-him-his-himself" },
} as const satisfies Record<string, Rule>;

/** Modifiers (question 9): the kind of word the paper asks for. */
export const MODIFIER_RULES = {
  adj: { name: "Adjective", why: "noun কেমন, তা বলে। ly-যুক্ত adverb এখানে নয়।", lesson: "adjectives-and-nouns" },
  noun: { name: "Noun adjective", why: "কিসের? একটি noun, singular, পরের noun-এর গা ঘেঁষে।", lesson: "adjectives-and-nouns" },
  comp: { name: "Compound adjective", why: "দুই শব্দ মিলে একটি বর্ণনা, মাঝে হাইফেন: well-known, hard-working।", lesson: "adjectives-and-nouns" },
  det: { name: "Determiner", why: "কার বা কোনটি: possessive হলে my, our, his; demonstrative হলে this, that, these, those।", lesson: "determiners" },
  quant: { name: "Quantifier ও numeral", why: "কত? গোনা গেলে many, some, few, না গেলে much, little। numeral চাইলে সংখ্যা।", lesson: "how-many-how-much" },
  intens: { name: "Intensifier", why: "adjective-এর জোর বাড়ায়: very, extremely, quite।", lesson: "adverbs-and-intensifiers" },
  adverb: { name: "Adverb", why: "verb কীভাবে, কখন বা কোথায় হলো, তা বলে।", lesson: "adverbs-and-intensifiers" },
  ing: { name: "Present participle", why: "verb + ing। noun-টি নিজে কাজটি করছে।", lesson: "participles" },
  pp: { name: "Past participle", why: "verb-এর তৃতীয় রূপ। কাজটি noun-এর ওপর হয়েছে।", lesson: "participles" },
  inf: { name: "Infinitive", why: "to + verb-এর মূল রূপ। কেন বা কী করার জন্য, তা বলে।", lesson: "infinitives-and-prepositions" },
  prep: { name: "Prepositional phrase", why: "preposition + noun, noun বা verb-এর পরে।", lesson: "infinitives-and-prepositions" },
  clause: { name: "Appositive ও clause", why: "appositive noun-এর আরেক পরিচয়, verb ছাড়া। relative clause-এ who, which বা that আর verb।", lesson: "appositives-and-clauses" },
} as const satisfies Record<string, Rule>;

/** Connectors (question 10): how what comes next stands to what came before. */
export const CONNECTOR_RULES = {
  add: { name: "যোগ", why: "একই দিকে আরেকটি কথা: Moreover, Besides, In addition, দুই শব্দের মাঝে and।", lesson: "adding-and-order" },
  order: { name: "ক্রম", why: "একে একে: Firstly, Secondly, Then, Finally।", lesson: "adding-and-order" },
  contrast: { name: "উল্টো কথা", why: "পরের কথাটি আগেরটির উল্টো দিকে: However, But, Yet। দুই পক্ষ হলে On the other hand।", lesson: "but-however-though" },
  though: { name: "Though, Although", why: "শুরুতে উল্টো কথার clause: Though + clause, তখন but বসে না।", lesson: "but-however-though" },
  result: { name: "ফল", why: "পরের কথাটি আগের কথার ফল: Therefore, So, As a result।", lesson: "because-so-therefore" },
  cause: { name: "কারণ", why: "ফাঁকের পরে কারণ, তাতে subject ও verb আছে: because, as, since।", lesson: "because-so-therefore" },
  time: { name: "সময়", why: "কখন: when, while, until, before, after, as soon as, Now।", lesson: "when-until-if-unless" },
  cond: { name: "শর্ত", why: "হলে if, না হলে unless বা otherwise।", lesson: "when-until-if-unless" },
  purpose: { name: "উদ্দেশ্য ও so … that", why: "যাতে পারে: so that + can / could। এতই যে: so + adjective + that।", lesson: "so-that-and-similarly" },
  alike: { name: "একই রকম", why: "আগেরটির মতোই: Similarly, Likewise। যেন: as if।", lesson: "so-that-and-similarly" },
  pair: { name: "জোড়া connector", why: "জোড়ার অন্য অংশ দেখো: neither … nor, both … and, not only … but also, whether … or।", lesson: "pairs-and-who-which" },
  relative: { name: "who, which, that", why: "noun-এর পরে তাকে চেনায়: মানুষ who, জিনিস which। say, think, know-এর পরে that।", lesson: "pairs-and-who-which" },
  example: { name: "উদাহরণ", why: "একটি নাম বা ঘটনা দিয়ে বোঝানো: For example, For instance।", lesson: "example-fact-and-last-word" },
  fact: { name: "আসল কথা, জোর", why: "জোর দেওয়া বা ভুল ধারণা শুধরে দেওয়া: In fact, Actually, Indeed, even।", lesson: "example-fact-and-last-word" },
  sum: { name: "শেষ কথা", why: "পুরোটার সার: In short, To sum up, In conclusion।", lesson: "example-fact-and-last-word" },
} as const satisfies Record<string, Rule>;

/** Synonyms and antonyms (question 11): what sort of word it is decides the lesson. */
export const SYNONYM_RULES = {
  prefix: { name: "Prefix ও suffix দিয়ে উল্টো", why: "সামনে un-, in-, im-, dis- জুড়ে বা শেষে -ful বদলে -less দিয়েও উল্টো হয়।", lesson: "un-in-dis" },
  person: { name: "মানুষের স্বভাব", why: "মানুষের গুণ বা মনের অবস্থার adjective, উত্তরও adjective।", lesson: "words-for-people" },
  thing: { name: "আকার, মান ও সময়", why: "জিনিস, জায়গা বা ঘটনার বর্ণনা। উত্তরের জাত একই থাকবে।", lesson: "words-for-things" },
  verb: { name: "Verb", why: "verb-এর বদলে verb, রূপও একই।", lesson: "verbs-in-pairs" },
  noun: { name: "Noun", why: "noun-এর বদলে noun।", lesson: "nouns-in-pairs" },
} as const satisfies Record<string, Rule>;

/** Punctuation (question 12), by the kind of place (lib/course-kit/marks-text.ts). */
export const MARKS_RULES = {
  start: { name: "Sentence-এর শুরু", why: "প্রতিটি sentence শুরু হয় capital letter-এ।", lesson: "capital-letters" },
  name: { name: "নাম আর I", why: "মানুষ, জায়গা, দিন, মাসের নাম আর একা দাঁড়ানো I সব সময় capital।", lesson: "capital-letters" },
  end: { name: "Full stop", why: "কথা শেষ, তাই full stop। পরের sentence capital letter-এ।", lesson: "stop-question-wow" },
  ask: { name: "Question mark", why: "সরাসরি প্রশ্ন, তাই full stop নয়, question mark।", lesson: "stop-question-wow" },
  wow: { name: "Exclamation mark", why: "হঠাৎ আনন্দ, বিস্ময় বা চিৎকার।", lesson: "stop-question-wow" },
  list: { name: "তালিকার কমা", why: "একই জাতের তিন বা তার বেশি জিনিস পরপর এলে মাঝে কমা।", lesson: "commas-in-a-sentence" },
  part: { name: "Sentence-এর অংশ আলাদা করার কমা", why: "শুরুর clause বা বাড়তি অংশ মূল sentence থেকে আলাদা হয় কমায়।", lesson: "commas-in-a-sentence" },
  call: { name: "ডাকার কমা", why: "কাউকে ডাকলে নাম বা sir-এর পাশে কমা, মাঝে থাকলে দুই পাশে।", lesson: "commas-in-talk" },
  yes: { name: "Yes, No, Oh-এর পরে কমা", why: "Yes, No, Oh, Well, All right-এর পরে একটু থামা, তাই কমা।", lesson: "commas-in-talk" },
  apos: { name: "Apostrophe", why: "অক্ষর বাদ গেলে (don’t) বা মালিক বোঝালে (Rahim’s)।", lesson: "apostrophe" },
  open: { name: "Quotation শুরু", why: "মুখের কথা যেখানে শুরু, সেখানে “ আর capital letter। একই sentence ভেঙে আবার শুরু হলে ছোট হাতের।", lesson: "speech-marks" },
  tag: { name: "said-এর আগে বা পরে কমা", why: "মুখের কথা আর he said আলাদা হয় কমায়।", lesson: "speech-marks" },
  close: { name: "Quotation শেষ", why: "কথার শেষের চিহ্ন আগে, তারপর ”।", lesson: "speech-marks" },
} as const satisfies Record<string, Rule>;

/** By the id of the set item (./sets.ts). */
export const RULES: Record<string, Record<string, Rule>> = { foundation: FOUNDATION_RULES, verbs: VERB_RULES, punctuation: MARKS_RULES, articles: ARTICLE_RULES, prepositions: PREP_RULES, phrases: PHRASE_RULES, complete: COMPLETE_RULES, change: CHANGE_RULES, narration: NARRATION_RULES, pronouns: PRONOUN_RULES, modifiers: MODIFIER_RULES, connectors: CONNECTOR_RULES, synonyms: SYNONYM_RULES };

/** The writing studio: which lesson of the item's module teaches the thing a check is about (lib/course-kit/write.ts). */
export const WRITE_LESSONS: Record<string, Partial<Record<CheckId, string>>> = {
  letter: { date: "the-frame", to: "the-frame", greeting: "the-frame", closing: "the-frame", name: "the-frame", order: "the-frame", subject: "subject-and-opening", body: "three-paragraphs", length: "three-paragraphs", repeat: "polite-words", long: "polite-words", starts: "polite-words", slips: "last-check" },
  report: { headline: "headline-and-byline", byline: "headline-and-byline", facts: "the-lead", voice: "facts-not-opinion", past: "past-and-passive", body: "whole-report", length: "whole-report", repeat: "whole-report", long: "past-and-passive", starts: "whole-report", slips: "past-and-passive" },
  paragraph: { one: "one-idea", topic: "topic-sentence", links: "whole-paragraph", end: "one-idea", length: "whole-paragraph", repeat: "whole-paragraph", long: "whole-paragraph", starts: "whole-paragraph", slips: "whole-paragraph" },
  composition: { title: "whole-composition", paras: "choose-and-plan", links: "the-body", end: "the-ending", length: "choose-and-plan", repeat: "richer-sentences", long: "richer-sentences", starts: "richer-sentences", slips: "whole-composition" },
};
