import { CalendarDays, CheckCircle2, List } from "lucide-react";

import { PageHero } from "@/components/ui/page-hero";
import type { PolicyDoc } from "@/content/pages";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

/** Policy layout: summary card, table of contents, numbered section cards. */
export function PolicyPage({ doc, locale }: { doc: PolicyDoc; locale: Locale }) {
  const t = getDict(locale);
  return (
    <>
      <PageHero title={doc.title} text={doc.intro} crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: doc.title }]}>
        <p className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="size-4" /> {t.article.updated}: {formatDate(doc.updated, locale)}
        </p>
      </PageHero>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="lg:order-none">
          <nav aria-label={t.ui.toc} className="rounded-3xl border border-border bg-card p-5 shadow-soft lg:sticky lg:top-24">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-deep">
              <List className="size-4 text-primary" /> {t.ui.toc}
            </p>
            <ol className="flex flex-col gap-1">
              {doc.sections.map((s, i) => (
                <li key={s.title}>
                  <a href={`#s${i + 1}`} className="flex gap-2 rounded-xl px-2 py-1.5 text-[0.93rem] text-muted-foreground hover:bg-muted hover:text-primary">
                    <span className="w-5 shrink-0 text-right font-semibold text-primary/70">{formatNumber(i + 1, locale)}.</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="rounded-3xl border border-primary/20 bg-secondary/60 p-5 sm:p-6">
            <ul className="flex flex-col gap-2.5">
              {doc.summary.map((s) => (
                <li key={s} className="flex gap-3">
                  <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
          {doc.sections.map((s, i) => (
            <section key={s.title} id={`s${i + 1}`} className="scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
              <h2 className="flex items-center gap-3 text-xl font-bold text-brand-deep">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-sm text-primary-foreground">{formatNumber(i + 1, locale)}</span>
                {s.title}
              </h2>
              <div className="mt-4 flex flex-col gap-3 leading-relaxed text-foreground/85">
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
