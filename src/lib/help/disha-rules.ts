import type { Lang } from "./agent-core";
import { wantsWriting } from "./ask";
import { chatSubject } from "./chat-subject";
import { readQuestion } from "./same";

/* Disha's small text rules (pure, tested in disha-rules.test.ts). */

/** The question is about the page on screen ("explain this lesson", "এই লেখার মূল কথা কী"), not a topic of its own. */
export function aboutHere(message: string): boolean {
  return /(এই|এ)\s*(পাঠ|লেসন|লেখা|পোস্ট|আর্টিকেল|প্রবন্ধ|অধ্যায়|পেজ|পাতা|অংশ|টপিক|বিষয়টা)|এখান থেকে|এখানে কী (বল|লেখ)|উপরের (লেখা|অংশ|পাঠ|কোড)|আমাকে\s*\S*\s*প্রশ্ন করো|আমাকে যাচাই|\b(this|the) (lesson|article|post|page|chapter|topic)\b|\bfrom here\b|\bask me \d+ questions?\b|\bquiz me\b|\bsummar(y|i[sz]e) (this|it)\b/i.test(message.normalize("NFC"));
}

const POINTS = /(?:^|\s)(?:এটা|এটি|এটার|ওটা|সেটা|সেটি|এর|এগুলো|এগুলোর|ওগুলো|তার|তাদের|এদের|ঐটা|আগের|উপরের|প্রথমটা|দ্বিতীয়টা|শেষেরটা|it|its|that|this|these|those|they|them|their|above|previous|eta|etar|seta|ota)(?=\s|[?।,.!]|$)/iu;
/** On a lesson or a post, with nothing said before: "এটা বুঝিয়ে দাও" is about what is open. */
export const pointsHere = (message: string, lang: Lang) => /^(?:আমাকে |একটু |please |explain )*(?:এটা|এটি|এইটা|এগুলো|this|eta)(?=\s|[?।]|$)/iu.test(message.normalize("NFC").trim()) && leansOn(message, lang);
const GOES_ON = /^(?:আর|আচ্ছা|তাহলে|তারপর|কিন্তু|মানে|and|then|so|but|what about|how about|ar|tahole)(?=\s)/iu;
/** Only makes sense after the question before it ("এর সুবিধা কী?", "কেন?", "and why is it important?"). */
export function leansOn(message: string, lang: Lang): boolean {
  const m = message.normalize("NFC").trim();
  if (m.length > 160) return false;
  const { core, sums } = readQuestion(m, lang);
  if (!core.length && !sums.length) return true;
  return (POINTS.test(m) && core.length <= 6) || (GOES_ON.test(m) && core.length <= 3);
}

const OWN = /(?:^|\s)(?:আমি|আমার|আমাকে|আমাদের|আমরা|তুমি|তোমার|তোমাকে|আপনি|আপনার|i|i'm|im|my|me|you|your|we|ami|amar|tumi|tomar)(?=\s|[?।,.!]|$)/iu;
/** Something to learn or work out (steps 2 to 4), not a chat about somebody's day. */
export function studyQuestion(message: string, lang: Lang): boolean {
  const { core, sums } = readQuestion(message, lang);
  if (wantsWriting(message) || sums.length >= 2) return true;
  if (!core.length) return false;
  return !OWN.test(message.normalize("NFC")) || chatSubject([message]) !== "other" || /বোঝা|বুঝা|বুঝি|শেখা|শিখ|ব্যাখ্যা|সমাধান|অনুবাদ|বানান|শুদ্ধ|ভুলটা|ভুল কোথায়|ইঙ্গিত|check kor|summari[sz]e|proofread|grammar|mistake|hint|explain|teach|solve|translate|understand/i.test(message);
}
