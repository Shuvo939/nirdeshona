import type { Locale } from "@/lib/i18n/config";
import type { Run } from "@/lib/study/run-rules";

/* A finished check, written by hand, so anyone can see what the tool gives before using a credit. */

const bn: Run<"writing"> = {
  id: "example",
  tool: "writing",
  title: "বাংলাদেশের অর্থনীতিতে প্রবাসী আয়ের ভূমিকা আলোচনা করুন।",
  score: 3,
  max: 5,
  parentId: null,
  shareKey: null,
  helpful: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  input: {
    question: "বাংলাদেশের অর্থনীতিতে প্রবাসী আয়ের ভূমিকা আলোচনা করুন।",
    level: null,
    bankId: null,
    parts: [
      {
        label: "",
        marks: 5,
        answer:
          "প্রবাসীরা বিদেশে কাজ করে দেশে যে অর্থ পাঠান তাকে প্রবাসী আয় বা রেমিট্যান্স বলে। এটি দেশের বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়, ফলে আমদানির খরচ মেটানো সহজ হয়। প্রবাসী আয়ে গ্রামের পরিবারগুলোর সংসার চলে। এটি দেশের জন্য খুব ভালো।",
      },
    ],
  },
  result: {
    score: 3,
    marks: 5,
    verdict: "সংজ্ঞা আর রিজার্ভের কথাটা পরিষ্কার লিখেছেন। উদাহরণ বা তথ্য আর একটি উপসংহার যোগ করলে পুরো নম্বরের কাছে চলে যাবেন।",
    strengths: ["শুরুতেই রেমিট্যান্সের সংজ্ঞা দিয়েছেন।", "রিজার্ভের সঙ্গে আমদানির সম্পর্কটা দেখিয়েছেন।"],
    improve: ["কর্মসংস্থান বা দারিদ্র্য কমার একটি পয়েন্ট যোগ করুন।", "একটি তথ্য বা উদাহরণ দিন, যেমন কোন দেশগুলো থেকে বেশি অর্থ আসে।", "শেষে এক লাইনে মূল কথাটা বলুন।"],
    mistakes: ["no_example", "missing_points"],
    criteria: [
      { part: 0, name: "প্রবাসী আয়ের সংজ্ঞা", max: 1, got: 1, quote: "প্রবাসীরা বিদেশে কাজ করে দেশে যে অর্থ পাঠান তাকে প্রবাসী আয় বা রেমিট্যান্স বলে", advice: "" },
      { part: 0, name: "রিজার্ভ ও আমদানিতে ভূমিকা", max: 1.5, got: 1.5, quote: "বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়, ফলে আমদানির খরচ মেটানো সহজ হয়", advice: "" },
      { part: 0, name: "পরিবার, কর্মসংস্থান ও দারিদ্র্য কমায় প্রভাব", max: 1.5, got: 0.5, quote: "গ্রামের পরিবারগুলোর সংসার চলে", advice: "শুধু সংসার চলার কথা আছে। শিক্ষা, বাড়িঘর বা ছোট ব্যবসায় বিনিয়োগের কথাও লিখুন।" },
      { part: 0, name: "উদাহরণ ও উপসংহার", max: 1, got: 0, quote: "", advice: "একটি উদাহরণ দিন আর শেষে মূল কথাটা এক লাইনে বলুন।" },
    ],
    sample:
      "বিদেশে কর্মরত নাগরিকদের পাঠানো অর্থকে প্রবাসী আয় বা রেমিট্যান্স বলে। প্রথমত, এটি বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়, ফলে জ্বালানি ও কাঁচামাল আমদানির খরচ মেটানো যায়। দ্বিতীয়ত, গ্রামের লাখো পরিবার এই আয়ে খাবার, শিক্ষা ও চিকিৎসার খরচ চালায়, এতে দারিদ্র্য কমে। তৃতীয়ত, অনেকে এই অর্থে ছোট ব্যবসা বা খামার করেন, তাতে নতুন কর্মসংস্থান হয়। যেমন, মধ্যপ্রাচ্য থেকে পাঠানো অর্থে অনেক গ্রামে মাছের খামার গড়ে উঠেছে। তাই প্রবাসী আয় দেশের অর্থনীতির একটি শক্ত ভিত্তি।",
  },
};

const en: Run<"writing"> = {
  ...bn,
  title: "Why are trees important to us?",
  input: {
    question: "Why are trees important to us?",
    level: null,
    bankId: null,
    parts: [{ label: "", marks: 5, answer: "Trees are our best friends. They give us oxygen and take in carbon dioxide, so the air stays clean. We also get fruit and wood from trees. Trees are very good for us and everybody likes them." }],
  },
  result: {
    score: 3,
    marks: 5,
    verdict: "You explain clean air clearly and name two things we get from trees. An example and a closing sentence would bring you close to full marks.",
    strengths: ["You give the reason the air stays clean, not only the fact.", "Your sentences are short and correct."],
    improve: ["Add how trees protect soil or reduce floods.", "Give one example from your own area.", "Finish with what we should do."],
    mistakes: ["no_example", "missing_points"],
    criteria: [
      { part: 0, name: "Clean air", max: 1.5, got: 1.5, quote: "They give us oxygen and take in carbon dioxide, so the air stays clean", advice: "" },
      { part: 0, name: "Things we get from trees", max: 1, got: 1, quote: "We also get fruit and wood from trees", advice: "" },
      { part: 0, name: "Soil, floods and climate", max: 1.5, got: 0.5, quote: "Trees are very good for us", advice: "Say how: roots hold the soil, and shade keeps places cool." },
      { part: 0, name: "Example and conclusion", max: 1, got: 0, quote: "", advice: "Give one example and end with what we should do." },
    ],
    sample:
      "Trees are important for our life and environment. First, they give us oxygen and take in carbon dioxide, so the air stays clean. Second, we get fruit, wood and medicine from them. Third, their roots hold the soil and protect the land from floods. For example, the trees of the Sundarbans protect our coast from storms. So we should plant more trees and look after them.",
  },
};

export const writingExample = (lang: Locale) => (lang === "en" ? en : bn);
