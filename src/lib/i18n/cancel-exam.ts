import type { Locale } from "./config";

/** Calling off a running exam, the same words in the site's exams and in the courses. */
export const CANCEL_EXAM: Record<Locale, { button: string; title: string; text: string; yes: string; fail: string; over: string }> = {
  bn: {
    button: "পরীক্ষা বাতিল করো",
    title: "পরীক্ষাটি বাতিল করবে?",
    text: "এই পরীক্ষায় যা লিখেছ সব মুছে যাবে। কোনো ফল হবে না, আগের ফল আর অগ্রগতিও বদলাবে না। পরে নতুন করে দিতে পারবে।",
    yes: "বাতিল করো",
    fail: "বাতিল করা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো।",
    over: "এই পরীক্ষা আর বাতিল করা যায় না, জমা হয়ে গেছে।",
  },
  en: {
    button: "Cancel this exam",
    title: "Cancel this exam?",
    text: "Everything you wrote in it will be deleted. It gives no result, and your earlier results and progress stay as they are. You can start afresh later.",
    yes: "Cancel the exam",
    fail: "It could not be cancelled. Check your connection and try again.",
    over: "This exam can't be cancelled any more: it has been handed in.",
  },
};
