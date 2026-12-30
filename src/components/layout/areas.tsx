import type { ReactNode } from "react";
import { and, asc, eq, gte } from "drizzle-orm";

import { SathiLink } from "@/components/dashboard/sathi-link";
import { DishaFace } from "@/components/help/disha-face";
import { RulesCard } from "@/components/social/composer";
import { SocialSideLinks } from "@/components/social/social-tabs";
import { spaceText } from "@/components/social/space-text";
import Link from "@/components/ui/link";
import { dhakaToday } from "@/lib/circulars/rules";
import { listCourses } from "@/lib/courses";
import { db } from "@/lib/db";
import { circulars } from "@/lib/db/schema";
import { publishedHelp } from "@/lib/help";
import { areaText } from "@/lib/i18n/areas";
import { formatDate, type Locale } from "@/lib/i18n/config";
import type { AreaId } from "@/lib/nav/areas";
import { SHARED, shared } from "@/lib/shared-cache";
import { href } from "@/lib/utils";

import { AreaBlock, AreaLinks, type AreaParts } from "./area-shell";
import { headerKit } from "./header";
import { SideFooter } from "./side-footer";

const DAY = 86_400;
/** Open circulars by last date, enough for a day; what has closed since is left out when shown. */
const closing = shared("area:circulars", [SHARED.content], DAY, async () =>
  db
    .select({ slug: circulars.slug, titleBn: circulars.titleBn, titleEn: circulars.titleEn, until: circulars.applyUntil })
    .from(circulars)
    .where(and(eq(circulars.status, "published"), gte(circulars.applyUntil, dhakaToday())))
    .orderBy(asc(circulars.applyUntil))
    .limit(12),
);
const courseList = shared("area:courses", [SHARED.content], DAY, async (l: Locale) => (await listCourses(l, {}, 4)).map((c) => ({ slug: c.slug, title: c.title })));

const quiet = "flex rounded-xl px-2.5 py-1.5 text-sm text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground";
const heading = "mb-1 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground";

/** A titled block of a right-hand column. */
export function AreaCard({ title, all, children }: { title: string; all?: { href: string; label: string }; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <h2 className="mb-2 flex items-baseline justify-between gap-3 text-base font-semibold">
        {title}
        {all && (
          <Link href={all.href} className="text-sm font-medium text-muted-foreground hover:text-foreground">
            {all.label}
          </Link>
        )}
      </h2>
      {children}
    </section>
  );
}

/** "Ask Disha" for a right-hand column. */
export function AskDisha({ locale, text }: { locale: Locale; text: string }) {
  const T = areaText(locale).ask;
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <h2 className="flex items-center gap-2.5 text-base font-semibold">
        <DishaFace className="size-8" dot={false} /> {T.title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
      <SathiLink label={T.go} className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background transition hover:opacity-90" />
    </section>
  );
}

/** The sidebars of every area, the same for everyone (part of cached pages): nothing about who is reading. */
export async function areaParts(locale: Locale): Promise<Record<AreaId, AreaParts>> {
  const T = areaText(locale);
  const to = (p: string) => href(locale, p);
  const [kit, due, courses, help] = await Promise.all([headerKit(locale), closing().catch(() => []), courseList(locale).catch(() => []), publishedHelp(locale).catch(() => [])]);
  const today = dhakaToday();
  const open = due.filter((c) => c.until && c.until >= today).slice(0, 5);
  const asked = [...help].sort((a, b) => b.views - a.views).slice(0, 5);
  const space = spaceText(locale, "community");

  const info = kit.more.flatMap((g) => g.links);
  return {
    learn: {
      label: T.learn,
      left: (
        <>
          <AreaLinks label={T.learn} items={kit.learn} />
          {kit.levels.length > 0 && (
            <nav aria-label={T.classes} className="border-t border-border pt-3">
              <p className={heading}>{T.classes}</p>
              {kit.levels.map((l) => (
                <Link key={l.href} href={l.href} className={quiet}>
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
        </>
      ),
      right: (
        <>
          <AskDisha locale={locale} text={T.ask.learn} />
          {open.length > 0 && (
            <AreaBlock not="/circulars">
              <AreaCard title={T.circulars} all={{ href: to("/circulars"), label: T.all }}>
                <ul className="flex flex-col">
                  {open.map((c) => (
                    <li key={c.slug}>
                      <Link href={to(`/circulars/${c.slug}`)} className="-mx-2 block rounded-xl px-2 py-2 transition hover:bg-muted">
                        <span className="line-clamp-2 text-sm font-medium leading-snug">{(locale === "en" && c.titleEn) || c.titleBn}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{formatDate(new Date(`${c.until}T00:00:00+06:00`), locale)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </AreaCard>
            </AreaBlock>
          )}
          {courses.length > 0 && (
            <AreaBlock not="/courses">
              <AreaCard title={T.courses} all={{ href: to("/courses"), label: T.all }}>
                <ul className="flex flex-col">
                  {courses.map((c) => (
                    <li key={c.slug}>
                      <Link href={to(`/courses/${c.slug}`)} className="-mx-2 block rounded-xl px-2 py-2 text-sm font-medium leading-snug transition hover:bg-muted">
                        {c.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </AreaCard>
            </AreaBlock>
          )}
        </>
      ),
      footer: <SideFooter locale={locale} kind="home" />,
    },
    info: {
      label: T.info,
      left: kit.more.map((g) => (
        <div key={g.title}>
          <p className={heading}>{g.title}</p>
          <AreaLinks label={g.title} items={g.links} others={info} />
        </div>
      )),
      right: (
        <>
          <AskDisha locale={locale} text={T.ask.info} />
          {asked.length > 0 && (
            <AreaCard title={T.help} all={{ href: to("/help"), label: T.all }}>
              <ul className="flex flex-col">
                {asked.map((a) => (
                  <li key={a.slug}>
                    <Link href={to(`/help/${a.slug}`)} className="-mx-2 block rounded-xl px-2 py-2 text-sm font-medium leading-snug transition hover:bg-muted">
                      {a.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </AreaCard>
          )}
        </>
      ),
      footer: <SideFooter locale={locale} kind="help" />,
    },
    people: {
      label: space.name,
      left: (
        <>
          <nav className="flex flex-col gap-0.5" aria-label={space.name}>
            <SocialSideLinks locale={locale} labels={space.tabs} chips={["tint-blue", "tint-green", "tint-rose"]} />
          </nav>
          <AreaLinks label={T.people} items={kit.feed.filter((f) => f.glyph === "leaderboard")} />
        </>
      ),
      right: (
        <>
          <RulesCard locale={locale} />
          <AskDisha locale={locale} text={T.ask.info} />
        </>
      ),
      footer: <SideFooter locale={locale} kind="community" />,
    },
  };
}
