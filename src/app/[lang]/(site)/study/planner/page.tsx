import type { Metadata } from "next";
import { CalendarCheck, LogIn } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { Planner } from "@/components/study/planner";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { examRoutine, getPlan, getSessions, plannerStreak, weekChecks } from "@/lib/study/planner";
import { daysLeft, dhakaNow, weekOf } from "@/lib/study/planner-rules";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/planner">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.planner;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/planner`, languages: { bn: "/bn/study/planner", en: "/en/study/planner" } } };
}

export default async function StudyPlannerPage({ params }: PageProps<"/[lang]/study/planner">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.study.planner;
  const user = await getSessionUser();

  const hero = (
    <PageHero
      title={L.title}
      text={L.text}
      crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.study.title, href: href(lang, "/study") }, { label: L.title }]}
      aside={
        <IconArt>
          <CalendarCheck className="size-[38%]" />
        </IconArt>
      }
    />
  );

  if (!user) {
    return (
      <>
        {hero}
        <div className="mx-auto max-w-6xl px-4 pb-10">
          <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-lg font-semibold">{L.login}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{L.loginText}</p>
            </div>
            <Link
              href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/study/planner`)}`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
            >
              <LogIn className="size-4" /> {t.nav.login}
            </Link>
          </section>
        </div>
      </>
    );
  }

  const now = new Date();
  const today = dhakaNow(now);
  const [plan, sessions, checks, streak, exams] = await Promise.all([
    getPlan(user.id),
    getSessions(user.id),
    weekChecks(user.id, now),
    plannerStreak(user.id, now),
    examRoutine(user.id, now),
  ]);
  const todayLabel = new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", weekday: "long", day: "numeric", month: "long" }).format(now);

  return (
    <>
      {hero}
      <Planner
        L={L}
        lang={lang}
        today={{ day: today.day, weekday: today.weekday }}
        todayLabel={todayLabel}
        week={weekOf(today.day)}
        plan={plan}
        daysLeft={plan.targetDate ? daysLeft(plan.targetDate, today.day) : null}
        sessions={sessions}
        checks={checks}
        streak={streak}
        exams={exams.map((e) => ({ id: e.id, href: href(lang, `/exams/${e.slug}`), title: e.title, when: formatDate(e.startsAt, lang, true), kind: e.kind }))}
      />
    </>
  );
}
