import type { DeskTool } from "@/lib/study/tools";

/** From this many words on, what is in the box is a text to work with, not a question. */
export const TEXT_WORDS = 60;

const SAYS: [DeskTool, RegExp][] = [
  ["planner", /রুটিন|পড়ার প্ল্যান|\broutine\b|study plan|\btimetable\b/i],
  ["quiz", /(কুইজ|এমসিকিউ|\bmcqs?\b|\bquiz(zes)?\b).{0,30}(বানা|তৈরি|দাও|দিন|make|create|from|notes?|নোট)|(বানা|তৈরি|make|create|নোট থেকে).{0,30}(কুইজ|এমসিকিউ|\bmcqs?\b|\bquiz)/i],
  ["writing", /(উত্তর|খাতা|সৃজনশীল|রচনা).{0,24}(যাচাই|দেখে দা|দেখে দি|নম্বর দা|নম্বর দি|মূল্যায়ন)|(check|mark|grade).{0,20}\b(answer|essay|writing)\b/i],
  ["coach", /দুর্বল|প্রস্তুতি (কেমন|কতটুকু)|কোথায় পিছিয়ে|\bweak(est)? (chapters?|topics?|areas?)\b|how (prepared|ready) am i/i],
  ["pdf", /পিডিএফ|\bpdf\b/i],
];

/** Which tools fit what someone is writing to Disha, best first, at most two. Read in the browser: no AI, no request. */
export function deskHints(text: string): DeskTool[] {
  const t = text.normalize("NFC").trim();
  if (t.length < 4) return [];
  const words = t.split(/\s+/).length;
  if (words >= TEXT_WORDS) return ["quiz", "writing"];
  return SAYS.filter(([, re]) => re.test(t.replaceAll("\u09af\u09bc", "\u09df").replaceAll("\u09a1\u09bc", "\u09dc").replaceAll("\u09a2\u09bc", "\u09dd")) || re.test(t)).map(([k]) => k).slice(0, 2);
}
