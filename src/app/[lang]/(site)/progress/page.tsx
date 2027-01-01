import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArrowRight, CheckCircle2, Hammer, Lightbulb, MessageCircle } from "@/components/icons";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { progress, PROGRESS_UPDATED } from "@/content/progress";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/progress">): Promise<Metadata> {
  const { lang } = await params;
  const d = progress[isLocale(lang) ? lang : "bn"];
  return { title: d.title, description: d.intro, alternates: { canonical: `/${lang}/progress` } };
}

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6";

/** What is ready, what is being built and what comes next (words: content/progress.ts). */
export default async function ProgressPage({ params }: PageProps<"/[lang]/progress">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const d = progress[lang];
  const lists = [
    { title: d.now, items: d.nowItems, icon: <Hammer className="size-5" /> },
    { title: d.next, items: d.nextItems, icon: <Lightbulb className="size-5" /> },
  ];
  return (
    <>
      <PageHero title={d.title} text={d.intro} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: d.title }]} />
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4">
        <p className="text-sm text-muted-foreground">
          {d.updated}: {formatDate(new Date(`${PROGRESS_UPDATED}T06:00:00Z`), lang)}
        </p>

        <section className={card}>
          <h2 className="flex items-center gap-2.5 text-xl">
            <CheckCircle2 className="size-5 text-success" /> {d.ready}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {d.readyItems.map((x) => (
              <li key={x.title}>
                <Link href={href(lang, x.href ?? "/")} className="group flex h-full items-center gap-3 rounded-2xl border border-border p-4 transition hover:bg-muted">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{x.title}</span>
                    <span className="mt-0.5 block text-[0.95rem] text-muted-foreground">{x.text}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid items-start gap-5 xl:grid-cols-2">
          {lists.map((l) => (
            <section key={l.title} className={card}>
              <h2 className="flex items-center gap-2.5 text-xl">
                {l.icon} {l.title}
              </h2>
              <ul className="mt-3 divide-y divide-border">
                {l.items.map((x) => (
                  <li key={x.title} className="py-3 last:pb-0">
                    <p className="font-semibold">{x.title}</p>
                    <p className="mt-0.5 text-[0.95rem] text-muted-foreground">{x.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section className={card}>
          <h2 className="text-xl">{d.means}</h2>
          <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 leading-relaxed text-foreground/85">
            {d.meansItems.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>

        <section className={`${card} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
          <div className="max-w-xl">
            <h2 className="text-xl">{d.tell}</h2>
            <p className="mt-1 text-muted-foreground">{d.tellText}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href={href(lang, "/contact?topic=report")} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground">
              <MessageCircle className="size-4" /> {d.report}
            </Link>
            <Link href={href(lang, "/notices")} className="inline-flex h-11 items-center rounded-full border border-border px-5 font-semibold transition hover:bg-muted">
              {d.notices}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
