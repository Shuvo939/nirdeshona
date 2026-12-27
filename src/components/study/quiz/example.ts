import type { Locale } from "@/lib/i18n/config";
import type { QuizQuestion } from "@/lib/quizmaker/rules";

/* A ready-made quiz, so anyone can play one before using a credit. */

const bn: { title: string; text: string; questions: QuizQuestion[] } = {
  title: "সালোকসংশ্লেষণ",
  text: "সালোকসংশ্লেষণ হলো সবুজ উদ্ভিদের খাদ্য তৈরির প্রক্রিয়া। পাতার ক্লোরোফিল সূর্যের আলো শোষণ করে। সেই শক্তিতে পানি ও কার্বন ডাই-অক্সাইড থেকে গ্লুকোজ তৈরি হয় এবং উপজাত হিসেবে অক্সিজেন বের হয়। পাতার নিচের দিকের স্টোমাটা দিয়ে গ্যাস আসা-যাওয়া করে।",
  questions: [
    { kind: "mcq", stem: "সালোকসংশ্লেষণে উপজাত হিসেবে কোন গ্যাস বের হয়?", options: ["নাইট্রোজেন", "অক্সিজেন", "কার্বন ডাই-অক্সাইড", "হাইড্রোজেন"], correct: 1, accept: [], explanation: "গ্লুকোজ তৈরির সময় পানি ভেঙে অক্সিজেন বের হয়।", line: "উপজাত হিসেবে অক্সিজেন বের হয়" },
    { kind: "tf", stem: "ক্লোরোফিল সূর্যের আলো শোষণ করে।", options: ["true", "false"], correct: 0, accept: [], explanation: "ক্লোরোফিল পাতার সবুজ রঞ্জক, আলোর শক্তি এটিই ধরে।", line: "পাতার ক্লোরোফিল সূর্যের আলো শোষণ করে" },
    { kind: "fill", stem: "পাতার ____ দিয়ে গ্যাস আসা-যাওয়া করে।", options: [], correct: -1, accept: ["স্টোমাটা", "পত্ররন্ধ্র"], explanation: "স্টোমাটা পাতার খুব ছোট ছিদ্র, বেশির ভাগ থাকে নিচের দিকে।", line: "পাতার নিচের দিকের স্টোমাটা দিয়ে গ্যাস আসা-যাওয়া করে" },
  ],
};
const en: typeof bn = {
  title: "Photosynthesis",
  text: "Photosynthesis is how green plants make their food. Chlorophyll in the leaves absorbs sunlight. With that energy, water and carbon dioxide become glucose, and oxygen is given off as a by-product. Gases pass through stomata, mostly on the underside of the leaf.",
  questions: [
    { kind: "mcq", stem: "Which gas is given off as a by-product of photosynthesis?", options: ["Nitrogen", "Oxygen", "Carbon dioxide", "Hydrogen"], correct: 1, accept: [], explanation: "Water is split while glucose is made, and that releases oxygen.", line: "oxygen is given off as a by-product" },
    { kind: "tf", stem: "Chlorophyll absorbs sunlight.", options: ["true", "false"], correct: 0, accept: [], explanation: "Chlorophyll is the green pigment that catches the energy of light.", line: "Chlorophyll in the leaves absorbs sunlight" },
    { kind: "fill", stem: "Gases pass through the ____ of the leaf.", options: [], correct: -1, accept: ["stomata", "stoma"], explanation: "Stomata are tiny openings, mostly on the underside.", line: "Gases pass through stomata" },
  ],
};
export const quizExample = (lang: Locale) => (lang === "en" ? en : bn);
