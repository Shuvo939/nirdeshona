/*
 * The rules behind the answers of module 5 (right form of verbs): each gap of a set names one, a wrong
 * answer is explained with it, and it leads to its lesson. Safe for the browser: no answers here.
 */
export const VERB_RULES = {
  present: { name: "Simple present", why: "অভ্যাস, সাধারণ সত্য বা সব সময়ের কথা, তাই simple present।", lesson: "present-signals" },
  now: { name: "Present continuous", why: "কাজটি এখন চলছে বা ধীরে ধীরে ঘটছে, তাই am / is / are + V-ing।", lesson: "present-signals" },
  future: { name: "Future", why: "সামনে যা ঘটবে, তাই will + base form।", lesson: "present-signals" },
  perfect: { name: "Present perfect", why: "অতীতে শুরু বা শেষ, কিন্তু ফল বা সময় এখন পর্যন্ত এসেছে, তাই has / have + V3।", lesson: "perfect-since-for" },
  past: { name: "Simple past", why: "ঘটনাটি অতীতের একটি নির্দিষ্ট সময়ে শেষ, তাই V2।", lesson: "past-and-past-perfect" },
  pastcont: { name: "Past continuous", why: "অতীতের কোনো মুহূর্তে কাজটি চলছিল, তাই was / were + V-ing।", lesson: "past-and-past-perfect" },
  pastperf: { name: "Past perfect", why: "অতীতের দুটি কাজের মধ্যে এটি আগে ঘটেছে, তাই had + V3।", lesson: "past-and-past-perfect" },
  agree: { name: "Subject-verb agreement", why: "আসল subject একবচন না বহুবচন, verb সেটার সাথে মেলে।", lesson: "subject-verb-agreement" },
  passive: { name: "Passive", why: "Subject নিজে কাজটি করে না, কাজটি তার ওপর হয়, তাই be + V3।", lesson: "passive-verbs" },
  base: { name: "Base form", why: "Modal, do / does / did, had better, would rather, বা let / make + object-এর পরে verb-এর মূল রূপ বসে।", lesson: "base-form" },
  gerund: { name: "Gerund (V-ing)", why: "Preposition-এর পরে, কিছু নির্দিষ্ট verb-এর পরে, বা subject হিসেবে V-ing বসে।", lesson: "gerund-ing" },
  infinitive: { name: "to + base form", why: "উদ্দেশ্য বোঝাতে আর want, hope, ask, have-এর মতো শব্দের পরে to + base form।", lesson: "infinitive-participle" },
  participle: { name: "Participle", why: "বাক্যে আসল verb আগেই আছে। এই শব্দ noun বা বাক্যের বর্ণনা: নিজে করলে V-ing, তার ওপর হলে V3।", lesson: "infinitive-participle" },
  unreal: { name: "If, wish, as if, it is time", why: "যা সত্যি নয় বা এখনো হয়নি, তার জন্য verb এক ধাপ অতীতে যায়।", lesson: "unreal-forms" },
} as const satisfies Record<string, { name: string; why: string; lesson: string }>;
export type VerbRule = keyof typeof VERB_RULES;
