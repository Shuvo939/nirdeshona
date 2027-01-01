/* What a conversation with Disha is about, to group and find it by (pure, by words; no AI). */

export const CHAT_SUBJECTS = ["ict", "math", "physics", "chemistry", "biology", "bangla", "english", "gk", "site", "other"] as const;
export type ChatSubject = (typeof CHAT_SUBJECTS)[number];

const RULES: [ChatSubject, RegExp][] = [
  ["ict", /আইসিটি|লজিক গেট|গেইট|বাইনারি|হেক্সা|অক্টাল|প্রোগ্রাম|অ্যালগরিদম|ফ্লোচার্ট|ডেটাবেজ|ডাটাবেজ|এইচটিএমএল|নেটওয়ার্ক|টপোলজি|ভেরিয়েবল|\b(ict|html|css|python|sql|binary|hexadecimal|logic gate|algorithm|flowchart|database|printf|scanf|c program)\b/],
  ["physics", /পদার্থ|নিউটন|ওহম|বেগ|ত্বরণ|ভরবেগ|তড়িৎ|চৌম্বক|মহাকর্ষ|তরঙ্গ|প্রতিসরণ|\b(physics|newton|velocity|acceleration|momentum|ohm|gravity|refraction)\b/],
  ["chemistry", /রসায়ন|পর্যায় সারণি|জারণ|বিজারণ|অম্ল|ক্ষারক|যোজনী|\b(chemistry|periodic table|oxidation|valency|mole|acid)\b/],
  ["biology", /জীববিজ্ঞান|কোষ|ডিএনএ|সালোকসংশ্লেষণ|উদ্ভিদ|প্রাণী|রক্ত|\b(biology|cell|dna|photosynthesis|mitosis|enzyme)\b/],
  ["math", /গণিত|অঙ্ক|সরল সুদ|চক্রবৃদ্ধি|মুনাফা|অনুপাত|ভগ্নাংশ|লগারিদম|জ্যামিতি|সমীকরণ|ত্রিভুজ|বৃত্ত|লসাগু|গসাগু|শতকরা|ত্রিকোণমিতি|উপপাদ্য|যোগজীকরণ|অন্তরীকরণ|ম্যাট্রিক্স|সম্ভাবনা|\b(math|maths|equation|triangle|algebra|integral|derivative|matrix|probability|percentage)\b|[\dxy)]\s*[=+^]\s*[\dxy(-]/],
  ["english", /ইংরেজি|\b(tense|narration|voice change|preposition|article|grammar|paragraph|synonym|antonym|right form|translate|english)\b/],
  ["bangla", /বাংলা (১ম|২য়|প্রথম|দ্বিতীয়|ব্যাকরণ|সাহিত্য)|ব্যাকরণ|সন্ধি|সমাস|কারক|বিভক্তি|প্রকৃতি|প্রত্যয়|ভাবসম্প্রসারণ|রবীন্দ্রনাথ|নজরুল|কবিতা/],
  ["gk", /সাধারণ জ্ঞান|মুক্তিযুদ্ধ|সংবিধান|রাজধানী|জাতিসংঘ|বিসিএস|\b(general knowledge|liberation war|constitution|capital of|bcs)\b/],
  ["site", /অ্যাকাউন্ট|পাসওয়ার্ড|লগইন|প্ল্যান|ক্রেডিট|সার্টিফিকেট|নির্দেশনা|ফলাফল|নোটিফিকেশন|\b(account|password|log ?in|plan|credit|certificate|nirdeshona)\b/],
];

const PAGES: [ChatSubject, RegExp][] = [["ict", /^\/(bn|en)\/ict(\/|$)/], ["english", /^\/(bn|en)\/english-(1st|2nd)(\/|$)/]];

/** By the first question that says it, else by the page it was asked on. */
export function chatSubject(questions: string[], path = ""): ChatSubject {
  for (const q of questions) {
    const t = q.normalize("NFC").toLowerCase();
    const hit = RULES.find(([, re]) => re.test(t))?.[0];
    if (hit) return hit;
  }
  return PAGES.find(([, re]) => re.test(path))?.[0] ?? "other";
}
