import type { Locale } from "@/lib/i18n/config";

import { NO_WORK, type Board, type Session } from "./plan-items";
import { addDays } from "./planner-rules";

/* The routine a guest sees: made up, and called a sample on the page. */

const ROWS: [weekday: number, startMin: number, minutes: number, bn: string, en: string, activity: Session["activity"]][] = [
  [6, 1080, 45, "পদার্থবিজ্ঞান: গতিবিদ্যা", "Physics: Dynamics", "read"],
  [6, 1140, 45, "পদার্থবিজ্ঞান: গতিবিদ্যা", "Physics: Dynamics", "practice"],
  [0, 1080, 45, "উচ্চতর গণিত", "Higher maths", "practice"],
  [0, 1140, 30, "ভুলের রিভিশন", "Revise mistakes", "review"],
  [1, 1080, 45, "রসায়ন", "Chemistry", "read"],
  [1, 1140, 45, "আইসিটি: সংখ্যা পদ্ধতি", "ICT: Number systems", "practice"],
  [2, 1080, 45, "বাংলা", "Bangla", "read"],
  [2, 1140, 45, "ইংরেজি", "English", "read"],
  [3, 1080, 45, "জীববিজ্ঞান", "Biology", "read"],
  [3, 1140, 30, "ভুলের রিভিশন", "Revise mistakes", "review"],
  [4, 1080, 45, "উচ্চতর গণিত", "Higher maths", "practice"],
  [4, 1140, 45, "রসায়ন", "Chemistry", "practice"],
  [5, 600, 90, "মডেল টেস্ট", "Mock test", "exam"],
];

export function sampleBoard(lang: Locale, today: string): Board & { focus: { day: string; seconds: number }[] } {
  const sessions: Session[] = ROWS.map(([weekday, startMin, minutes, bn, en, activity], i) => ({ ...NO_WORK, activity, id: `s${i}`, weekday, startMin, minutes, subject: lang === "bn" ? bn : en, note: null, since: addDays(today, -60) }));
  const checks: Board["checks"] = [];
  const focus: { day: string; seconds: number }[] = [];
  for (let k = 1; k <= 45; k++) {
    const day = addDays(today, -k);
    const wd = new Date(`${day}T00:00:00Z`).getUTCDay();
    const list = sessions.filter((s) => s.weekday === wd);
    // Most days all of it, now and then only the first.
    for (const s of k % 6 === 4 ? list.slice(0, 1) : list) checks.push({ id: s.id, day, auto: false });
    focus.push({ day, seconds: (k % 6 === 4 ? 35 : 80) * 60 });
  }
  const first = sessions.find((s) => s.weekday === new Date(`${today}T00:00:00Z`).getUTCDay());
  if (first) checks.push({ id: first.id, day: today, auto: false });
  return { sessions, tasks: [], checks, past: [], focus };
}
