import "server-only";

import { and, asc, eq, gt, inArray, isNull, sql } from "drizzle-orm";

import { dhakaToday } from "@/lib/circulars/rules";
import { listCirculars } from "@/lib/circulars";
import { coachStats } from "@/lib/coach";
import { topicName } from "@/lib/coach/rules";
import { listOpenExams } from "@/lib/content/queries";
import { listCourses, myCourses } from "@/lib/courses";
import { db } from "@/lib/db";
import { attemptAnswers, courseLessons, courseModules, exams, levels, profiles } from "@/lib/db/schema";
import { listMyAttempts, resultParts } from "@/lib/exam/view";
import { stuckOf } from "@/lib/feed/activity";
import { learnsFrom } from "@/lib/feed/learn";
import { activePlan } from "@/lib/plans";
import { reviewStats } from "@/lib/study";
import { getPlan } from "@/lib/study/planner";
import { daysLeft } from "@/lib/study/planner-rules";
import { takesSubject } from "@/lib/syllabus/choices";

import type { Lang } from "./agent-core";
import type { AgentCard, AgentReply } from "./agent";
import type { SelfKind } from "./ask";
import { bankTopics } from "./quiz-bank";
import { askOf, chapterNo, type BankTopic } from "./quiz-topic";
import type { Facts } from "./starters";

/*
 * Disha on the reader's own study: where the last exam went wrong, weak chapters, what to do today,
 * the next lesson, revision waiting, a course or exam for their class. All from their own rows, no AI.
 */

const num = (n: number, lang: Lang) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en-US");

/** The result on screen when that is where they are asking, otherwise the latest one they may see. */
async function lastResult(userId: string, path?: string) {
  const now = Date.now();
  const seen = (await listMyAttempts(userId)).filter((a) => a.attempt.status === "graded" && a.attempt.maxScore > 0 && (!a.resultPublishAt || a.resultPublishAt.getTime() <= now));
  const here = path?.match(/\/exams\/attempt\/([0-9a-f-]{36})/)?.[1];
  return seen.find((a) => a.attempt.id === here) ?? seen[0] ?? null;
}

/** The first lesson not yet finished of the course opened most recently. */
async function nextLesson(userId: string) {
  const course = (await myCourses(userId)).find((c) => !c.completedAt && c.total > 0);
  if (!course) return null;
  const [lesson] = await db
    .select({ id: courseLessons.id, title: courseLessons.title, module: courseModules.title })
    .from(courseLessons)
    .innerJoin(courseModules, eq(courseModules.id, courseLessons.moduleId))
    .where(and(eq(courseLessons.courseId, course.id), sql`not exists (select 1 from lesson_progress p where p.lesson_id = ${courseLessons.id} and p.user_id = ${userId})`))
    .orderBy(asc(courseModules.sort), asc(courseLessons.sort))
    .limit(1);
  return { course, lesson: lesson ?? null };
}

async function myClass(userId: string) {
  const [p] = await db
    .select({ type: profiles.accountType, slug: profiles.levelSlug, group: profiles.groupSlug, subjects: profiles.subjectSlugs, id: levels.id, bn: levels.nameBn, en: levels.nameEn })
    .from(profiles)
    .leftJoin(levels, eq(levels.slug, profiles.levelSlug))
    .where(eq(profiles.userId, userId))
    .limit(1);
  return p ?? null;
}

/** Without a sign-in only "which course" and "which exam" have an answer. */
export async function selfAnswer(kind: SelfKind, lang: Lang, viewerId: string | null, path?: string): Promise<AgentReply> {
  const userId = viewerId ?? "";
  const bn = lang === "bn";
  const say = (text: string, suggestions: string[], cards?: AgentCard[]): AgentReply => ({ lang, text, cards: cards?.length ? cards : undefined, suggestions, source: "account" });
  const to = (path: string) => `/${lang}${path}`;

  if (kind === "mistakes") {
    const last = await lastResult(userId, path);
    if (!last) return say(bn ? `এখনো কোনো পরীক্ষার ফল নেই, তাই ভুলও নেই! 🙂 একটা দিয়ে দেখুন: [পরীক্ষা](${to("/exams")})।` : `No results yet, so no mistakes either! 🙂 Try one: [Exams](${to("/exams")}).`, [bn ? "আমার জন্য একটা পরীক্ষা বেছে দাও" : "Which exam should I take?"]);
    const rows = await db.select({ status: attemptAnswers.status, response: attemptAnswers.response, score: attemptAnswers.score, max: attemptAnswers.maxScore }).from(attemptAnswers).where(eq(attemptAnswers.attemptId, last.attempt.id));
    const blank = rows.filter((r) => r.response == null || r.status === "unanswered").length;
    const wrong = rows.filter((r) => r.response != null && r.status !== "unanswered" && r.score != null && r.score < r.max).length;
    const pct = Math.round((last.attempt.totalScore / last.attempt.maxScore) * 100);
    const text = bn
      ? `**${last.title}**: ${num(last.attempt.totalScore, lang)}/${num(last.attempt.maxScore, lang)} (${num(pct, lang)}%)।\n\n- ভুল বা আংশিক ঠিক: **${num(wrong, lang)}টি**\n- উত্তর দেননি: **${num(blank, lang)}টি**\n\nপ্রতিটির সঠিক উত্তর আর ব্যাখ্যা ফলাফলের পাতায় আছে। ভুলগুলো [রিভিশনেও](${to("/dashboard/review")}) জমা হয়েছে।`
      : `**${last.title}**: ${num(last.attempt.totalScore, lang)}/${num(last.attempt.maxScore, lang)} (${pct}%).\n\n- Wrong or partly right: **${wrong}**\n- Left blank: **${blank}**\n\nThe result page has the right answer and explanation for each. The wrong ones also wait in [Revision](${to("/dashboard/review")}).`;
    return say(text, bn ? ["আমি কোন অধ্যায়ে দুর্বল?", "আমার রিভিশন কয়টা বাকি?", "আজ কী পড়ব?"] : ["Where am I weak?", "How many revision cards are due?", "What should I study today?"], [{ title: bn ? "ফলাফল ও ব্যাখ্যা" : "Result and explanations", href: to(`/exams/attempt/${last.attempt.id}`), sub: last.title }]);
  }

  if (kind === "weak") {
    const s = await coachStats(userId, lang);
    if (!s.weak.length)
      return say(
        s.answered < 10
          ? bn ? `বলার মতো যথেষ্ট উত্তর এখনো জমেনি (${num(s.answered, lang)}টি)। দু-একটা পরীক্ষা দিলেই অধ্যায় ধরে দেখিয়ে দেব।` : `Not enough answers yet to say (${s.answered}). After an exam or two I can show it chapter by chapter.`
          : bn ? "গত ৯০ দিনের উত্তরে ৬০%-এর নিচে কোনো অধ্যায় নেই। দারুণ! 🎉" : "No chapter is below 60% in your last 90 days. Well done! 🎉",
        bn ? ["আজ কী পড়ব?", "আমার জন্য একটা পরীক্ষা বেছে দাও"] : ["What should I study today?", "Which exam should I take?"],
      );
// The chapters themselves are shown live, in the card of the talk (components/help/disha-skill.tsx).
    return {
      ...say(
        bn ? "আপনার গত ৯০ দিনের উত্তর থেকে দেখাচ্ছি। যেটা আগে ধরতে চান, পাশের বোতাম চাপলেই প্রশ্ন করব।" : "This is from your answers of the last 90 days. Press the button beside the one to take first and I'll quiz you.",
        bn ? ["আজ কী পড়ব?", "শেষ পরীক্ষায় কোথায় ভুল করলাম?"] : ["What should I study today?", "Where did I go wrong in my last exam?"],
      ),
      skill: { kind: "coach" as const },
    };
  }

  if (kind === "due") {
    const r = await reviewStats(userId);
    if (!r.due) return say(r.total ? (bn ? "এই মুহূর্তে রিভিশনে কিছু বাকি নেই। ✅ সময় হলে প্রশ্নগুলো নিজে থেকেই ফিরে আসবে।" : "Nothing is due for revision right now. ✅ Cards come back by themselves when it's time.") : bn ? "রিভিশনে এখনো কিছু জমেনি। পরীক্ষায় ভুল করা আর সেভ করা প্রশ্ন এখানে জমা হয়।" : "Your revision is empty so far. Questions you miss in exams or save come here.", [bn ? "আজ কী পড়ব?" : "What should I study today?"]);
    return say(bn ? `এখন **${num(r.due, lang)}টি** প্রশ্ন রিভিশনের অপেক্ষায়। ৫টি দিয়েও শুরু করা যায়।` : `**${r.due}** questions are due now. You can start with just 5.`, bn ? ["আমি কোন অধ্যায়ে দুর্বল?", "রিভিশন কীভাবে কাজ করে?"] : ["Where am I weak?", "How does revision work?"], [{ title: bn ? "রিভিশন শুরু করুন" : "Start revision", href: to("/dashboard/review/session"), sub: null }]);
  }

  if (kind === "next_lesson") {
    const n = await nextLesson(userId);
    if (!n) return say(bn ? `চলমান কোনো কোর্স নেই। [কোর্স](${to("/courses")}) থেকে একটা শুরু করতে পারেন।` : `You have no course in progress. Start one from [Courses](${to("/courses")}).`, [bn ? "আমার জন্য কোন কোর্স ভালো?" : "Which course is right for me?"]);
    const { course, lesson } = n;
    return say(
      bn ? `**${course.title}** কোর্সে ${num(course.total, lang)}টি পাঠের মধ্যে ${num(course.done, lang)}টি শেষ।${lesson ? " এখন এটা পড়ুন:" : ""}` : `You've finished ${course.done} of ${course.total} lessons in **${course.title}**.${lesson ? " Next up:" : ""}`,
      bn ? ["আজ কী পড়ব?", "কোর্সের সার্টিফিকেট পাব কীভাবে?"] : ["What should I study today?", "How do I get a course certificate?"],
      lesson ? [{ title: lesson.title, href: to(`/courses/${course.slug}/learn/${lesson.id}`), sub: lesson.module }] : [{ title: course.title, href: to(`/courses/${course.slug}`), sub: null }],
    );
  }

  if (kind === "pick_course" || kind === "pick_exam") {
    const c = viewerId ? await myClass(userId) : null;
    const cls = c?.id ? (bn ? c.bn : (c.en ?? c.bn)) : null;
    const note = cls ? "" : bn ? `\n\nআপনার শ্রেণি জানা থাকলে আরও ঠিকঠাক বলতে পারব: [শ্রেণি বেছে নিন](${to("/welcome?edit")})।` : `\n\nI can choose better if I know your class: [set it here](${to("/welcome?edit")}).`;
    if (kind === "pick_course") {
      const mine = new Set(viewerId ? (await myCourses(userId)).map((x) => x.id) : []);
      const own = c?.id ? await listCourses(lang, { levelId: c.id }, 6) : [];
      const list = [...own, ...(own.length < 3 ? await listCourses(lang, {}, 8) : [])].filter((x, i, a) => !mine.has(x.id) && a.findIndex((y) => y.id === x.id) === i).slice(0, 3);
      if (!list.length) return say(bn ? "এখনকার সব কোর্সেই আপনি ভর্তি আছেন। 👏" : "You're already in every course we have. 👏", [bn ? "এখন কোন পাঠ পড়ব?" : "What's my next lesson?"]);
      return say((own.length && cls ? (bn ? `আপনার শ্রেণি (${cls}) দেখে এগুলো আগে রাখলাম:` : `For your class (${cls}), I'd start with:`) : bn ? "এগুলো দেখতে পারেন:" : "Have a look at these:") + note, bn ? ["কোর্সের সার্টিফিকেট পাব কীভাবে?", "আজ কী পড়ব?"] : ["How do I get a course certificate?", "What should I study today?"], list.map((x) => ({ title: x.title, href: to(`/courses/${x.slug}`), sub: bn ? `${num(x.lessons, lang)}টি পাঠ` : `${x.lessons} lessons` })));
    }
    const list = (await listOpenExams(lang, { levelId: c?.id ?? undefined, limit: 30 })).filter((e) => e.exam.mode !== "live" && takesSubject(e.subjectSlug, { level: c?.slug ?? null, group: c?.group ?? null, subjects: c?.subjects })).slice(0, 4);
    if (!list.length) return say((bn ? `এই মুহূর্তে ঠিক আপনার শ্রেণির পরীক্ষা নেই। সব পরীক্ষা: [এখানে](${to("/exams")})।` : `There's no exam for your class right now. All exams are [here](${to("/exams")}).`) + note, [bn ? "নিজের কুইজ বানাব কীভাবে?" : "How do I make my own quiz?"]);
    return say((cls ? (bn ? `আপনার শ্রেণির (${cls}) পরীক্ষা:` : `Exams for your class (${cls}):`) : bn ? "এগুলো এখনই দেওয়া যায়:" : "You can take these now:") + note, bn ? ["নিজের কুইজ বানাব কীভাবে?", "আমি কোন অধ্যায়ে দুর্বল?"] : ["How do I make my own quiz?", "Where am I weak?"], list.map((e) => ({ title: e.exam.title, href: to(`/exams/${e.exam.slug}`), sub: (bn ? e.subjectBn : e.subjectEn) ?? null })));
  }

  // today: what waits first (revision), then the course, then the weakest chapter, else an exam.
  const [r, n, s] = await Promise.all([reviewStats(userId), nextLesson(userId), coachStats(userId, lang)]);
  const cards: AgentCard[] = [];
  if (r.due) cards.push({ title: bn ? `রিভিশন: ${num(Math.min(r.due, 10), lang)}টি প্রশ্ন` : `Revision: ${Math.min(r.due, 10)} questions`, href: to("/dashboard/review/session"), sub: bn ? `মোট বাকি ${num(r.due, lang)}টি` : `${r.due} due in all` });
  if (n?.lesson) cards.push({ title: n.lesson.title, href: to(`/courses/${n.course.slug}/learn/${n.lesson.id}`), sub: n.course.title });
  const w = s.weak[0];
  if (w) cards.push({ title: bn ? `অনুশীলন: ${topicName(w)}` : `Practice: ${topicName(w)}`, href: to(`/exams/practice?subject=${w.subjectId}${w.chapterId ? `&chapter=${w.chapterId}` : ""}`), sub: bn ? `এখন ${num(Math.round(w.pct * 100), lang)}% ঠিক হয়` : `${Math.round(w.pct * 100)}% right so far` });
  if (!cards.length) return selfAnswer("pick_exam", lang, userId);
  const how = cards.length > 1 ? (bn ? "ওপর থেকে এক এক করে করলেই আজকের কাজ শেষ:" : "Work down the list and today is done:") : bn ? "আজ এটা দিয়ে শুরু করুন:" : "Start with this today:";
  return say(how, bn ? ["আমি কোন অধ্যায়ে দুর্বল?", "শেষ পরীক্ষায় কোথায় ভুল করলাম?", "পড়ার রুটিন বানাব কীভাবে?"] : ["Where am I weak?", "Where did I go wrong in my last exam?", "How do I make a study routine?"], cards);
}

/** Open job and admission notices; dates outside bodies set are never guessed. */
export async function circularAnswer(message: string, lang: Lang): Promise<AgentReply> {
  const bn = lang === "bn";
  const kind = /(ভর্তি|admission)/i.test(message) ? "admission" : /(চাকরি|বিসিএস|নিয়োগ|job|bcs)/i.test(message) ? "job" : null;
  const { rows } = await listCirculars({ view: "open", kind, q: null, limit: 5, offset: 0, today: dhakaToday() }).catch(() => ({ rows: [] }));
  const cards = rows.map(({ c }) => ({ title: bn ? c.titleBn : (c.titleEn ?? c.titleBn), href: `/${lang}/circulars/${c.slug}`, sub: c.organization }));
  const text = cards.length
    ? bn ? `এখন যেগুলোর আবেদন চলছে। তারিখ বদলাতে পারে, তাই আবেদনের আগে মূল বিজ্ঞপ্তিটা মিলিয়ে নিন। সব দেখুন: [সার্কুলার](/${lang}/circulars)।` : `Open for application now. Dates can change, so check the original notice before applying. See all: [Circulars](/${lang}/circulars).`
    : bn ? `এই মুহূর্তে আবেদন চলছে এমন বিজ্ঞপ্তি নির্দেশনায় নেই, আর তারিখ আন্দাজে বলতে চাই না। প্রতিষ্ঠানের নিজের ওয়েবসাইটে দেখুন; নতুন কিছু এলে [সার্কুলার](/${lang}/circulars) পাতায় পাবেন।` : `Nirdeshona has no open notice on this right now, and I'd rather not guess a date. Check the institution's own website; new ones appear in [Circulars](/${lang}/circulars).`;
  return { lang, text, cards: cards.length ? cards : undefined, suggestions: bn ? ["আমার জন্য একটা পরীক্ষা বেছে দাও", "সিভি বানাব কীভাবে?"] : ["Which exam should I take?", "How do I make a CV?"], source: "data" };
}

/** What the first suggestions are chosen from (starters.ts). A part that fails is simply left out. */
export async function factsOf(userId: string | null, lang: Lang): Promise<Facts> {
  const live = db
    .select({ title: exams.title, startsAt: exams.startsAt })
    .from(exams)
    .where(and(eq(exams.mode, "live"), inArray(exams.status, ["scheduled", "open"]), eq(exams.custom, false), isNull(exams.joinCode), gt(exams.endsAt, new Date())))
    .orderBy(asc(exams.startsAt))
    .limit(1)
    .then((r) => !!r[0]?.startsAt && r[0].startsAt.getTime() < Date.now() + 7 * 86_400_000)
    .catch(() => false);
  if (!userId) return { signedIn: false, live: await live };
  const [soon, attempts, mine, review, stats, plan, cls, goal, stuck, bank] = await Promise.all([
    live,
    lastResult(userId).catch(() => null),
    myCourses(userId).catch(() => []),
    reviewStats(userId).catch(() => null),
    coachStats(userId, lang).catch(() => null),
    activePlan(userId).catch(() => null),
    myClass(userId).catch(() => null),
    getPlan(userId).catch(() => null),
    learnsFrom(userId).then((on) => (on ? stuckOf(userId) : [])).catch(() => [] as string[]),
    bankTopics().catch(() => []),
  ]);
  const at = attempts ? (attempts.attempt.submittedAt ?? attempts.attempt.startedAt).getTime() : 0;
  const parts = attempts && Date.now() - at < 3 * 86_400_000 ? (await resultParts([attempts.attempt.id]).catch(() => null))?.get(attempts.attempt.id) : null;
  const about = parts?.subjects.length === 1 ? parts.subjects[0]! : null;
  // Where they said they are stuck, when the bank can ask about it; the weakest chapter of their results is offered by itself (disha-start.tsx).
  const ofBank = (b: BankTopic) => b.n >= 5 && b.lang === "bn" && !!b.chapterId && b.chapterId !== stats?.weak[0]?.chapterId;
  const ask = stuck.flatMap((k) => bank.filter((b) => ofBank(b) && b.level === "hsc" && k === `${b.subject}/${chapterNo(b)}`))[0];
  const ends = plan?.sub?.endsAt?.getTime();
  return {
    signedIn: true,
    live: soon,
    result: attempts ? { at, wrong: parts?.counts.wrong, subject: about && (lang === "bn" ? about.bn : (about.en ?? about.bn)) } : null,
    quiz: ask ? askOf(ask, lang) : null,
    examDays: goal?.targetDate && !goal.setup ? daysLeft(goal.targetDate, dhakaToday()) : null,
    course: mine.some((c) => !c.completedAt && c.total > 0),
    due: review?.due ?? 0,
    weak: stats?.weak[0] ? topicName(stats.weak[0]) : null,
    weakest: (stats?.weak ?? []).flatMap((w) => (w.chapter ? [topicName(w)] : [])).slice(0, 3),
    planEnds: ends ? { trial: plan?.sub?.status === "trialing", days: Math.ceil((ends - Date.now()) / 86_400_000) } : null,
    level: cls?.slug ?? null,
    teacher: cls?.type === "teacher",
  };
}
