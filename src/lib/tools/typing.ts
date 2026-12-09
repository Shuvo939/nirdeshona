/*
 * Typing practice scoring (pure, runs in the browser). Work is counted in words, not "5 keystrokes",
 * because a Bangla word takes very different key counts on Avro, Bijoy or a phone keyboard.
 * Text is compared after Unicode NFC so the same letter typed two ways still matches.
 */

export type WordState = "done" | "wrong" | "current" | "todo";

export type TypingScore = {
  /** Words typed that match the passage. */
  correct: number;
  /** Words typed that don't. */
  wrong: number;
  /** Correct words per minute. */
  wpm: number;
  /** Share of typed letters that match, 0–100. */
  accuracy: number;
  /** The passage is typed to its end. */
  finished: boolean;
};

const norm = (s: string) => s.normalize("NFC");
export const words = (s: string) => norm(s).trim().split(/\s+/).filter(Boolean);
const letters = (s: string) => Array.from(norm(s));

/** State of each passage word for the typed text (the last, unfinished word is "current"). */
export function wordStates(passage: string, typed: string): WordState[] {
  const want = words(passage);
  const got = words(typed);
  const open = typed.length > 0 && !/\s$/.test(typed); // still typing the last word
  return want.map((w, i) => {
    if (i < got.length - (open ? 1 : 0)) return got[i] === w ? "done" : "wrong";
    if (i === got.length - (open ? 1 : 0)) return "current";
    return "todo";
  });
}

/** Letters right in the current word so far (to flag a typo before the space). */
export function currentOk(passage: string, typed: string): boolean {
  if (!typed || /\s$/.test(typed)) return true;
  const got = words(typed);
  const target = words(passage)[got.length - 1] ?? "";
  return target.startsWith(got[got.length - 1] ?? "");
}

export function score(passage: string, typed: string, ms: number): TypingScore {
  const want = words(passage);
  const got = words(typed);
  const open = typed.length > 0 && !/\s$/.test(typed);
  let correct = 0;
  let wrong = 0;
  let good = 0;
  let total = 0;
  got.forEach((w, i) => {
    const target = want[i] ?? "";
    const last = open && i === got.length - 1;
    // The word being typed counts only once it is complete and right.
    if (!last || w === target) {
      if (w === target) correct++;
      else if (!last) wrong++;
    }
    const a = letters(w);
    const b = letters(target);
    total += a.length;
    a.forEach((ch, k) => {
      if (ch === b[k]) good++;
    });
  });
  const minutes = ms / 60000;
  const finished = got.length >= want.length && (got[want.length - 1] === want[want.length - 1] || !open);
  return {
    correct,
    wrong,
    wpm: minutes > 0.05 ? Math.round(correct / minutes) : 0,
    accuracy: total ? Math.round((good / total) * 100) : 100,
    finished: want.length > 0 && finished,
  };
}

/** Practice passages: short, original, everyday text. */
export const PASSAGES: Record<"bn" | "en", string[]> = {
  bn: [
    "প্রতিদিন অল্প অল্প করে পড়লে বড় পরীক্ষার আগে চাপ অনেক কমে যায়। সকালে পনেরো মিনিট আগের দিনের পড়া মনে করার চেষ্টা করুন, তারপর বই খুলে মিলিয়ে নিন। ভুলগুলো আলাদা খাতায় লিখে রাখলে শেষ সময়ে শুধু সেটুকু দেখলেই চলে।",
    "বাংলাদেশ নদীমাতৃক দেশ। পদ্মা, মেঘনা আর যমুনা এ দেশের মানুষের জীবন ও জীবিকার সঙ্গে জড়িয়ে আছে। বর্ষায় নদী ভরে ওঠে, মাঠ সবুজ হয়, আবার কখনো বন্যায় ঘরবাড়িও ভেসে যায়। তাই নদীকে ভালোবাসার পাশাপাশি তাকে বুঝে চলাও জরুরি।",
    "একটি ভালো অভ্যাস গড়ে তুলতে প্রথমে কাজটিকে খুব ছোট করে নিন। রোজ দুই পৃষ্ঠা পড়া, পাঁচ মিনিট হাঁটা বা দশটি নতুন শব্দ শেখা দিয়ে শুরু করুন। নিয়মিত হলে ধীরে ধীরে সময় বাড়ান। মনে রাখবেন, একদিনে বেশি করার চেয়ে প্রতিদিন অল্প করা অনেক বেশি কাজে দেয়।",
    "মোবাইল ফোন আমাদের অনেক কাজ সহজ করেছে, কিন্তু অতিরিক্ত ব্যবহার মনোযোগ নষ্ট করে। পড়ার সময় ফোনটি অন্য ঘরে রাখুন অথবা নোটিফিকেশন বন্ধ করুন। পঁচিশ মিনিট মন দিয়ে পড়ে পাঁচ মিনিট বিরতি নিন। এভাবে কয়েকবার করলে দেখবেন কম সময়ে বেশি পড়া হয়ে গেছে।",
  ],
  en: [
    "Reading a little every day makes big exams far less stressful. Spend fifteen minutes each morning recalling what you studied the day before, then open the book and check. Keep your mistakes in a separate notebook so that, near the exam, you only need to look at those pages.",
    "A good habit starts small. Read two pages, walk for five minutes or learn ten new words a day. Once it feels easy, add a little more. Doing a small amount every day is worth far more than doing a lot once and then stopping for a week.",
    "Phones make many things easier, but they also break our focus. While studying, leave the phone in another room or turn off notifications. Work with full attention for twenty five minutes, then rest for five. After a few rounds you will notice how much more you get done.",
    "Bangladesh is a land of rivers. The Padma, the Meghna and the Jamuna shape the lives and work of millions of people. In the rainy season the rivers rise and the fields turn green, yet floods can also wash homes away. Loving a river means learning to live wisely beside it.",
  ],
};
