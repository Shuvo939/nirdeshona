import type { Locale } from "@/lib/i18n/config";

import type { TopicDetail } from "./index";
import { buildStats, type CoachExtras, type CoachPlan, type CoachStats, type Ready, type TopicRow } from "./rules";
import type { PlanTask } from "./tasks";

/* What a guest sees on the coach's page: made-up results, called a sample there. */

export function coachSample(lang: Locale) {
  const bn = lang === "bn";
  const w = (b: string, e: string) => (bn ? b : e);
  const row = (s: string, subject: string, c: string, chapter: string, answered: number, score: number, sec: number): TopicRow => ({ subjectId: s, subject, chapterId: c, chapter, answered, score, max: answered, timeMs: answered * sec * 1000 });
  const physics = w("পদার্থবিজ্ঞান", "Physics");
  const ict = w("আইসিটি", "ICT");
  const stats: CoachStats = buildStats(
    [
      row("p", physics, "p1", w("নিউটনিয়ান বলবিদ্যা", "Newtonian mechanics"), 24, 10, 52),
      row("p", physics, "p2", w("ভেক্টর", "Vectors"), 18, 12, 61),
      row("p", physics, "p3", w("কাজ, শক্তি ও ক্ষমতা", "Work, energy and power"), 15, 13, 44),
      row("i", ict, "i1", w("সংখ্যা পদ্ধতি ও ডিজিটাল ডিভাইস", "Number systems and digital devices"), 30, 26, 35),
      row("i", ict, "i2", w("প্রোগ্রামিং ভাষা", "Programming"), 12, 6, 95),
      row("i", ict, "i3", w("ডেটাবেজ", "Databases"), 3, 2, 40),
    ],
    { score: 34, max: 50 },
    { score: 29, max: 50 },
  );
  const extras: CoachExtras = {
    byType: [{ key: "mcq_single", answered: 78, pct: 0.71 }, { key: "fill_blank", answered: 14, pct: 0.57 }, { key: "true_false", answered: 10, pct: 0.7 }],
    byDifficulty: [{ key: "easy", answered: 40, pct: 0.85 }, { key: "medium", answered: 42, pct: 0.64 }, { key: "hard", answered: 20, pct: 0.45 }],
    byHour: [{ key: "evening", answered: 60, pct: 0.72 }, { key: "night", answered: 30, pct: 0.55 }, { key: "morning", answered: 12, pct: 0.75 }],
    weeks: [],
    recent: [],
    due: 7,
    last14: 50,
    week: [{ answered: 28, pct: 0.68 }, { answered: 22, pct: 0.6 }],
  };
  const ready: Ready[] = [{ subjectId: "p", subject: physics, chapters: 10, tried: 3, strong: 1 }, { subjectId: "i", subject: ict, chapters: 6, tried: 2, strong: 1 }];
  const plan: CoachPlan = {
    summary: w("গত দুই সপ্তাহে নম্বর ৫৮% থেকে ৬৮% হয়েছে, দারুণ এগোচ্ছেন। এখন বলবিদ্যা আর প্রোগ্রামিং-এ সবচেয়ে বেশি সময় দিন।", "Your marks went from 58% to 68% in two weeks, which is good progress. Give most time to mechanics and programming now."),
    steps: [],
    tips: [{ topic: w("নিউটনিয়ান বলবিদ্যা", "Newtonian mechanics"), tip: w("অঙ্কের আগে বলগুলোর ছবি আঁকুন, তারপর সূত্র বসান।", "Draw the forces first, then put them in the formula.") }],
  };
  const task = (id: string, pos: number, title: string, minutes: number, activity: PlanTask["activity"], done = false): PlanTask => ({ id, pos, title, minutes, activity, done, subjectId: null, chapterId: null, courseId: null, day: null, startMin: null, auto: false });
  const tasks: PlanTask[] = [
    task("t1", 1, w("নিউটনের তিনটি সূত্র আর বলের চিত্র পড়ুন", "Read Newton's three laws and force diagrams"), 40, "read", true),
    task("t2", 1, w("বলবিদ্যার ১৫টি প্রশ্ন অনুশীলন করুন", "Practise 15 questions on mechanics"), 30, "practice"),
    task("t3", 2, w("প্রোগ্রামিং: লুপের ১০টি প্রশ্ন করুন", "Programming: 10 questions on loops"), 35, "practice"),
    task("t4", 3, w("আগের ভুলগুলো আবার দেখুন", "Go over earlier mistakes"), 20, "review"),
  ];
  const slip = (right: number, slips: TopicDetail["slips"], types: TopicDetail["types"], stems: string[]): TopicDetail => ({ right, slips, types, questions: stems.map((stem, i) => ({ id: String(i), stem, attemptId: "", kind: slips[0].kind })) });
  const details: Record<string, TopicDetail> = {
    "p:p1": slip(10, [{ kind: "wrong", n: 8 }, { kind: "rushed", n: 4 }, { kind: "blank", n: 2 }], [{ type: "mcq_single", n: 20, wrong: 11 }, { type: "fill_blank", n: 4, wrong: 3 }], [w("লিফট উপরে উঠলে ওজন বেশি মনে হয় কেন?", "Why do you feel heavier in a lift going up?"), w("৫ কেজি ভরের বস্তুতে ২০ নিউটন বল দিলে ত্বরণ কত?", "What is the acceleration of 5 kg under a force of 20 N?")]),
    "p:p2": slip(12, [{ kind: "slow", n: 4 }, { kind: "wrong", n: 2 }], [{ type: "mcq_single", n: 18, wrong: 6 }], [w("দুটি ভেক্টরের লব্ধি সর্বনিম্ন হয় কখন?", "When is the resultant of two vectors smallest?")]),
    "p:p3": slip(13, [{ kind: "rushed", n: 2 }], [{ type: "mcq_single", n: 15, wrong: 2 }], [w("১ কিলোওয়াট-ঘণ্টা কত জুল?", "How many joules is 1 kWh?")]),
    "i:i1": slip(26, [{ kind: "wrong", n: 4 }], [{ type: "fill_blank", n: 10, wrong: 4 }], [w("(1011)₂ এর দশমিক মান কত?", "What is (1011)₂ in decimal?")]),
    "i:i2": slip(6, [{ kind: "slow", n: 4 }, { kind: "wrong", n: 2 }], [{ type: "mcq_single", n: 12, wrong: 6 }], [w("for লুপ শেষ হওয়ার পর i-এর মান কত?", "What is i after the for loop ends?")]),
    "i:i3": slip(2, [{ kind: "wrong", n: 1 }], [{ type: "mcq_single", n: 3, wrong: 1 }], [w("প্রাইমারি কি-এর বৈশিষ্ট্য কোনটি?", "Which is true of a primary key?")]),
  };
  return { stats, extras, ready, details, advice: { plan, batch: null, tasks, createdAt: "", current: true }, report: { tasks: { now: [9, 12] as [number, number], before: [7, 12] as [number, number] }, focus: { now: 340, before: 260 } } };
}
