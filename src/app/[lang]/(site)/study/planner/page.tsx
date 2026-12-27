import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GuestNote } from "@/components/study/kit/guest-note";
import { ToolShell } from "@/components/study/kit/shell";
import { Planner } from "@/components/study/planner/planner";
import { getSessionUser } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { plannerText } from "@/lib/i18n/planner";
import { examRoutine, getBoard, getPlan, oldRoutines, plannerStreak, tickDone } from "@/lib/study/planner";
import { addDays, daysLeft, dhakaNow } from "@/lib/study/planner-rules";
import { sampleBoard } from "@/lib/study/planner-sample";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/planner">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.planner;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/planner`, languages: { bn: "/bn/study/planner", en: "/en/study/planner" } } };
}

export default async function StudyPlannerPage({ params, searchParams }: PageProps<"/[lang]/study/planner">) {
  const [{ lang }, sp] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.planner;
  const T = plannerText(lang);
  const user = await getSessionUser();
  const now = new Date();
  const today = dhakaNow(now);
  const asked = typeof sp.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) && !Number.isNaN(Date.parse(sp.d)) ? sp.d : today.day;
  const start = asked < addDays(today.day, -370) || asked > addDays(today.day, 370) ? today.day : asked;
  // The month that is asked for with its neighbours' days, and always the last and the coming week.
  const least = (a: string, b: string) => (a < b ? a : b);
  const most = (a: string, b: string) => (a > b ? a : b);
  const range = { from: least(addDays(`${start.slice(0, 7)}-01`, -7), addDays(today.day, -8)), to: most(addDays(`${start.slice(0, 7)}-28`, 12), addDays(today.day, 14)) };

  if (!user) {
    return (
      <ToolShell lang={lang} tool="planner" title={L.title} text={L.text}>
        <GuestNote lang={lang} title={T.guest.title} text={T.guest.text} login={T.guest.login} next="/study/planner" />
        <Planner
          lang={lang}
          today={today}
          start={today.day}
          range={{ from: addDays(today.day, -400), to: addDays(today.day, 400) }}
          board={sampleBoard(lang, today.day)}
          plan={{ title: T.goal.namePh.replace(/^[^:]*: |^e\.g\. /, ""), targetDate: addDays(today.day, 74), remindMin: null, setup: null, missedUntil: null }}
          daysLeft={74}
          streak={9}
          exams={[]}
          old={[]}
          sample
        />
      </ToolShell>
    );
  }

  const [plan, board, streak, exams, old] = await Promise.all([getPlan(user.id), getBoard(user.id, range.from, range.to), plannerStreak(user.id, now), examRoutine(user.id, now), oldRoutines(user.id)]);
  return (
    <ToolShell lang={lang} tool="planner" title={L.title} text={L.text}>
      <Planner
        lang={lang}
        today={today}
        start={start}
        range={range}
        board={{ ...(await tickDone(user.id, board, today.day)), focus: board.focus }}
        plan={plan}
        daysLeft={plan.targetDate ? daysLeft(plan.targetDate, today.day) : null}
        streak={streak}
        exams={exams.map((e) => ({ id: e.id, href: href(lang, `/exams/${e.slug}`), title: e.title, when: formatDate(e.startsAt, lang, true), kind: e.kind }))}
        old={old}
      />
    </ToolShell>
  );
}
