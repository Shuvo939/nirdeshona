import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { StudioExamForm } from "@/components/studio/exam-editor";
import { StudioExamActions, StudioExamQuestions } from "@/components/studio/exam-questions";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { studioCurriculum, studioExam, studioExamResults } from "@/lib/studio";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const TABS = ["setup", "questions", "results"] as const;

/** Studio → one of my exams: setup, questions, results (tabs), plus open/close, duplicate, delete. */
export default async function StudioExam({ params, searchParams }: PageProps<"/[lang]/dashboard/studio/exams/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const here = `/${lang}/dashboard/studio/exams/${id}`;
  const user = await requireUser(lang, here);
  if (!user.roles.includes("teacher")) redirect(`/${lang}/dashboard/studio`);
  if (user.needsCode) redirect(`/${lang}/verify-login?next=${encodeURIComponent(here)}`);
  const data = await studioExam(user, id);
  if (!data) notFound();
  const sp = await searchParams;
  const tab = TABS.find((x) => x === sp.tab) ?? "setup";
  const t = getDict(lang);
  const E = t.studio.ed;
  const n = (v: number) => formatNumber(v, lang);
  const { exam, items, stats } = data;
  const base = `/${lang}/dashboard/studio/exams`;
  const counts = { setup: null, questions: items.length, results: Number(stats.attempts) };

  return (
    <>
      <PageHero title={exam.title} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: exam.title }]}>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground">{E.statuses[exam.status as keyof typeof E.statuses] ?? exam.status}</span>
          <span className="rounded-full px-3 py-1 ring-1 ring-border">{exam.mode === "live" ? E.live : E.practice}</span>
          {exam.status !== "draft" && (
            <Link href={`/${exam.locale}/exams/${exam.slug}`} className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium ring-1 ring-border hover:bg-muted">
              {E.publicPage} <ArrowUpRight className="size-3.5" />
            </Link>
          )}
        </div>
      </PageHero>

      <div className="flex flex-col gap-4 px-3 sm:px-4 lg:px-0">
        <StudioExamActions L={E} examId={exam.id} status={exam.status} base={`/${lang}/dashboard/studio`} hasQuestions={items.length > 0} />

        <nav className="grid grid-cols-3 gap-1 rounded-full bg-card p-1 shadow-soft">
          {TABS.map((k) => (
            <Link key={k} href={`${here}?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={cn("flex h-10 items-center justify-center gap-1 rounded-full text-sm font-semibold transition", tab === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
              {E.tabs[k]}
              {counts[k] != null && <span className="tabular-nums opacity-70">{n(counts[k]!)}</span>}
            </Link>
          ))}
        </nav>

        {tab === "setup" && (
          <>
            <StudioExamForm key={exam.updatedAt.getTime()} L={E} levels={await studioCurriculum(lang)} exam={{ ...exam, guestAccess: !!exam.guestAccess, preset: exam.preset ?? "normal" }} base={base} locale={lang} />
            {exam.mode === "live" && <p className="rounded-2xl bg-card px-4 py-3 text-sm text-muted-foreground shadow-soft">{E.liveExtras}</p>}
          </>
        )}

        {tab === "questions" && (
          <StudioExamQuestions
            L={E}
            locale={lang}
            examId={exam.id}
            locked={Number(stats.attempts) > 0}
            subjectId={exam.subjectId}
            types={t.exams.types}
            initial={items.map((i) => ({ questionId: i.questionId, type: i.type, stem: i.stem.replace(/[#*_>`]/g, "").slice(0, 200), marks: Number(i.marks), marksOverride: i.marksOverride }))}
          />
        )}

        {tab === "results" && <Results lang={lang} examId={exam.id} E={E} />}
      </div>
    </>
  );
}

async function Results({ lang, examId, E }: { lang: "bn" | "en"; examId: string; E: ReturnType<typeof getDict>["studio"]["ed"] }) {
  const rows = await studioExamResults(examId);
  const n = (v: number) => formatNumber(v, lang);
  if (!rows.length) return <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">{E.noAttempts}</p>;
  return (
    <ol className="divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
      {rows.map((r, i) => {
        const tabs = r.events.filter((e) => e.type === "tab_hidden").length;
        return (
          <li key={r.id} className="flex items-center gap-3 px-4 py-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold tabular-nums">{n(i + 1)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.name}</span>
              <span className="block text-xs text-muted-foreground">
                {r.submittedAt ? formatDate(r.submittedAt, lang, true) : E.statuses.open}
                {tabs ? ` · ${n(tabs)} ${E.tabSwitch}` : ""}
              </span>
            </span>
            <span className="shrink-0 text-right font-display text-lg tabular-nums">
              {n(Number(r.score))}
              <span className="text-sm text-muted-foreground">/{n(Number(r.max))}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
