import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { BookOpen, CalendarClock, CalendarDays, Lock, MapPin, Phone, UserRound, Users, Wallet } from "@/components/icons";
import { notFound } from "next/navigation";

import { MessageButton } from "@/components/messages/message-ui";
import { Stars } from "@/components/tutors/stars";
import { ApplicantActions, ApplyBox, OwnerControls, WithdrawButton } from "@/components/tutors/tuition-actions";
import { tuitionHeading } from "@/components/tutors/tuition-card";
import { ReportLink } from "@/components/tutors/tutor-tools";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { levelNames } from "@/lib/tutors";
import { districtName } from "@/lib/tutors/places";
import { averageRating } from "@/lib/tutors/rules";
import { getTuition } from "@/lib/tutors/tuition";
import { isListed } from "@/lib/tutors/tuition-rules";
import { cn, href } from "@/lib/utils";
import { ViewBeacon } from "@/components/content/view-beacon";

async function load(lang: string, id: string) {
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await getSessionUser();
  const data = await getTuition(id, user ? { id: user.id, staff: roleAtLeast(user.role, "editor") } : null);
  if (!data) notFound();
  return { locale: lang, user, data };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tuition/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  const { locale, data } = await load(lang, id);
  const L = getDict(locale).tuition;
  const names = await levelNames(locale).catch(() => ({}) as Record<string, string>);
  return {
    title: `${tuitionHeading(data.post, names)} — ${L.title}`,
    description: `${districtName(data.post.district, locale)} · ৳${data.post.salary}${L.perMonth}`,
    robots: isListed(data.post) ? undefined : { index: false },
  };
}

export default async function TuitionPostPage({ params }: PageProps<"/[lang]/tuition/[id]">) {
  const { lang, id } = await params;
  const { locale, user, data } = await load(lang, id);
  const t = getDict(locale);
  const L = t.tuition;
  const P = data.post;
  const names = await levelNames(locale).catch(() => ({}) as Record<string, string>);
  const n = (x: number) => formatNumber(x, locale);
  const expired = P.status === "open" && !isListed(P);
  const statusText = expired ? L.status.expired : L.status[P.status as keyof typeof L.status];
  const myPhone =
    user && data.tutor?.status === "verified" && !data.mine
      ? ((await db.select({ phone: profiles.phone }).from(profiles).where(eq(profiles.userId, user.id)))[0]?.phone ?? "")
      : "";

  const facts: [React.ReactNode, string, string][] = [
    [<BookOpen key="s" className="size-5" />, t.tutors.form.subjects, P.subjects.join(", ")],
    [<UserRound key="l" className="size-5" />, L.level, [names[P.levelSlug] ?? P.levelSlug, t.tutors.mediums[P.medium as keyof typeof t.tutors.mediums], P.studentGender ? L.studentGenders[P.studentGender as "male" | "female"] : null, P.students > 1 ? L.students.replace("{n}", n(P.students)) : null].filter(Boolean).join(" · ")],
    [<MapPin key="m" className="size-5" />, L.form.where, [L.modes[P.mode as keyof typeof L.modes], P.area, districtName(P.district, locale)].filter(Boolean).join(" · ")],
    [<CalendarClock key="d" className="size-5" />, L.time, [L.days.replace("{n}", n(P.daysPerWeek)), P.time].filter(Boolean).join(" · ")],
    [<Wallet key="w" className="size-5" />, L.salary, `৳${n(P.salary)}${L.perMonth}`],
    [<Users key="u" className="size-5" />, L.form.tutorGender, L.tutorGenders[P.tutorGender as keyof typeof L.tutorGenders]],
  ];

  // What the right column offers this viewer.
  let applyPanel: React.ReactNode = null;
  if (!data.own) {
    if (data.mine && data.mine.status !== "withdrawn") {
      applyPanel = (
        <div className="flex flex-col gap-2">
          <p className="font-semibold">{L.applied}</p>
          <p className={cn("w-fit rounded-full px-3 py-1 text-sm font-semibold", data.mine.status === "shortlisted" || data.mine.status === "hired" ? "bg-success-soft text-success" : data.mine.status === "declined" ? "bg-muted text-muted-foreground" : "bg-warning-soft text-warning")}>
            {L.appStatus[data.mine.status]}
          </p>
          {(data.mine.status === "shortlisted" || data.mine.status === "hired") && <p className="text-sm">{L.shortlistedNote}</p>}
          {(data.mine.status === "shortlisted" || data.mine.status === "hired") && <MessageButton to={data.authorId} locale={locale} L={t.messages} signedIn compact />}
          {(data.mine.status === "sent" || data.mine.status === "shortlisted") && <WithdrawButton postId={P.id} locale={locale} label={L.withdraw} />}
        </div>
      );
    } else if (!isListed(P)) {
      applyPanel = <p className="text-sm text-muted-foreground">{statusText}</p>;
    } else if (!user) {
      applyPanel = (
        <Link href={`${href(locale, "/login")}?next=${encodeURIComponent(href(locale, `/tuition/${P.id}`))}`} className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
          {L.loginToApply}
        </Link>
      );
    } else if (data.tutor?.status === "verified") {
      applyPanel = <ApplyBox postId={P.id} locale={locale} L={L} defaultPhone={myPhone} />;
    } else if (data.tutor) {
      applyPanel = <p className="text-sm">{L.pendingTutor}</p>;
    } else {
      applyPanel = (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">{L.tutorOnly}</p>
          <Link href={href(locale, "/tutors/join")} className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            {L.becomeTutor}
          </Link>
        </div>
      );
    }
  }

  return (
    <>
      {!data.own && <ViewBeacon type="tuition" id={P.id} />}
      <PageHero
        title={tuitionHeading(P, names)}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: L.title, href: href(locale, "/tuition") }, { label: names[P.levelSlug] ?? P.levelSlug }]}
      >
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className={cn("rounded-full px-3 py-1 font-semibold", P.status === "open" && !expired ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>{statusText}</span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays className="size-4" />
            {L.posted} {formatDate(P.createdAt, locale)}
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Users className="size-4" />
            {L.applicants.replace("{n}", n(P.applications))}
          </span>
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <main className="flex min-w-0 flex-col gap-5">
          <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <dl className="grid gap-4 sm:grid-cols-2">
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
            {P.requirements && (
              <>
                <h2 className="mt-6 font-bold">{L.requirements}</h2>
                <p className="mt-2 whitespace-pre-line leading-relaxed text-foreground/85">{P.requirements}</p>
              </>
            )}
          </section>

          {data.own && (
            <section id="applicants" className="scroll-mt-24 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-lg font-bold">
                {L.applicantsTitle} {data.applicants.length > 0 && <span className="text-muted-foreground">({n(data.applicants.length)})</span>}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">{L.shortlistHint}</p>
              {data.applicants.length ? (
                <ul className="mt-4 flex flex-col divide-y divide-border">
                  {data.applicants.map((a) => {
                    const avg = averageRating(a.ratingSum ?? 0, a.ratingCount ?? 0);
                    return (
                      <li key={a.id} className="flex flex-col gap-3 py-4">
                        <div className="flex items-start gap-3">
                          <UserAvatar name={a.name} image={a.image} className="size-12" />
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-x-2 font-semibold">
                              {a.name}
                              <span className={cn("rounded-full px-2 py-0.5 text-xs", a.status === "shortlisted" || a.status === "hired" ? "bg-success-soft text-success" : a.status === "declined" ? "bg-muted text-muted-foreground" : "bg-warning-soft text-warning")}>
                                {L.appStatus[a.status as keyof typeof L.appStatus]}
                              </span>
                            </p>
                            {a.headline && <p className="text-sm text-muted-foreground">{a.headline}</p>}
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                              {avg != null && (
                                <span className="flex items-center gap-1">
                                  <Stars value={avg} className="text-[11px]" /> {n(avg)} ({n(a.ratingCount ?? 0)})
                                </span>
                              )}
                              {a.education && <span>{a.education}</span>}
                              {a.code && (
                                <Link href={href(locale, `/tutors/${a.code}`)} className="font-semibold text-foreground underline underline-offset-2">
                                  {L.viewProfile}
                                </Link>
                              )}
                            </p>
                          </div>
                        </div>
                        {a.message && <p className="whitespace-pre-line rounded-2xl bg-muted/60 p-3 text-sm">{a.message}</p>}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1.5 text-sm font-semibold">
                            <Phone className="size-4" />
                            {a.phone}
                          </a>
                          <div className="flex flex-wrap items-center gap-2">
                            <MessageButton to={a.tutorId} locale={locale} L={t.messages} signedIn compact />
                            <ApplicantActions appId={a.id} status={a.status} locale={locale} L={L} />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">{L.noApplicants}</p>
              )}
            </section>
          )}
        </main>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          {data.own ? (
            <section className="rounded-3xl bg-card p-5 shadow-soft">
              <h2 className="mb-3 font-bold">{L.manage}</h2>
              <OwnerControls postId={P.id} status={P.status} expired={expired} locale={locale} L={L} editHref={href(locale, `/tuition/new?edit=${P.id}`)} />
              <p className="mt-3 text-xs text-muted-foreground">
                {P.status === "open" && !expired && L.expires.replace("{d}", formatDate(P.expiresAt, locale))}
                {data.post.views > 0 && ` · ${L.views.replace("{n}", n(data.post.views))}`}
              </p>
            </section>
          ) : (
            <section className="rounded-3xl bg-card p-5 shadow-soft">
              <h2 className="mb-3 font-bold">{L.applyTitle}</h2>
              {applyPanel}
            </section>
          )}
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <p className="text-sm font-semibold text-muted-foreground">{L.phone}</p>
            {P.phone ? (
              <a href={`tel:${P.phone}`} className="mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-success px-5 font-semibold text-white">
                <Phone className="size-4" />
                {P.phone}
              </a>
            ) : (
              <p className="mt-2 flex items-start gap-2 text-sm">
                <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                {L.phoneHidden}
              </p>
            )}
          </section>
          <p className="rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">{L.safety}</p>
          {!data.own && (
            <div className="px-1">
              <ReportLink type="tuition" id={P.id} signedIn={!!user} label={t.report.titles.tuition} />
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
