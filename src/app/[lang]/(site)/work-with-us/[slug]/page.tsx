import type { Metadata } from "next";
import { ArrowLeft, CalendarClock, MapPin } from "@/components/icons";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { ApplyForm } from "@/components/work/apply-form";
import { applyLabels } from "@/components/work/labels";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { dhakaToday } from "@/lib/circulars/rules";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { getOpening } from "@/lib/work";
import { acceptsApplications, type Area, type Kind } from "@/lib/work/rules";

export async function generateMetadata({ params }: PageProps<"/[lang]/work-with-us/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const o = await getOpening(slug, false).catch(() => null);
  if (!o) return {};
  const title = lang === "en" && o.titleEn ? o.titleEn : o.titleBn;
  return { title, description: (lang === "en" && o.summaryEn ? o.summaryEn : o.summaryBn).replace(/[#*_>`[\]()]/g, "").slice(0, 160), alternates: { canonical: `/${lang}/work-with-us/${slug}` } };
}

/** One opening: what the work is, and the application form while it is open. */
export default async function OpeningPage({ params }: PageProps<"/[lang]/work-with-us/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const user = await getSessionUser();
  const o = await getOpening(slug, !!user && roleAtLeast(user.role, "admin")).catch(() => null);
  if (!o) notFound();
  const t = getDict(lang);
  const W = t.work;
  const en = lang === "en";
  const title = en && o.titleEn ? o.titleEn : o.titleBn;
  const open = acceptsApplications(o, dhakaToday());
  return (
    <>
      <PageHero
        title={title}
        lang={en && o.titleEn ? "en" : "bn"}
        eyebrow={
          <span>
            {W.area[o.area as Area] ?? o.area} · {W.kind[o.kind as Kind] ?? o.kind}
          </span>
        }
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: W.title, href: href(lang, "/work-with-us") }, { label: title }]}
        narrow
      />
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4">
        <article className="rounded-3xl bg-card p-6 shadow-soft sm:p-8">
          <p className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" /> {o.location || W.remote}
            </span>
            {o.applyUntil && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-4" /> {W.until}: {formatDate(o.applyUntil, lang)}
              </span>
            )}
          </p>
          <Markdown className="prose-nd max-w-none">{en && o.summaryEn ? o.summaryEn : o.summaryBn}</Markdown>
        </article>
        {open ? (
          <section id="apply" className="rounded-3xl bg-card p-5 shadow-soft sm:p-8">
            <h2 className="mb-6 font-display text-2xl text-brand-deep">{W.applyTitle}</h2>
            <ApplyForm labels={applyLabels(t)} openingId={o.id} defaults={{ name: user?.name, email: user?.email }} />
            <p className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">{W.privacy}</p>
          </section>
        ) : (
          <p className="rounded-3xl bg-warning-soft p-5 font-semibold text-warning">{W.closed}</p>
        )}
        <Link href={href(lang, "/work-with-us")} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary">
          <ArrowLeft className="size-4" /> {W.allRoles}
        </Link>
      </div>
    </>
  );
}
