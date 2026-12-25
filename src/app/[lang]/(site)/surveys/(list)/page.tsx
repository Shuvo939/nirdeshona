import type { Metadata } from "next";
import { ArrowRight, CalendarClock, ClipboardList, Lock, Users } from "@/components/icons";
import { notFound } from "next/navigation";

import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { listOpenSurveys } from "@/lib/surveys";
import { href } from "@/lib/utils";

// Static and cheap; answer counts and ended surveys catch up within 10 minutes (edits refresh it at once).
export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[lang]/surveys">): Promise<Metadata> {
  const { lang } = await params;
  const T = getDict(isLocale(lang) ? lang : "bn").surveys;
  return { title: T.title, description: T.text, alternates: { canonical: `/${lang}/surveys` } };
}

/** Surveys taking answers now. */
export default async function SurveysPage({ params }: PageProps<"/[lang]/surveys">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const T = t.surveys;
  const list = await listOpenSurveys().catch(() => []);
  const n = (x: number) => x.toLocaleString(lang === "bn" ? "bn-BD" : "en-US");
  return (
    <>
      <PageHero title={T.title} text={T.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: T.title }]} />
      <div className="mx-auto max-w-4xl px-4">
        {list.length ? (
          <ul className="grid gap-4">
            {list.map((s) => (
              <li key={s.id}>
                <Link href={href(lang, `/surveys/${s.slug}`)} className="group flex items-start gap-4 rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover sm:p-6">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl tint-violet">
                    <ClipboardList className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-semibold leading-snug group-hover:text-primary">{lang === "en" && s.titleEn ? s.titleEn : s.titleBn}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        {n(s.questions)} {T.questions}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3.5" /> {n(s.responses)} {T.responses}
                      </span>
                      {s.closesOn && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="size-3.5" /> {T.until}: {formatDate(s.closesOn, lang)}
                        </span>
                      )}
                      {s.audience === "members" && (
                        <span className="inline-flex items-center gap-1 font-semibold text-foreground/80">
                          <Lock className="size-3.5" /> {T.membersOnly}
                        </span>
                      )}
                    </span>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      {T.take} <ArrowRight className="size-4" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-3xl bg-card p-6 text-muted-foreground shadow-soft">{T.none}</p>
        )}
      </div>
    </>
  );
}
