import type { Metadata } from "next";
import { ArrowLeft, Download, Trophy } from "@/components/icons";
import { notFound, redirect } from "next/navigation";

import { ResultPdfButton } from "@/components/exam/result-pdf";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { sheetFileName } from "@/lib/exam/result-sheet";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { institutionForMember, quizReport } from "@/lib/institutions";
import { isInstStaff } from "@/lib/institutions/rules";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const th = "px-3 py-2 text-left text-xs font-semibold text-muted-foreground";
const td = "px-3 py-2.5 align-top";

/** One institution quiz for its teachers and admins: every student's result, a summary, CSV and PDF. */
export default async function QuizReportPage({ params }: PageProps<"/[lang]/institutions/[slug]/reports/[examId]">) {
  const { lang, slug, examId } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const t = getDict(locale);
  const I = t.institutions;
  const R = I.report;
  const user = await getSessionUser();
  const self = href(locale, `/institutions/${slug}/reports/${examId}`);
  if (!user) redirect(href(locale, `/login?next=${encodeURIComponent(self)}`));
  const found = await institutionForMember(decodeURIComponent(slug), user.id);
  if (!found || !isInstStaff(found.role) || !/^[0-9a-f-]{36}$/.test(examId)) notFound();
  const report = await quizReport(found.inst.id, examId);
  if (!report) notFound();
  const { exam, rows, summary } = report;
  const n = (v: number) => formatNumber(v, locale);
  const pct = (v: number | null) => (v == null ? "—" : `${n(v)}%`);
  const instHref = href(locale, `/institutions/${slug}`);
  const result = (r: (typeof rows)[number]) => (r.passed == null ? "" : r.passed ? R.pass : R.fail);
  const tiles: [string, string][] = [
    [R.students, n(summary.students)],
    [R.took, n(summary.took)],
    [R.absent, n(summary.absent)],
    [R.average, pct(summary.avgPct)],
    [R.high, pct(summary.highPct)],
    [R.low, pct(summary.lowPct)],
    ...(summary.passed != null ? ([[R.passed, `${n(summary.passed)} / ${n(summary.graded)}`]] as [string, string][]) : []),
    ...(summary.pending ? ([[R.pending, n(summary.pending)]] as [string, string][]) : []),
  ];
  const today = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date());
  return (
    <>
      <PageHero
        title={exam.title}
        text={R.text}
        eyebrow={<span>{R.title}</span>}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: I.title, href: href(locale, "/institutions") }, { label: found.inst.name, href: instHref }, { label: R.title }]}
      />
      <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-5 px-4 pb-12">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map(([label, value]) => (
            <div key={label} className="rounded-3xl bg-card p-4 shadow-soft">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
            </div>
          ))}
        </section>

        <section className="min-w-0 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <p className="mr-auto text-sm text-muted-foreground">
              {exam.passMarks != null ? R.passMark.replace("{n}", n(exam.passMarks)) : R.noPassMark}
              {exam.startsAt ? ` · ${formatDate(exam.startsAt, locale, true)}` : ""}
            </p>
            {rows.length > 0 && (
              <>
                <a href={`/api/institutions/${found.inst.id}/reports/${exam.id}?lang=${locale}`} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">
                  <Download className="size-4" /> {R.csv}
                </a>
                <ResultPdfButton
                  title={exam.title}
                  lines={[found.inst.name, tiles.map(([l, v]) => `${l}: ${v}`).join(" · ")]}
                  columns={[
                    { label: R.rank, width: 8, align: "center" },
                    { label: R.name, width: 34 },
                    { label: R.score, width: 15, align: "right" },
                    { label: R.percent, width: 12, align: "right" },
                    { label: R.result, width: 11, align: "center" },
                    { label: R.submitted, width: 20 },
                  ]}
                  rows={rows.map((r) => [
                    r.rank == null ? "—" : n(r.rank),
                    r.name,
                    r.score == null ? R.status[r.status] : `${n(r.score)}/${n(r.maxScore ?? 0)}`,
                    pct(r.pct),
                    result(r),
                    r.submittedAt ? formatDate(r.submittedAt, locale) : "—",
                  ])}
                  footer={R.footer.replace("{d}", today)}
                  fileName={sheetFileName(exam.title, "report")}
                  labels={{ download: R.pdf, busy: R.busy, failed: R.pdfFailed, page: R.page }}
                  locale={locale}
                />
              </>
            )}
          </div>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">{R.noStudents}</p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className={th}>{R.rank}</th>
                    <th className={th}>{R.name}</th>
                    <th className={th}>{R.score}</th>
                    <th className={th}>{R.percent}</th>
                    <th className={th}>{R.result}</th>
                    <th className={th}>{R.attempts}</th>
                    <th className={th}>{R.submitted}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((r) => (
                    <tr key={r.userId} className={cn(r.status === "absent" && "text-muted-foreground")}>
                      <td className={cn(td, "tabular-nums font-semibold")}>
                        {r.rank == null ? "—" : r.rank <= 3 ? (
                          <span className="inline-flex items-center gap-1">
                            <Trophy className="size-3.5 text-warning" /> {n(r.rank)}
                          </span>
                        ) : (
                          n(r.rank)
                        )}
                      </td>
                      <td className={td}>{r.name}</td>
                      <td className={cn(td, "tabular-nums")}>{r.score == null ? <span className="text-xs">{R.status[r.status]}</span> : `${n(r.score)}/${n(r.maxScore ?? 0)}`}</td>
                      <td className={cn(td, "tabular-nums")}>{pct(r.pct)}</td>
                      <td className={td}>
                        {r.passed != null && <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", r.passed ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{result(r)}</span>}
                      </td>
                      <td className={cn(td, "tabular-nums")}>{n(r.attempts)}</td>
                      <td className={cn(td, "whitespace-nowrap text-xs")}>{r.submittedAt ? formatDate(r.submittedAt, locale, true) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{R.privacy}</p>
        </section>

        <Link href={instHref} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary">
          <ArrowLeft className="size-4" /> {R.back}
        </Link>
      </div>
    </>
  );
}
