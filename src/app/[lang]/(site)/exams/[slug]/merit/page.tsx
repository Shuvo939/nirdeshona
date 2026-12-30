import type { Metadata } from "next";
import { BadgeCheck, Building2, Medal, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { ResultPdfButton } from "@/components/exam/result-pdf";
import Link from "@/components/ui/link";
import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { getExamBySlug } from "@/lib/content/queries";
import { entryCount, institutionRows, meritList } from "@/lib/exam/competition";
import { MIN_ENTRANTS, rankInstitutions } from "@/lib/exam/institution-rank";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { sheetFileName } from "@/lib/exam/result-sheet";
import { cn, href } from "@/lib/utils";

async function load(slug: string) {
  const exam = await getExamBySlug(decodeURIComponent(slug));
  return exam && exam.mode === "live" && exam.competition && exam.status !== "draft" ? exam : null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/exams/[slug]/merit">): Promise<Metadata> {
  const { lang, slug } = await params;
  const exam = await load(slug);
  if (!exam || !isLocale(lang)) return { robots: { index: false } };
  const t = getDict(lang);
  return { title: `${t.exams.comp.merit} — ${exam.title}`, alternates: { canonical: `/${lang}/exams/${exam.slug}/merit` } };
}

/** Public merit list of a competition: rank, name, institution, marks and a link to verify each certificate. */
export default async function MeritPage({ params }: PageProps<"/[lang]/exams/[slug]/merit">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const exam = await load(slug);
  if (!exam) notFound();
  const t = getDict(locale);
  const C = t.exams.comp;
  const [rows, entrants, user, certs] = await Promise.all([meritList(exam.id), entryCount(exam.id), getSessionUser(), institutionRows(exam.id)]);
  // Aggregates only (no names), so it can be public. Shown once two or more institutions qualify.
  const institutions = rankInstitutions(certs);
  const I = C.inst;
  const self = href(locale, `/exams/${exam.slug}`);
  const n = (x: number) => formatNumber(x, locale);
  const made = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date());

  return (
    <>
      <PageHero
        title={`${C.merit} — ${exam.title}`}
        text={C.meritText.replace("{n}", formatNumber(exam.meritCount, locale))}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.exams.title, href: href(locale, "/exams") }, { label: exam.title, href: self }, { label: C.merit }]}
        eyebrow={
          <Eyebrow fact>
            <Trophy className="size-3.5" /> {C.badge} · {C.entrants.replace("{n}", formatNumber(entrants, locale))}
          </Eyebrow>
        }
      />
      <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4">
        {rows.length === 0 ? (
          <p className="rounded-3xl bg-card p-6 text-muted-foreground shadow-soft">{C.empty}</p>
        ) : (
          <>
          <div className="flex flex-wrap items-center gap-3">
            <ResultPdfButton
              locale={locale}
              title={`${C.merit} — ${exam.title}`}
              lines={[C.entrants.replace("{n}", n(entrants)), C.meritText.replace("{n}", n(exam.meritCount))]}
              columns={[
                { label: C.rank, width: 7, align: "center" },
                { label: C.name, width: 27 },
                { label: C.instCol, width: 30 },
                { label: C.score, width: 12, align: "right" },
                { label: C.serialCol, width: 24 },
              ]}
              rows={rows.map((r) => [n(r.rank), r.name, r.institution, `${n(r.score)}/${n(r.maxScore)}`, r.serial])}
              footer={C.pdfFooter.replace("{d}", made)}
              fileName={sheetFileName(exam.title, "merit")}
              labels={{ download: C.pdf, busy: C.pdfBusy, failed: C.pdfFailed, page: C.pdfPage }}
            />
          </div>
          <ol className="flex flex-col gap-2">
            {rows.map((r) => (
              <li key={r.serial} className={cn("flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft sm:gap-4 sm:px-5", r.userId === user?.id && "ring-2 ring-foreground")}>
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold", r.rank <= 3 ? "bg-foreground text-background" : "bg-muted")}>
                  {r.rank <= 3 ? <Medal className="size-5" /> : formatNumber(r.rank, locale)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {r.rank <= 3 && <span className="mr-1.5 text-muted-foreground">{formatNumber(r.rank, locale)}.</span>}
                    {r.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{r.institution}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold tabular-nums">
                    {formatNumber(r.score, locale)}
                    <span className="text-sm font-normal text-muted-foreground">/{formatNumber(r.maxScore, locale)}</span>
                  </p>
                  <Link href={href(locale, `/certificates/${r.serial}`)} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline">
                    <BadgeCheck className="size-3.5" /> <span className="max-sm:sr-only">{C.viewCert}</span>
                  </Link>
                </div>
              </li>
            ))}
          </ol>
          </>
        )}
        {institutions.length >= 2 && (
          <section className="mt-6 flex flex-col gap-3" aria-labelledby="inst-rank">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="inst-rank" className="flex items-center gap-2 text-xl font-bold">
                  <Building2 className="size-5" /> {I.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{I.text.replace("{n}", n(MIN_ENTRANTS))}</p>
              </div>
              <ResultPdfButton
                locale={locale}
                title={`${I.pdfTitle} — ${exam.title}`}
                lines={[I.text.replace("{n}", n(MIN_ENTRANTS))]}
                columns={[
                  { label: C.rank, width: 7, align: "center" },
                  { label: I.col, width: 45 },
                  { label: I.entrants, width: 13, align: "right" },
                  { label: I.merit, width: 11, align: "right" },
                  { label: I.avg, width: 12, align: "right" },
                  { label: I.best, width: 12, align: "right" },
                ]}
                rows={institutions.map((x) => [n(x.rank), x.name, n(x.entrants), n(x.merit), `${n(x.avgPct)}%`, `${n(x.bestPct)}%`])}
                footer={made}
                fileName={sheetFileName(exam.title, "institutions")}
                labels={{ download: C.pdf, busy: C.pdfBusy, failed: C.pdfFailed, page: C.pdfPage }}
              />
            </div>
            <ol className="flex flex-col gap-2">
              {institutions.map((x) => (
                <li key={x.name} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft sm:gap-4 sm:px-5">
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold", x.rank <= 3 ? "bg-foreground text-background" : "bg-muted")}>{n(x.rank)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold [overflow-wrap:anywhere]">{x.name}</p>
                    <p className="text-sm text-muted-foreground">{I.line.replace("{e}", n(x.entrants)).replace("{m}", n(x.merit))}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold tabular-nums">{n(x.avgPct)}%</p>
                    <p className="text-xs text-muted-foreground">
                      {I.best} {n(x.bestPct)}%
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        <Link href={self} className="self-start text-sm font-semibold hover:underline">
          ← {C.back}
        </Link>
      </div>
    </>
  );
}
