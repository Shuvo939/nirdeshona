import type { Metadata } from "next";
import { BookOpen, Briefcase, CalendarClock, GraduationCap, MapPin, PencilLine, ShieldAlert, Wallet } from "@/components/icons";
import { notFound } from "next/navigation";

import { ReviewBox } from "@/components/tutors/review-box";
import { Stars } from "@/components/tutors/stars";
import { feeText } from "@/components/tutors/tutor-card";
import { MessageButton } from "@/components/messages/message-ui";
import { ReportTutor, TutorCode } from "@/components/tutors/tutor-tools";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { UserAvatar } from "@/components/ui/user-avatar";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { getTutor, levelNames, listReviews } from "@/lib/tutors";
import { districtName } from "@/lib/tutors/places";
import { averageRating, normalizeCode } from "@/lib/tutors/rules";
import { cn, href } from "@/lib/utils";
import { ViewBeacon } from "@/components/content/view-beacon";

async function load(lang: string, raw: string) {
  if (!isLocale(lang)) notFound();
  const code = normalizeCode(raw);
  if (!code) notFound();
  const user = await getSessionUser();
  const tutor = await getTutor(code, user ? { id: user.id, staff: roleAtLeast(user.role, "editor") } : null);
  if (!tutor) notFound();
  return { locale: lang, user, tutor };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tutors/[code]">): Promise<Metadata> {
  const { lang, code } = await params;
  const { tutor } = await load(lang, code);
  return {
    title: `${tutor.name} — ${getDict(lang === "en" ? "en" : "bn").tutors.title}`,
    description: tutor.headline,
    robots: tutor.status === "verified" ? undefined : { index: false },
    alternates: { canonical: `/${lang}/tutors/${tutor.code}` },
  };
}

export default async function TutorPage({ params }: PageProps<"/[lang]/tutors/[code]">) {
  const { lang, code } = await params;
  const { locale, user, tutor: T } = await load(lang, code);
  const t = getDict(locale);
  const L = t.tutors;
  const [names, reviews] = await Promise.all([levelNames(locale).catch(() => ({}) as Record<string, string>), listReviews(T.userId, user?.id ?? null)]);
  const avg = averageRating(T.ratingSum, T.ratingCount);
  const n = (x: number) => formatNumber(x, locale);

  const facts: [React.ReactNode, string, string][] = [
    [<GraduationCap key="e" className="size-5" />, L.education, T.education],
    [<Briefcase key="x" className="size-5" />, L.experience, T.experienceYears > 0 ? L.years.replace("{n}", n(T.experienceYears)) : L.fresh],
    [<MapPin key="m" className="size-5" />, L.areas, [districtName(T.district, locale), T.areas].filter(Boolean).join(" · ")],
    [<Wallet key="w" className="size-5" />, L.fee, feeText(T.feeMin, T.feeMax, locale, L)],
    ...(T.availability ? [[<CalendarClock key="c" className="size-5" />, L.availability, T.availability] as [React.ReactNode, string, string]] : []),
  ];

  return (
    <>
      {!T.own && <ViewBeacon type="tutor" id={T.userId} />}
      <PageHero
        title={T.name}
        text={T.headline}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: L.title, href: href(locale, "/tutors") }, { label: T.name }]}
        titleAfter={T.status === "verified" ? <VerifiedBadge label={L.verified} className="ml-2 size-6" /> : undefined}
      >
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {avg != null ? (
            <span className="flex items-center gap-1.5">
              <Stars value={avg} className="text-base" label={L.review.stars.replace("{n}", n(avg))} />
              <span className="font-bold">{n(avg)}</span>
              <span className="text-muted-foreground">({L.reviewsN.replace("{n}", n(T.ratingCount))})</span>
            </span>
          ) : (
            <span className="text-muted-foreground">{L.noReviews}</span>
          )}
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="size-4" />
            {districtName(T.district, locale)}
          </span>
        </div>
        {!T.own && (
          <div className="mt-5">
            <MessageButton to={T.userId} locale={locale} L={t.messages} signedIn={!!user} primary />
          </div>
        )}
      </PageHero>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main className="flex min-w-0 flex-col gap-5">
          {T.own && T.status !== "verified" && (
            <div className={cn("flex gap-3 rounded-3xl p-5", T.status === "pending" ? "bg-warning-soft" : "bg-danger-soft")}>
              <ShieldAlert className={cn("mt-0.5 size-5 shrink-0", T.status === "pending" ? "text-warning" : "text-danger")} />
              <div className="text-sm">
                <p className="font-bold">{L.status[T.status as keyof typeof L.status]}</p>
                <p className="mt-0.5">{L.statusText[T.status as keyof typeof L.statusText]}</p>
                {T.rejectReason && (
                  <p className="mt-2">
                    <span className="font-semibold">{L.reason}:</span> {T.rejectReason}
                  </p>
                )}
              </div>
            </div>
          )}

          <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center gap-4">
              <UserAvatar name={T.name} image={T.image} className="size-20 text-2xl" />
              <div className="min-w-0">
                <Link href={profileHref(locale, { id: T.userId, username: T.username })} className="text-lg font-bold hover:underline">
                  {T.name}
                </Link>
                <p className="text-sm text-muted-foreground">{T.headline}</p>
              </div>
            </div>
            <h2 className="mt-6 flex items-center gap-2 font-bold">
              <BookOpen className="size-5" />
              {L.teaches}
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {T.subjects.map((s) => (
                <span key={s} className="rounded-full bg-muted px-3 py-1 text-sm font-semibold">
                  {s}
                </span>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {T.levels.map((l) => (
                <span key={l} className="rounded-full border border-border px-3 py-1 text-sm">
                  {names[l] ?? l}
                </span>
              ))}
              {T.mediums.map((m) => (
                <span key={m} className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground">
                  {L.mediums[m as keyof typeof L.mediums] ?? m}
                </span>
              ))}
              {T.modes.map((m) => (
                <span key={m} className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground">
                  {L.modes[m as keyof typeof L.modes] ?? m}
                </span>
              ))}
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              {facts.map(([icon, k, v]) => (
                <div key={k} className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">{icon}</span>
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                </div>
              ))}
            </dl>
            {T.about && (
              <>
                <h2 className="mt-6 font-bold">{L.about}</h2>
                <p className="mt-2 whitespace-pre-line leading-relaxed text-foreground/85">{T.about}</p>
              </>
            )}
          </section>

          <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-bold">
              {L.review.title} {T.ratingCount > 0 && <span className="text-muted-foreground">({n(T.ratingCount)})</span>}
            </h2>
            {!T.own && T.status === "verified" && (
              <div className="mt-4">
                <ReviewBox code={T.code} locale={locale} L={L.review} signedIn={!!user} mine={reviews.mine ? { rating: reviews.mine.rating, body: reviews.mine.body } : null} />
              </div>
            )}
            {reviews.rows.length ? (
              <ul className="mt-4 divide-y divide-border">
                {reviews.rows.map((r) => (
                  <li key={r.id} className="flex gap-3 py-4">
                    <UserAvatar name={r.name} image={r.image} className="size-10" />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 text-sm">
                        <Link href={profileHref(locale, { id: r.userId, username: r.username })} className="font-semibold hover:underline">
                          {r.name}
                        </Link>
                        <Stars value={r.rating} className="text-xs" label={L.review.stars.replace("{n}", n(r.rating))} />
                        <span className="text-muted-foreground">{formatDate(r.createdAt, locale)}</span>
                      </p>
                      {r.body && <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed">{r.body}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">{L.noReviews}</p>
            )}
          </section>
        </main>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <p className="text-sm font-semibold text-muted-foreground">{L.code}</p>
            <div className="mt-2">
              <TutorCode code={T.code} labels={{ copy: L.copy, copied: L.copied }} />
            </div>
            {T.own && <p className="mt-2 text-xs text-muted-foreground">{L.codeText}</p>}
            {!T.own && (
              <div className="mt-4">
                <MessageButton to={T.userId} locale={locale} L={t.messages} signedIn={!!user} />
              </div>
            )}
            {T.own && (
              <Link href={href(locale, "/tutors/join")} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
                <PencilLine className="size-4" />
                {L.edit}
              </Link>
            )}
            {T.own && T.views > 0 && <p className="mt-3 text-xs text-muted-foreground">{L.views.replace("{n}", n(T.views))}</p>}
          </section>
          <p className="rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">{L.safety}</p>
          {!T.own && (
            <div className="px-1">
              <ReportTutor userId={T.userId} signedIn={!!user} label={t.report.titles.user} />
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
