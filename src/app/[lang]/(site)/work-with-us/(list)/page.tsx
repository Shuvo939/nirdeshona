import type { Metadata } from "next";
import { ArrowRight, Clock, Code2, GraduationCap, HeartHandshake, ListChecks, MapPin, Palette, PenLine, Sparkles, Users } from "@/components/icons";
import { notFound } from "next/navigation";

import { ApplyForm } from "@/components/work/apply-form";
import { applyLabels } from "@/components/work/labels";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";
import { listOpenOpenings } from "@/lib/work";
import { AREAS, type Area, type Kind } from "@/lib/work/rules";

const AREA_ICON = { content: PenLine, teaching: GraduationCap, questions: ListChecks, tech: Code2, design: Palette, community: Users, other: Sparkles } as const;
const AREA_TINT = { content: "tint-blue", teaching: "tint-green", questions: "tint-violet", tech: "tint-teal", design: "tint-rose", community: "tint-amber", other: "bg-secondary text-foreground" } as const;
const WHY_ICON = [GraduationCap, Clock, HeartHandshake];

export async function generateMetadata({ params }: PageProps<"/[lang]/work-with-us">): Promise<Metadata> {
  const { lang } = await params;
  const W = getDict(isLocale(lang) ? lang : "bn").work;
  return { title: W.title, description: W.text, alternates: { canonical: `/${lang}/work-with-us` } };
}

/** Why work with us, the kinds of work, open roles and a general application. */
export default async function WorkWithUsPage({ params }: PageProps<"/[lang]/work-with-us">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const W = t.work;
  const [roles, user] = await Promise.all([listOpenOpenings().catch(() => []), getSessionUser()]);
  const title = (r: { titleBn: string; titleEn: string }) => (lang === "en" && r.titleEn ? r.titleEn : r.titleBn);
  return (
    <>
      <PageHero title={W.title} text={W.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: W.title }]} />
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:gap-16">
        <section className="grid gap-4 sm:grid-cols-3">
          {W.why.map((x, i) => {
            const I = WHY_ICON[i] ?? Sparkles;
            return (
              <div key={x.t} className="rounded-3xl bg-card p-6 shadow-soft">
                <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-foreground">
                  <I className="size-5" />
                </span>
                <h2 className="mt-4 font-semibold">{x.t}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{x.d}</p>
              </div>
            );
          })}
        </section>

        <section>
          <h2 className="mb-5 font-display text-[1.65rem] leading-tight text-brand-deep sm:text-3xl">{W.areasTitle}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {AREAS.filter((a) => a !== "other").map((a) => {
              const I = AREA_ICON[a];
              return (
                <div key={a} className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-soft">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", AREA_TINT[a])}>
                    <I className="size-5" />
                  </span>
                  <span className="text-sm font-semibold leading-snug">{W.area[a]}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-5 font-display text-[1.65rem] leading-tight text-brand-deep sm:text-3xl">{W.openTitle}</h2>
          {roles.length ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {roles.map((r) => {
                const area = (AREAS as readonly string[]).includes(r.area) ? (r.area as Area) : "other";
                const I = AREA_ICON[area];
                return (
                  <li key={r.id}>
                    <Link href={href(lang, `/work-with-us/${r.slug}`)} className="group flex h-full items-start gap-4 rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
                      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", AREA_TINT[area])}>
                        <I className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold leading-snug group-hover:text-primary">{title(r)}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground/80">{W.kind[r.kind as Kind] ?? r.kind}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" /> {r.location || W.remote}
                          </span>
                          {r.applyUntil && (
                            <span>
                              {W.until}: {formatDate(r.applyUntil, lang)}
                            </span>
                          )}
                        </span>
                        <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                          {W.viewRole} <ArrowRight className="size-4" />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-3xl bg-card p-6 text-muted-foreground shadow-soft">{W.noOpenings}</p>
          )}
        </section>

        <section id="apply" className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-8">
            <h2 className="font-display text-2xl text-brand-deep">{W.generalTitle}</h2>
            <p className="mb-6 mt-1 text-muted-foreground">{W.generalText}</p>
            <ApplyForm labels={applyLabels(t)} defaults={{ name: user?.name, email: user?.email }} />
          </div>
          <aside className="h-fit rounded-3xl bg-card p-6 text-sm leading-relaxed text-muted-foreground shadow-soft">{W.privacy}</aside>
        </section>
      </div>
    </>
  );
}
