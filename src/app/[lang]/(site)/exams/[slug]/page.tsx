import type { Metadata } from "next";
import { AlertTriangle, Award, CalendarClock, Lock, CheckCircle2, ChevronDown, ChevronRight, ClipboardCheck, Clock, Crown, Gauge, ListChecks, Medal, Radio, ShieldCheck, Shuffle, Trophy, Users } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { CompetitionEntry } from "@/components/exam/competition-entry";
import { EmbedCode } from "@/components/exam/embed-code";
import { LivePulse } from "@/components/exam/live-pulse";
import { SlotPicker } from "@/components/exam/slot-picker";
import { MarkCostNote } from "@/components/exam/mark-cost";
import { StartExamButton } from "@/components/exam/start-button";
import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { UserAvatar } from "@/components/ui/user-avatar";
import { VisitMark } from "@/components/feed/visit-mark";
import { studyTopicsOf } from "@/lib/feed/topics";
import { getSessionUser } from "@/lib/auth/session";
import { getExamBySlug } from "@/lib/content/queries";
import { humanDuration } from "@/lib/exam/format";
import { isExamOpen, guestAllowed } from "@/lib/exam/service";
import { meritList, myCompetitionCertificate, myEntry } from "@/lib/exam/competition";
import { isExamInstitutionMember } from "@/lib/institutions";
import { registrationOpen } from "@/lib/exam/competition-rules";
import { examOverview, examStats, leaderboard, myAttemptsAt } from "@/lib/exam/stats";
import { dailyAllowance, drawnMarks } from "@/lib/exam/draw";
import { inSlot } from "@/lib/exam/slot-rules";
import { listSlots, myBooking } from "@/lib/exam/slots";
import { findOpenAttempt } from "@/lib/exam/view";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { canEmbed } from "@/lib/quiz";
import { QUIZ_TYPES, quizEmbedLine, quizIframe } from "@/lib/quiz/syntax";
import { site } from "@/config/site";
import { cn, href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/exams/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  const exam = await getExamBySlug(decodeURIComponent(slug));
  // Students' own quizzes and institution quizzes stay out of search engines.
  if (!exam || exam.custom || exam.joinCode) return { robots: { index: false } };
  return { title: exam.title, description: exam.description ?? undefined, alternates: { canonical: `/${lang}/exams/${exam.slug}` } };
}

export default async function ExamPage({ params, searchParams }: PageProps<"/[lang]/exams/[slug]">) {
  const { lang, slug } = await params;
  const codeParam = (await searchParams).code;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const exam = await getExamBySlug(decodeURIComponent(slug));
  if (!exam || exam.status === "draft" || exam.status === "archived") notFound();
  const user = await getSessionUser();
  // A student's own quiz is visible only to them.
  if (exam.custom && exam.createdBy !== user?.id) notFound();

  const t = getDict(locale);
  const open = isExamOpen(exam);
  const resultsLater = isFuture(exam.resultPublishAt);
  const slotted = exam.mode === "live" && exam.slotted;
  const competition = exam.mode === "live" && exam.competition;
  const [resume, overview, stats, leaders, mine, slots, booking, entry, merit, myCert, member] = await Promise.all([
    user ? findOpenAttempt(exam.id, user.id) : null,
    examOverview(exam.id),
    examStats(exam.id),
    resultsLater ? Promise.resolve([]) : leaderboard(exam.id, 10),
    user ? myAttemptsAt(exam.id, user.id) : Promise.resolve([]),
    slotted ? listSlots(exam.id) : Promise.resolve([]),
    slotted && user ? myBooking(exam.id, user.id) : Promise.resolve(null),
    competition && user ? myEntry(exam.id, user.id) : Promise.resolve(null),
    competition ? meritList(exam.id) : Promise.resolve([]),
    competition && user ? myCompetitionCertificate(exam.id, user.id) : Promise.resolve(null),
    competition && user && exam.joinCode ? isExamInstitutionMember(exam.institutionId, user.id) : Promise.resolve(false),
  ]);
  const C = t.exams.comp;
  // Slotted live exams: starting is allowed only inside the booked slot.
  const slotNow = !slotted || (booking !== null && inSlot(booking) === "now");
  const startMessages = { daily_limit: t.exams.dailyLimit, no_slot: t.exams.slots.no_slot, slot_wait: t.exams.slots.slot_wait, slot_missed: t.exams.slots.slot_missed, not_registered: C.not_registered };
  const self = href(locale, `/exams/${exam.slug}`);
  const penalty = exam.negativePerWrong != null ? Number(exam.negativePerWrong) : overview.negative;
  const attemptsLeft = exam.maxAttempts ? exam.maxAttempts - mine.length : null;
  // Random mode: a fresh draw from the pool each time, and a daily allowance.
  const drawn = exam.drawCount && exam.drawCount < overview.questions ? exam.drawCount : null;
  const daily = dailyAllowance(mine.map((a) => a.startedAt), exam.attemptsPerDay);
  const graded = resultsLater ? [] : mine.filter((a) => a.status === "graded" && a.max > 0);
  const best = graded.length ? { pct: Math.max(...graded.map((a) => Math.round((a.total / a.max) * 100))) } : null;

  const topics = exam.custom ? [] : await studyTopicsOf(exam.subjectId, exam.levelId);
  return (
    <>
      <VisitMark topics={topics} />
      <PageHero
        title={exam.title}
        text={exam.description}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.exams.title, href: href(locale, "/exams") }, { label: exam.title }]}
        eyebrow={
          <Eyebrow fact>
            {exam.mode === "live" ? <Radio className="size-3.5 text-danger" /> : <ClipboardCheck className="size-3.5" />} {exam.mode === "live" ? t.exams.live : t.exams.practice}{competition ? ` · ${exam.joinCode ? C.institutionBadge : C.badge}` : ""}
          </Eyebrow>
        }
        compact
      />

      <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {liveRunning(exam) && (
            <LivePulse
              examId={exam.id}
              locale={locale}
              labels={{ liveNow: t.exams.liveNow, liveActive: t.exams.liveActive, liveSubmitted: t.exams.liveSubmitted, liveTop: t.exams.liveTop, liveUpdated: t.exams.liveUpdated }}
            />
          )}
          {/* Start / continue: the facts, the rules that matter, one big button, and what's left. */}
          <section className="sheet overflow-hidden rounded-3xl bg-card shadow-soft">
            <dl className="grid grid-cols-4 divide-x divide-border border-b border-border">
              {(
                [
                  [<ListChecks key="q" className="size-4" />, formatNumber(drawn ?? overview.questions, locale), t.exams.questions],
                  [<Clock key="c" className="size-4" />, formatNumber(exam.durationMinutes, locale), t.exams.minutes],
                  [<Trophy key="m" className="size-4" />, `${drawn ? "~" : ""}${formatNumber(drawnMarks(overview.totalMarks, overview.questions, drawn), locale)}`, t.exams.marks],
                  [<Users key="s" className="size-4" />, formatNumber(stats.students, locale), t.exams.students],
                ] as const
              ).map(([icon, v, label]) => (
                <div key={label} className="flex flex-col items-center gap-0.5 px-1 py-3 text-center">
                  <span className="text-muted-foreground">{icon}</span>
                  <dd className="text-lg font-bold leading-tight tabular-nums">{v}</dd>
                  <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-4 p-4 sm:p-6">
            {exam.mode === "live" && exam.startsAt && exam.endsAt && (
              <p className="flex items-start gap-2 rounded-2xl bg-danger-soft p-3 text-sm">
                <CalendarClock className="mt-0.5 size-4 shrink-0 text-danger" />
                <span>
                  {t.exams.startsAt}: <b>{formatDate(exam.startsAt, locale, true)}</b> · {t.exams.endsAt}: <b>{formatDate(exam.endsAt, locale, true)}</b>
                </span>
              </p>
            )}
              {/* The exam's own wrong-answer penalty (BCS) wins over the questions' own. */}
              <ul className="flex flex-wrap gap-1.5 text-xs font-medium">
                <li className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1", penalty > 0 ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}>
                  {penalty > 0 ? <AlertTriangle className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
                  {penalty > 0 ? `${t.exams.negativeNote} (−${formatNumber(penalty, locale)})` : t.exams.noNegative}
                </li>
                {drawn && (
                  <li className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1">
                    <Shuffle className="size-3.5" /> {t.exams.randomNote.replace("{n}", formatNumber(drawn, locale)).replace("{pool}", formatNumber(overview.questions, locale))}
                  </li>
                )}
                {exam.lockAnswers && (
                  <li className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1">
                    <Lock className="size-3.5" /> {t.exams.lockNote}
                  </li>
                )}
              </ul>
            {competition && (
              <div className="border-b border-border pb-4">
                <CompetitionEntry
                  examId={exam.id}
                  entry={entry ? { fullName: entry.fullName, phone: entry.phone, institution: entry.institution, grade: entry.grade } : null}
                  open={registrationOpen(exam)}
                  canEdit={mine.length === 0}
                  loginHref={user ? null : href(locale, `/login?next=${encodeURIComponent(self)}`)}
                  labels={exam.joinCode ? { ...C, text: C.institutionText } : C}
                  needsCode={!!exam.joinCode && !member}
                  initialCode={typeof codeParam === "string" ? codeParam.slice(0, 20) : ""}
                />
              </div>
            )}
            {slotted && slots.length > 0 && (
              <div className="border-b border-border pb-4">
                <SlotPicker
                  examId={exam.id}
                  bn={locale === "bn"}
                  mine={booking?.id ?? null}
                  loginHref={user ? null : href(locale, `/login?next=${encodeURIComponent(self)}`)}
                  labels={t.exams.slots}
                  slots={slots.map((x) => ({
                    id: x.id,
                    when: `${formatDate(x.startsAt, locale, true)} – ${formatDate(x.endsAt, locale, true)}`,
                    startsAt: x.startsAt.toISOString(),
                    endsAt: x.endsAt.toISOString(),
                    capacity: x.capacity,
                    booked: x.booked,
                  }))}
                />
              </div>
            )}
            {open && !resume && <MarkCostNote examId={exam.id} userId={user?.id ?? null} locale={locale} className="text-muted-foreground" />}
            <div className="flex flex-wrap items-center gap-3">
              {!user && open && guestAllowed(exam) ? (
                // Open to guests: start right away, or log in first so the result is kept.
                <div className="flex w-full flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <StartExamButton className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-soft transition hover:opacity-90 disabled:opacity-60 sm:w-auto sm:min-w-56" examId={exam.id} locale={locale} label={t.exams.startAsGuest} errorLabel={t.auth.error} messages={{ daily_limit: t.exams.dailyLimit }} />
                    <Link href={href(locale, `/login?next=${encodeURIComponent(self)}`)} className="inline-flex h-12 items-center justify-center rounded-full bg-muted px-5 font-semibold">
                      {t.exams.loginToSave}
                    </Link>
                  </div>
                  <p className="text-sm text-muted-foreground">{t.exams.guestNote}</p>
                </div>
              ) : !user ? (
                <Link href={href(locale, `/login?next=${encodeURIComponent(self)}`)} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground sm:w-auto sm:min-w-56">
                  {t.exams.loginToStart}
                </Link>
              ) : resume ? (
                <Link href={href(locale, `/exams/attempt/${resume.id}`)} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground sm:w-auto sm:min-w-56">
                  {t.exams.continue}
                </Link>
              ) : open && (attemptsLeft === null || attemptsLeft > 0) && !daily.allowed ? (
                <p className="rounded-2xl bg-muted p-4 text-muted-foreground">{t.exams.dailyLimit}</p>
              ) : open && competition && !entry ? (
                <p className="rounded-2xl bg-muted p-4 text-muted-foreground">{C.needEntry}</p>
              ) : open && slotted && !slotNow ? (
                <p className="rounded-2xl bg-muted p-4 text-muted-foreground">{!booking ? t.exams.slots.no_slot : inSlot(booking) === "wait" ? t.exams.slots.wait : t.exams.slots.missed}</p>
              ) : open && (attemptsLeft === null || attemptsLeft > 0) ? (
                <StartExamButton className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-soft transition hover:opacity-90 disabled:opacity-60 sm:w-auto sm:min-w-56" examId={exam.id} locale={locale} label={mine.length > 0 ? t.exams.retake : t.exams.start} errorLabel={t.auth.error} messages={startMessages} />
              ) : (
                <p className="rounded-2xl bg-muted p-4 text-muted-foreground">{t.exams.notOpen}</p>
              )}
            </div>
              {/* What's left, in words (it used to be a bare "2 ×"). */}
              {user && !resume && (attemptsLeft !== null || (daily.left !== null && daily.left > 0) || best) && (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {attemptsLeft !== null && <span>{attemptsLeft > 0 ? t.exams.attemptsLeft.replace("{n}", formatNumber(attemptsLeft, locale)) : t.exams.noAttemptsLeft}</span>}
                  {daily.left !== null && daily.left > 0 && <span>{t.exams.perDayLeft.replace("{n}", formatNumber(daily.left, locale))}</span>}
                  {best && <span>{t.exams.bestSoFar.replace("{n}", formatNumber(best.pct, locale))}</span>}
                </p>
              )}
            </div>
          </section>

          {myCert && (
            <Link href={href(locale, `/certificates/${myCert.serial}`)} className="flex items-center gap-4 rounded-3xl bg-foreground p-5 text-background shadow-soft sm:p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-background/15">
                <Award className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold opacity-70">{C.yourCert}</span>
                <span className="block font-semibold">{(myCert.kind === "merit" ? C.meritCert : C.partCert).replace("{r}", formatNumber(myCert.rank, locale))}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold underline-offset-4 hover:underline">{C.viewCert}</span>
            </Link>
          )}

          {/* Instructions: folded; most people have read them before. */}
          <details className="sheet group rounded-3xl bg-card shadow-soft [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 sm:p-6">
              <h2 className="text-lg font-bold text-brand-deep">{t.exams.instructions}</h2>
              <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-5 sm:px-6">
            <ul className="flex flex-col gap-2.5">
              {t.exams.rules.map((r) => (
                <li key={r} className="flex gap-2.5 text-[0.95rem]">
                  <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" /> {r}
                </li>
              ))}
            </ul>
            {overview.types.length > 0 && (
              <>
                <h3 className="mt-6 text-lg text-brand-deep">{t.exams.typesTitle}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {overview.types.map((ty) => (
                    <span key={ty.type} className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm">
                      {t.exams.types[ty.type as keyof typeof t.exams.types] ?? ty.type} · {formatNumber(ty.n, locale)}
                    </span>
                  ))}
                </div>
              </>
            )}
            </div>
          </details>

          {/* Embed: practice exams open to guests, with MCQ / true-false questions */}
          {canEmbed(exam) && overview.types.some((x) => (QUIZ_TYPES as readonly string[]).includes(x.type)) && (
            <EmbedCode iframe={quizIframe(site.url, locale, exam.slug, exam.title)} line={quizEmbedLine(exam.slug)} labels={t.exams.quiz} />
          )}

          {/* My attempts */}
          {mine.length > 0 && (
            <section className="sheet rounded-3xl bg-card p-4 shadow-soft sm:p-6">
              <h2 className="text-lg font-bold text-brand-deep">{t.exams.yourAttempts}</h2>
              <ul className="mt-3 flex flex-col divide-y divide-border">
                {mine.map((a) => {
                  const pct = a.max > 0 ? Math.round((a.total / a.max) * 100) : 0;
                  const done = a.status === "graded" && !resultsLater;
                  return (
                    <li key={a.id}>
                      <Link href={href(locale, `/exams/attempt/${a.id}`)} className="flex items-center gap-3 py-3 hover:text-primary">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-sm font-semibold">#{formatNumber(a.no, locale)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm">{formatDate(a.startedAt, locale, true)}</span>
                          {a.submittedAt && <span className="text-xs text-muted-foreground">{humanDuration(a.submittedAt.getTime() - a.startedAt.getTime(), locale)}</span>}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {a.status === "in_progress" ? t.exams.continue : done ? `${formatNumber(a.total, locale)}/${formatNumber(a.max, locale)} · ${formatNumber(pct, locale)}%` : a.incomplete && !resultsLater ? t.exams.incomplete : t.dashboard.grading}
                        </span>
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {competition && (
            <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
              <p className="mb-1 flex items-center gap-2 font-semibold">
                <Award className="size-4 text-accent" /> {C.merit}
              </p>
              {merit.length === 0 ? (
                <p className="text-sm text-muted-foreground">{C.meritSoon}</p>
              ) : (
                <>
                  <ol className="mt-2 flex flex-col gap-1.5">
                    {merit.slice(0, 5).map((m) => (
                      <li key={m.serial} className={cn("flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm", m.userId === user?.id && "bg-secondary")}>
                        <span className="w-6 text-center font-semibold">{formatNumber(m.rank, locale)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{m.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{m.institution}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{formatNumber(m.score, locale)}</span>
                      </li>
                    ))}
                  </ol>
                  <Link href={href(locale, `/exams/${exam.slug}/merit`)} className="mt-3 inline-flex text-sm font-semibold hover:underline">
                    {C.viewMerit} →
                  </Link>
                </>
              )}
            </div>
          )}
          {stats.attempts > 0 && !resultsLater && (
            <div className="grid grid-cols-2 gap-2 rounded-3xl border border-border bg-card p-4 shadow-soft">
              {[
                { icon: <Gauge className="size-4" />, v: stats.avgPct !== null ? `${formatNumber(stats.avgPct, locale)}%` : "—", l: t.exams.avgScore },
                { icon: <Trophy className="size-4" />, v: stats.bestPct !== null ? `${formatNumber(stats.bestPct, locale)}%` : "—", l: t.exams.bestScore },
                { icon: <Users className="size-4" />, v: formatNumber(stats.students, locale), l: t.exams.students },
                { icon: <Clock className="size-4" />, v: stats.avgTimeMs ? humanDuration(stats.avgTimeMs, locale) : "—", l: t.exams.avgTime },
              ].map((x) => (
                <div key={x.l} className="rounded-2xl bg-surface p-3">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="text-primary">{x.icon}</span> {x.l}
                  </p>
                  <p className="mt-1 font-display text-lg">{x.v}</p>
                </div>
              ))}
            </div>
          )}
          {!resultsLater && (
            <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
              <p className="mb-3 flex items-center gap-2 font-semibold">
                <Crown className="size-4 text-accent" /> {t.exams.leaderboard}
              </p>
              {leaders.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t.exams.leaderEmpty}</p>
              ) : (
                <ol className="flex flex-col gap-1.5">
                  {leaders.map((l) => (
                    <li key={l.userId} className={cn("flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm", l.userId === user?.id && "bg-secondary")}>
                      <span className="w-6 text-center font-semibold">
                        {l.rank <= 3 ? <Medal className={cn("mx-auto size-4", l.rank === 1 ? "text-accent" : l.rank === 2 ? "text-muted-foreground" : "text-warning")} /> : formatNumber(l.rank, locale)}
                      </span>
                      <UserAvatar name={l.name} image={l.image} className="size-7 text-xs" />
                      <span className="min-w-0 flex-1 truncate">{l.userId === user?.id ? t.exams.you : l.name}</span>
                      <span className="text-xs text-muted-foreground">{humanDuration(l.timeMs, locale)}</span>
                      <span className="font-semibold tabular-nums">{formatNumber(l.score, locale)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

/** A live exam from its start until the last attempt can end (+15 min for late submissions). */
function liveRunning(e: { mode: string; startsAt: Date | null; endsAt: Date | null; durationMinutes: number }) {
  if (e.mode !== "live" || !e.startsAt) return false;
  const now = Date.now();
  const end = (e.endsAt ?? e.startsAt).getTime() + (e.durationMinutes + 15) * 60_000;
  return now >= e.startsAt.getTime() && now <= end;
}

function isFuture(d: Date | null) {
  return !!d && d.getTime() > Date.now();
}
