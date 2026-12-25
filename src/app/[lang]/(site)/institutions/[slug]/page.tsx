import type { Metadata } from "next";
import { CalendarClock, ChevronRight, FileBarChart, KeyRound, Trophy } from "@/components/icons";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";

import { NewCodeButton, RemoveMemberButton } from "@/components/institutions/inst-actions";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { institutionForMember, institutionQuizzes, members, openInstitutionQuizzes, studentResults } from "@/lib/institutions";
import { isInstStaff } from "@/lib/institutions/rules";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const card = "min-w-0 rounded-3xl bg-card p-5 shadow-soft sm:p-6";
const th = "px-3 py-2 text-left text-xs font-semibold text-muted-foreground";
const td = "px-3 py-2.5 align-top";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={card}>
      <h2 id={id} className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** One institution: staff see codes, quizzes, every student's results and members; students see their quizzes. */
export default async function InstitutionPage({ params }: PageProps<"/[lang]/institutions/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const t = getDict(locale);
  const I = t.institutions;
  const user = await getSessionUser();
  const self = href(locale, `/institutions/${slug}`);
  if (!user) redirect(href(locale, `/login?next=${encodeURIComponent(self)}`));
  const found = await institutionForMember(decodeURIComponent(slug), user.id);
  if (!found) notFound();
  const { inst, role } = found;
  const staff = isInstStaff(role);
  const n = (v: number) => formatNumber(v, locale);
  const pct = (v: number | null) => (v == null ? "—" : `${n(v)}%`);
  const confirmLabels = { cancel: I.cancel, failed: I.failed, lastAdmin: I.lastAdmin };

  const [quizzes, open, results, people] = await Promise.all([
    staff ? institutionQuizzes(inst.id) : Promise.resolve([]),
    staff ? Promise.resolve([]) : openInstitutionQuizzes(inst.id),
    staff ? studentResults(inst.id) : Promise.resolve([]),
    staff ? members(inst.id) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHero
        title={inst.name}
        text={I.you.replace("{role}", I.roles[role])}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: I.title, href: href(locale, "/institutions") }, { label: inst.name }]}
      />
      <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-5 px-4 pb-12">
        {staff && (
          <Section id="codes" title={I.codes}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-muted p-4">
                <p className="text-sm font-semibold">{I.studentCode}</p>
                <p data-testid="student-code" className="my-2 font-mono text-3xl font-bold tracking-[0.25em]">{inst.studentCode}</p>
                <p className="mb-3 text-xs break-all text-muted-foreground">{I.codeShare.replace("{url}", `nirdeshona.com${href(locale, `/institutions?code=${inst.studentCode}`)}`)}</p>
                <NewCodeButton institutionId={inst.id} kind="student" labels={{ newCode: I.newCode, confirm: I.newCodeConfirm, cancel: I.cancel, failed: I.failed }} />
              </div>
              {role === "admin" && (
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-sm font-semibold">{I.teacherCode}</p>
                  <p data-testid="teacher-code" className="my-2 font-mono text-3xl font-bold tracking-[0.25em]">{inst.teacherCode}</p>
                  <p className="mb-3 text-xs text-muted-foreground">{I.teacherShare}</p>
                  <NewCodeButton institutionId={inst.id} kind="teacher" labels={{ newCode: I.newCode, confirm: I.newCodeConfirm, cancel: I.cancel, failed: I.failed }} />
                </div>
              )}
            </div>
          </Section>
        )}

        {staff ? (
          <Section id="quizzes" title={I.quizzes}>
            {quizzes.length === 0 ? (
              <p className="text-sm text-muted-foreground">{I.noQuizzes}</p>
            ) : (
              <div className="relative -mx-3 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className={th}>{t.exams.title}</th>
                      <th className={th}>{I.entrants}</th>
                      <th className={th}>{I.graded}</th>
                      <th className={th}>{I.average}</th>
                      <th className={th}><span className="sr-only">{I.merit}</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {quizzes.map((q) => (
                      <tr key={q.id}>
                        <td className={td}>
                          <Link href={href(locale, `/exams/${q.slug}`)} className="font-semibold hover:underline">{q.title}</Link>
                          <span className="block text-xs text-muted-foreground">
                            {I.status[q.status]}
                            {q.startsAt ? ` · ${formatDate(q.startsAt, locale, true)}` : ""}
                            {q.joinCode ? ` · ${q.joinCode}` : ""}
                          </span>
                        </td>
                        <td className={td}>{n(q.entrants)}</td>
                        <td className={td}>{n(q.graded)}</td>
                        <td className={td}>{pct(q.avgPct)}</td>
                        <td className={`${td} text-right`}>
                          <span className="inline-flex flex-wrap justify-end gap-x-3 gap-y-1">
                            <Link href={href(locale, `/institutions/${slug}/reports/${q.id}`)} className="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap hover:underline">
                              <FileBarChart className="size-3.5" /> {I.report.open}
                            </Link>
                            <Link href={href(locale, `/exams/${q.slug}/merit`)} className="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap hover:underline">
                              <Trophy className="size-3.5" /> {I.merit}
                            </Link>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        ) : (
          <Section id="quizzes" title={I.quizzes}>
            {open.length === 0 ? (
              <p className="text-sm text-muted-foreground">{I.noOpen}</p>
            ) : (
              <ul className="divide-y divide-border">
                {open.map((q) => (
                  <li key={q.id}>
                    <Link href={href(locale, `/exams/${q.slug}`)} className="flex items-center gap-3 py-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted"><CalendarClock className="size-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{q.title}</span>
                        {q.startsAt && <span className="text-xs text-muted-foreground">{formatDate(q.startsAt, locale, true)}</span>}
                      </span>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        {staff && (
          <Section id="students" title={I.students}>
            {results.length === 0 ? (
              <p className="text-sm text-muted-foreground">{I.noStudents}</p>
            ) : (
              <div className="relative -mx-3 overflow-x-auto">
                <table className="w-full min-w-[28rem] text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className={th}>{I.student}</th>
                      <th className={th}>{I.taken}</th>
                      <th className={th}>{I.average}</th>
                      <th className={th}>{I.last}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {results.map((s) => (
                      <tr key={s.userId}>
                        <td className={`${td} font-semibold`}>{s.name}</td>
                        <td className={td}>{n(s.quizzes)}</td>
                        <td className={td}>{pct(s.avgPct)}</td>
                        <td className={`${td} text-muted-foreground`}>{s.lastAt ? formatDate(s.lastAt, locale) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        )}

        {staff && (
          <Section id="people" title={I.people}>
            <ul className="divide-y divide-border">
              {people.map((p) => (
                <li key={p.userId} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {I.roles[p.role]} · {I.joined} {formatDate(p.joinedAt, locale)}
                    </span>
                  </span>
                  {role === "admin" && p.userId !== user.id && (
                    <RemoveMemberButton institutionId={inst.id} userId={p.userId} label={I.remove} labels={{ ...confirmLabels, confirm: I.removeConfirm }} />
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={href(locale, "/exams/join")} className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline">
            <KeyRound className="size-4" /> {t.exams.comp.join.link}
          </Link>
          <RemoveMemberButton institutionId={inst.id} userId={user.id} label={I.leave} labels={{ ...confirmLabels, confirm: I.leaveConfirm }} after={href(locale, "/institutions")} />
        </div>
      </div>
    </>
  );
}
