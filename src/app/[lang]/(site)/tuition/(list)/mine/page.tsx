import type { Metadata } from "next";
import { NotebookPen } from "@/components/icons";
import { notFound } from "next/navigation";

import { TuitionCardView } from "@/components/tutors/tuition-card";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getMyTutor, levelNames } from "@/lib/tutors";
import { myTuition, tuitionForTutor } from "@/lib/tutors/tuition";
import { isListed } from "@/lib/tutors/tuition-rules";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** The member's tuition posts, their applications (tutors) and posts that fit them. */
export default async function MyTuitionPage({ params }: PageProps<"/[lang]/tuition/mine">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, "/tuition/mine"));
  const t = getDict(lang);
  const L = t.tuition;
  const [{ posts, apps }, names, tutor] = await Promise.all([myTuition(user.id), levelNames(lang), getMyTutor(user.id)]);
  const fits = tutor?.status === "verified" ? await tuitionForTutor(user.id, 6) : [];
  const appliedIds = new Set(apps.map((a) => a.id));
  // LinkedIn style: rows in one card, hairlines between.
  const grid = "flex flex-col divide-y divide-border overflow-hidden bg-card shadow-soft sm:rounded-2xl";

  return (
    <>
      <PageHero title={L.mine} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: href(lang, "/tuition") }, { label: L.mine }]}>
        <Link href={href(lang, "/tuition/new")} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
          <NotebookPen className="size-4" />
          {L.post}
        </Link>
      </PageHero>
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
        <section>
          <h2 className="mb-3 text-lg font-bold">{L.myPosts}</h2>
          {posts.length ? (
            <div className={grid}>
              {posts.map((p) => {
                const expired = p.status === "open" && !isListed(p);
                return (
                  <TuitionCardView
                    key={p.id}
                    p={p}
                    locale={lang}
                    L={L}
                    levelNames={names}
                    badge={{ text: expired ? L.status.expired : L.status[p.status as keyof typeof L.status], tone: p.status === "open" && !expired ? "ok" : p.status === "filled" ? "warn" : "muted" }}
                  />
                );
              })}
            </div>
          ) : (
            <p className="rounded-3xl bg-card p-6 text-sm text-muted-foreground shadow-soft">{L.noPosts}</p>
          )}
        </section>
        {(tutor || apps.length > 0) && (
          <section>
            <h2 className="mb-3 text-lg font-bold">{L.myApps}</h2>
            {apps.length ? (
              <div className={grid}>
                {apps.map((p) => (
                  <TuitionCardView
                    key={p.id}
                    p={p}
                    locale={lang}
                    L={L}
                    levelNames={names}
                    badge={{
                      text: L.appStatus[p.appStatus as keyof typeof L.appStatus],
                      tone: p.appStatus === "shortlisted" || p.appStatus === "hired" ? "ok" : p.appStatus === "sent" ? "warn" : "muted",
                    }}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-3xl bg-card p-6 text-sm text-muted-foreground shadow-soft">{L.noApps}</p>
            )}
          </section>
        )}
        {fits.some((p) => !appliedIds.has(p.id)) && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">{L.forTutor}</h2>
              <Link href={href(lang, "/tuition")} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
                {L.seeAll} →
              </Link>
            </div>
            <div className={grid}>
              {fits
                .filter((p) => !appliedIds.has(p.id))
                .map((p) => (
                  <TuitionCardView key={p.id} p={p} locale={lang} L={L} levelNames={names} />
                ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
