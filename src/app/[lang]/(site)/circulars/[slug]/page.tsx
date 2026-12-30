import type { Metadata } from "next";
import { CalendarPlus, ClipboardList, ExternalLink, FileText, FileUser, Timer } from "@/components/icons";
import { notFound } from "next/navigation";

import { PhaseChip, deadlineText } from "@/components/circulars/circular-card";
import { FollowButton } from "@/components/circulars/follow-button";
import { Markdown } from "@/components/content/markdown";
import { MatchLink } from "@/components/tools/cv/match-link";
import { PackLink } from "@/components/tools/pack/pack-link";
import { sizeText } from "@/components/tools/pack/size-text";
import Link from "@/components/ui/link";
import { VisitMark } from "@/components/feed/visit-mark";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getCircular, isFollowing, modelTestsFor } from "@/lib/circulars";
import { daysLeft, dhakaToday, phaseOf } from "@/lib/circulars/rules";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cvText } from "@/lib/i18n/cv-studio";
import { packText } from "@/lib/i18n/pack";
import { publicUrl } from "@/lib/storage/url";
import { taskPath } from "@/lib/tools/studios";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/circulars/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const row = await getCircular(slug).catch(() => null);
  if (!row) return {};
  const title = lang === "en" && row.c.titleEn ? row.c.titleEn : row.c.titleBn;
  return { title, description: `${row.c.organization}${row.c.applyUntil ? ` — ${row.c.applyUntil}` : ""}`, alternates: { canonical: `/${lang}/circulars/${slug}` } };
}

/** One circular: key dates, eligibility, official links, reminders and matching model tests. */
export default async function CircularPage({ params }: PageProps<"/[lang]/circulars/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.circulars;
  const user = await getSessionUser();
  const staff = !!user && roleAtLeast(user.role, "editor");
  const row = await getCircular(slug, staff).catch(() => null);
  if (!row) notFound();
  const { c } = row;
  const today = dhakaToday();
  const phase = phaseOf(c, today);
  const [tests, following] = await Promise.all([modelTestsFor(c).catch(() => []), user ? isFollowing(user.id, c.id).catch(() => false) : Promise.resolve(false)]);
  const title = lang === "en" && c.titleEn ? c.titleEn : c.titleBn;
  const file = publicUrl(c.fileKey);
  const examIn = c.examDate && c.examDate >= today ? daysLeft(c.examDate, today) : null;
  const level = lang === "en" ? (row.levelEn ?? row.levelBn) : (row.levelBn ?? row.levelEn);
  const line = deadlineText(c, today, lang, L);
  const P = packText(lang);
  const digits = (v: number) => formatNumber(v, lang);
  const papers = [...(["photo", "sign", "certs"] as const).flatMap((k) => (c.papers?.[k] ? [`${P.items[k]} ${sizeText(c.papers[k], P, digits)}`] : [])), ...(c.papers?.more ?? [])].join(" · ");
  const facts: [string, string | null][] = [
    [L.organization, c.organization],
    [L.applyFrom, c.applyFrom ? formatDate(c.applyFrom, lang) : null],
    [L.deadline, c.applyUntil ? formatDate(c.applyUntil, lang) : null],
    [L.exam, c.examDate ? `${formatDate(c.examDate, lang)}${c.examNote ? ` · ${c.examNote}` : ""}` : c.examNote || null],
    [L.posts, c.posts ? formatNumber(c.posts.toLocaleString("en-US"), lang) : null],
    [L.fee, c.fee || null],
    [P.circular.papers, papers || null],
  ];
  const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition";
  const live = c.status === "published";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: title,
    organizer: { "@type": "Organization", name: c.organization },
    ...(c.examDate ? { startDate: c.examDate } : {}),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  };

  return (
    <>
      <VisitMark topics={[c.kind === "admission" ? "lvl:admission" : "lvl:job"]} />
      {live && c.examDate && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <PageHero
        title={title}
        lang={lang === "en" && c.titleEn ? "en" : "bn"}
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <PhaseChip phase={phase} L={L} />
            <span>{L.kinds[c.kind === "admission" ? "admission" : "job"]}{level ? ` · ${level}` : ""}</span>
          </span>
        }
        text={c.organization}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: href(lang, "/circulars") }, { label: title }]}
        narrow
      />
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4">
        {!live && <p className="rounded-3xl bg-warning-soft p-4 text-sm font-semibold">Preview — this circular is {c.status} and not public.</p>}

        <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
          {(line || examIn !== null) && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {line && (
                <p className={phase === "closing" ? "inline-flex items-center gap-2 text-lg font-bold text-warning" : "inline-flex items-center gap-2 text-lg font-bold"}>
                  <Timer className="size-5" />
                  {line}
                </p>
              )}
              {examIn !== null && <p className="text-sm text-muted-foreground">{L.examIn.replace("{n}", formatNumber(examIn, lang))}</p>}
            </div>
          )}
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
                  <dd className="mt-0.5">{v}</dd>
                </div>
              ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            {c.applyUrl && phase !== "closed" && (
              <a href={c.applyUrl} target="_blank" rel="noopener noreferrer nofollow" className={`${btn} bg-primary text-primary-foreground hover:bg-brand-deep`}>
                {L.apply}
                <ExternalLink className="size-4" />
              </a>
            )}
            {c.sourceUrl && (
              <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className={`${btn} border border-border hover:bg-foreground/[0.05]`}>
                {L.official}
                <ExternalLink className="size-4" />
              </a>
            )}
            {file && (
              <a href={file} target="_blank" rel="noopener noreferrer" className={`${btn} border border-border hover:bg-foreground/[0.05]`}>
                <FileText className="size-4" />
                {L.file}
              </a>
            )}
          </div>
          {phase !== "closed" && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <div className="flex flex-wrap gap-2">
                <PackLink from={{ slug: c.slug, kind: c.kind === "admission" ? "admission" : "job", name: title, until: c.applyUntil ?? "", applyUrl: c.applyUrl ?? "", papers: c.papers ?? {} }} to={href(lang, taskPath("letters/pack"))} className={`${btn} bg-secondary hover:bg-foreground/[0.08]`}>
                  <ClipboardList className="size-4" />
                  {P.circular.button}
                </PackLink>
                {c.kind !== "admission" && (c.eligibility || c.summary) && (
                  <MatchLink to={href(lang, taskPath("cv/make"))} text={[title, c.eligibility, c.summary].filter(Boolean).join("\n")} className={`${btn} border border-border hover:bg-foreground/[0.05]`}>
                    <FileUser className="size-4" />
                    {cvText(lang).match.circular}
                  </MatchLink>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{P.circular.text}</p>
            </div>
          )}
          {live && (phase !== "closed" || examIn !== null) && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <div className="flex flex-wrap gap-2">
                <FollowButton id={c.id} initial={following} loginHref={user ? null : `/${lang}/login?next=${encodeURIComponent(`/${lang}/circulars/${c.slug}`)}`} labels={{ save: L.save, unsave: L.unsave, signIn: L.signIn }} />
                {(c.applyUntil || c.examDate) && (
                  <a href={href(lang, `/circulars/${c.slug}/calendar.ics`)} className={`${btn} border border-border hover:bg-foreground/[0.05]`}>
                    <CalendarPlus className="size-4" />
                    {L.calendar}
                  </a>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{L.saveHint}</p>
            </div>
          )}
        </section>

        {(c.eligibility || c.summary) && (
          <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            {c.eligibility && (
              <div>
                <h2 className="mb-1.5 font-bold">{L.eligibility}</h2>
                <p className="whitespace-pre-line leading-relaxed">{c.eligibility}</p>
              </div>
            )}
            {c.summary && (
              <div>
                <h2 className="mb-1.5 font-bold">{L.details}</h2>
                <Markdown className="prose-nd max-w-none">{c.summary}</Markdown>
              </div>
            )}
          </section>
        )}

        {tests.length > 0 && (
          <section className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold">{L.prepare}</h2>
              <p className="text-sm text-muted-foreground">{L.prepareText}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {tests.map((e) => (
                <Link key={e.id} href={href(lang, `/exams/${e.slug}`)} className="rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                  <p className="font-semibold">{e.title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {formatNumber(e.durationMinutes, lang)} {lang === "bn" ? "মিনিট" : "min"}
                  </p>
                </Link>
              ))}
            </div>
            <Link href={href(lang, "/exams")} className="text-sm font-semibold underline underline-offset-4">
              {L.allExams} →
            </Link>
          </section>
        )}

        <div className="flex flex-col gap-2 rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">
          <p>{L.disclaimer}</p>
          <p className="text-muted-foreground">
            {L.updated}: {formatDate(c.updatedAt, lang)} ·{" "}
            <Link href={href(lang, "/contact")} className="font-semibold underline underline-offset-4">
              {L.report}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
