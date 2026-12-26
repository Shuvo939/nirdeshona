/* Disha's small text rules (pure, tested in disha-rules.test.ts). */

/** The question is about the page on screen ("explain this lesson", "এই লেখার মূল কথা কী"), not a topic of its own. */
export function aboutHere(message: string): boolean {
  return /(এই|এ)\s*(পাঠ|লেসন|লেখা|পোস্ট|আর্টিকেল|প্রবন্ধ|অধ্যায়|পেজ|পাতা|অংশ|টপিক|বিষয়টা)|এখান থেকে|এখানে কী (বল|লেখ)|উপরের (লেখা|অংশ|পাঠ|কোড)|আমাকে\s*\S*\s*প্রশ্ন করো|আমাকে যাচাই|\b(this|the) (lesson|article|post|page|chapter|topic)\b|\bfrom here\b|\bask me \d+ questions?\b|\bquiz me\b|\bsummar(y|i[sz]e) (this|it)\b/i.test(message.normalize("NFC"));
}

/** Worth keeping as a learned answer: short, no numbers to work out, nothing that points at a page or a conversation. */
export function reusable(message: string): boolean {
  const m = message.trim();
  return m.length >= 8 && m.length <= 160 && !/[\d০-৯]/.test(m) && !m.includes("\n") && !aboutHere(m) && !/(^|\s)(এটা|এটি|ওটা|সেটা|আগের|উপরের|it|that|above|previous)(\s|$)/i.test(m);
}
