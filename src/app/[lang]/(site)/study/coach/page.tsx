import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CoachView, type CoachReport } from "@/components/study/coach/view";
import { GuestNote } from "@/components/study/kit/guest-note";
import { ToolShell } from "@/components/study/kit/shell";
import { getSessionUser } from "@/lib/auth/session";
import { coachExtras, coachReady, coachStats, savedAdvice } from "@/lib/coach";
import { MIN_ANSWERS } from "@/lib/coach/rules";
import { coachSample } from "@/lib/coach/sample";
import { creditsFor } from "@/lib/credits";
import { coachText } from "@/lib/i18n/coach";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { itemsOn } from "@/lib/study/plan-items";
import { getBoard, getPlan } from "@/lib/study/planner";
import { addDays, daysLeft, dhakaNow } from "@/lib/study/planner-rules";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/coach">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.coach;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/coach`, languages: { bn: "/bn/study/coach", en: "/en/study/coach" } } };
}

export default async function CoachPage({ params }: PageProps<"/[lang]/study/coach">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.coach;
  const user = await getSessionUser();

  if (!user) {
    const G = coachText(lang).guest;
    const s = coachSample(lang);
    return (
      <ToolShell lang={lang} tool="coach" title={L.title} text={L.text}>
        <GuestNote lang={lang} title={G.title} text={G.text} login={G.login} next="/study/coach" />
        <CoachView lang={lang} stats={s.stats} extras={s.extras} ready={s.ready} report={s.report} goal={{ left: 74 }} advice={{ ...s.advice, createdAt: new Date().toISOString() }} credits={null} enough details={s.details} />
      </ToolShell>
    );
  }

  const today = dhakaNow().day;
  const [stats, extras, ready, credits, plan, board] = await Promise.all([
    coachStats(user.id, lang),
    coachExtras(user.id),
    coachReady(user.id, lang),
    creditsFor(user.id),
    getPlan(user.id),
    getBoard(user.id, addDays(today, -13), today),
  ]);
  const advice = await savedAdvice(user.id, stats, lang);
  // Seven days up to today, and the seven before.
  const span = (back: number) => {
    const days = Array.from({ length: 7 }, (_, k) => addDays(today, -back - k));
    const items = days.flatMap((d) => itemsOn(board, d));
    return { tasks: [items.filter((i) => i.done).length, items.length] as [number, number], focus: Math.round(board.focus.filter((f) => days.includes(f.day)).reduce((n, f) => n + f.seconds, 0) / 60) };
  };
  const [now, before] = [span(0), span(7)];
  const report: CoachReport = { tasks: { now: now.tasks, before: before.tasks }, focus: { now: now.focus, before: before.focus } };
  return (
    <ToolShell lang={lang} tool="coach" title={L.title} text={L.text}>
      <CoachView lang={lang} stats={stats} extras={extras} ready={ready} report={report} goal={{ left: plan.targetDate ? daysLeft(plan.targetDate, today) : null }} advice={advice} credits={{ left: credits.left, renewsAt: credits.renewsAt, cost: credits.prices.coach }} enough={stats.answered >= MIN_ANSWERS * 3} />
    </ToolShell>
  );
}
