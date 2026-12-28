/*
 * "রবীন্দ্রনাথের একটা উক্তি দাও", "quotes about courage": a wish for a quote, asked of Disha. Pure.
 * A question about a quote (whose is it, what does it mean, change the narration) is the teacher's.
 */
const SAYING = /(বাণী|বানী|উক্তি|\bquotes?\b|\bquotations?\b|\bsayings?\b)/i;
const NOT = /(কার|বলেছেন|বলেছিলেন|প্রত্যক্ষ|পরোক্ষ|পরিবর্তন|ব্যাখ্যা|অর্থ|মানে|লেখ|লিখ|শুভেচ্ছা|কীভাবে|কিভাবে|সেভ|পাঠাব|জমা|রিপোর্ট|\bwhos?e?\b|\bsaid\b|explain|direct|narration|mean|change|price|\bhow\b|\bsave|submit|\bsend|\bwrite|report)/i;
const FILLER = new Set(
  "একটা একটি একটু কিছু কয়েকটা কয়েকটি দাও দিন দেন দেবে দেবেন দিবেন বলো বল বলুন বলেন শোনাও শোনান দেখাও দেখান চাই লাগবে নিয়ে সম্পর্কে বিষয়ে বিষয়ক উপর সেরা সুন্দর ভালো বিখ্যাত আজকের আমাকে আমার জন্য আছে খুঁজে এর র কী কি মূলক a an the some any give me show tell find about on by from of famous best good nice please today today's i want need for do you have is are there"
    .normalize("NFC")
    .split(" "),
);

/** What the quote should be about or by; "" for any quote; null when they don't ask for one. */
export function wantedSaying(message: string): string | null {
  const m = message.normalize("NFC").trim();
  const words = m.split(/[\s,।!?.“”"]+/u).filter(Boolean);
  if (words.length > 10 || !SAYING.test(m) || NOT.test(m)) return null;
  return words
    .filter((w) => !SAYING.test(w) && !FILLER.has(w.toLowerCase()))
    .join(" ")
    .slice(0, 80);
}
