/* What a question to Disha was about, for the admin's counts (pure). */
import { clean } from "./talk";

export const TOPICS = ["exams", "results", "courses", "ict", "account", "plans", "credits", "community", "circulars", "study", "talk", "other"] as const;
export type Topic = (typeof TOPICS)[number];

const RULES: [Topic, RegExp][] = [
  ["credits", /ক্রেডিট|credit/],
  ["plans", /প্ল্যান|সাবস্ক্রিপশন|ট্রায়াল|পেমেন্ট|বিকাশ|দাম কত|\b(plan|pricing|price|payment|trial|subscription)\b|(^| )(প্রো|pro)( |$)/],
  ["results", /ফলাফল|রেজাল্ট|মেধাতালিকা|কোথায় ভুল|আমার নম্বর|\b(results?|marks|leaderboard|merit)\b/],
  ["account", /অ্যাকাউন্ট|একাউন্ট|লগইন|পাসওয়ার্ড|প্রোফাইল|নোটিফিকেশন|\b(account|log ?in|password|profile|notification|sign ?(in|up))\b/],
  ["circulars", /সার্কুলার|নিয়োগ|ভর্তি বিজ্ঞপ্তি|\b(circular|job notice)\b/],
  ["ict", /আইসিটি|লজিক গেট|সি প্রোগ্রাম|এইচটিএমএল|\b(ict|html|logic gate|c program|sql|database)\b/],
  ["courses", /কোর্স|পাঠ( |$)|সার্টিফিকেট|\b(course|lesson|certificate)s?\b/],
  ["exams", /পরীক্ষা|কুইজ|মডেল টেস্ট|প্রশ্নব্যাংক|\b(exam|quiz|test)s?\b/],
  ["community", /কমিউনিটি|গ্রুপ|ব্লগ|মেসেজ|\b(community|group|blog|message)s?\b/],
];

export function topicOf(question: string, source: string, page: string | null): Topic {
  if (source === "smalltalk" || source === "chat") return "talk";
  const q = clean(question);
  const hit = RULES.find(([, re]) => re.test(q))?.[0];
  if (hit) return hit;
  if (page?.startsWith("/ict")) return "ict";
  return source === "ai" || source === "learned" || source === "kb" ? "study" : "other";
}
