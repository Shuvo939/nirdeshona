import type { Metadata } from "next";
import { ArrowRight, BookOpenText, ChevronDown, CircleHelp, Compass, Layers, Lightbulb, LifeBuoy, Mail, MessageCircle, Sparkles } from "@/components/icons";
import { notFound } from "next/navigation";

import { SathiFromQuery, SathiLink } from "@/components/dashboard/sathi-link";
import { DocsSearch } from "@/components/docs/docs-search";
import { helpSearchLabels, popularHelp } from "@/components/help/help-shell";
import Link from "@/components/ui/link";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { faq } from "@/content/pages";
import { HELP_TOPICS, publishedHelp, searchHelp } from "@/lib/help";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { AreaCard, AskDisha } from "@/components/layout/areas";
import { SideFooter } from "@/components/layout/side-footer";
import { SideRight } from "@/components/ui/side-shell";
import { areaText } from "@/lib/i18n/areas";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { TOPIC_ICON } from "../topic-icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/help">): Promise<Metadata> {
  const { lang } = await params;
  const H = getDict(isLocale(lang) ? lang : "bn").help;
  return { title: H.title, description: H.text, alternates: { canonical: `/${lang}/help`, languages: { bn: "/bn/help", en: "/en/help" } } };
}

/** Help centre home, built like the docs home: search, Disha, where to start, topics, FAQ and contact. */
export default async function HelpPage({ params, searchParams }: PageProps<"/[lang]/help">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const H = t.help;
  const S = H.shell;
  const F = faq[lang];
  const sp = await searchParams;
  // Old links with ?q= still show their results (the hero search is now the palette).
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 200) : "";
  const [all, hits, popular] = await Promise.all([
    publishedHelp(lang).catch(() => []),
    q ? searchHelp(lang, q, "search").catch(() => []) : Promise.resolve(null),
    popularHelp(lang),
  ]);
  const art = (slug: string) => href(lang, `/help/${slug}`);
  const topics = HELP_TOPICS.map((k) => ({ k, items: all.filter((a) => a.topic === k) })).filter((g) => g.items.length);
  const start = [...all].sort((a, b) => b.views - a.views).slice(0, 4);

  const contact = [
    { to: `${href(lang, "/contact")}?topic=support`, title: H.stillNeed, text: H.stillText },
    { to: `${href(lang, "/contact")}?topic=feature`, title: H.suggest, text: H.suggestText },
  ];
  const right = (
    <>
      <AskDisha locale={lang} text={areaText(lang).ask.info} />
      <AreaCard title={S.contact}>
        <ul className="flex flex-col">
          {contact.map((c) => (
            <li key={c.to}>
              <Link href={c.to} className="-mx-2 block rounded-xl px-2 py-2 transition hover:bg-muted">
                <span className="block text-sm font-semibold">{c.title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{c.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </AreaCard>
    </>
  );

  return (
    <SideRight right={right} label={S.contact} footer={<SideFooter locale={lang} kind="help" />}>
      <div data-area-col className="min-w-0">
      <PageHero title={H.title} text={H.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: H.title }]} innerClassName="max-w-5xl">
        <DocsSearch locale={lang} labels={helpSearchLabels(lang)} popular={popular} variant="hero" source="help" />
        <HeroStats
          items={[
            { icon: <Layers className="size-4" />, label: `${formatNumber(topics.length, lang)} ${S.statTopics}` },
            { icon: <BookOpenText className="size-4" />, label: `${formatNumber(all.length, lang)} ${S.statArticles}` },
            { icon: <CircleHelp className="size-4" />, label: `${formatNumber(F.groups.reduce((n, g) => n + g.items.length, 0), lang)} ${F.title}` },
          ]}
        />
      </PageHero>
      <SathiFromQuery />

      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-12 pt-2 sm:gap-10">
        {hits && (
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <h2 className="text-lg font-bold">
                {hits.length ? H.results.replace("{q}", q).replace("{n}", formatNumber(hits.length, lang)) : H.noResults.replace("{q}", q)}
              </h2>
              <Link href={href(lang, "/help")} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
                {H.clear}
              </Link>
            </div>
            <ul className="flex flex-col gap-2.5">
              {hits.map((a) => (
                <li key={a.id}>
                  <Link href={art(a.slug)} className="block rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                    <span className="block font-semibold">{a.title}</span>
                    {a.summary && <span className="mt-1 block text-sm text-muted-foreground">{a.summary}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Disha first: the quickest answer, opened as a chat popup right here. */}
        <SathiLink className="xl:hidden flex w-full items-center gap-3 rounded-3xl bg-card p-4 text-left shadow-soft transition hover:shadow-hover sm:p-5">
          <span aria-hidden className="relative grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <MessageCircle className="size-5" />
            <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-card bg-success" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold leading-tight">{H.agent.askCta}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{H.agent.askText}</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </SathiLink>

        {start.length > 0 && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 px-1 text-lg font-bold">
              <Sparkles className="size-5 text-accent" /> {H.popular}
            </h2>
            <ol className="flex flex-col gap-2 sm:grid sm:grid-cols-2 sm:gap-3 2xl:grid-cols-4">
              {start.map((a, i) => (
                <li key={a.id}>
                  <Link href={art(a.slug)} className="group flex h-full items-start gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-hover sm:flex-col sm:gap-0">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{formatNumber(i + 1, lang)}</span>
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug sm:mt-3">{a.title}</span>
                      {a.summary && <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.summary}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section>
          <h2 className="mb-3 px-1 text-lg font-bold">{S.allTopics}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {topics.map(({ k, items }) => {
              const T = TOPIC_ICON[k] ?? TOPIC_ICON.start!;
              return (
                <li key={k} id={k} className="flex scroll-mt-24 flex-col rounded-3xl bg-card p-5 shadow-soft">
                  <div className="flex items-start gap-3">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${T.tint}`}>
                      <T.icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-bold leading-tight">{H.topics[k]}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{S.articles.replace("{n}", formatNumber(items.length, lang))}</span>
                    </span>
                  </div>
                  <ul className="mt-4 flex flex-col border-t border-border pt-3">
                    {items.map((a) => (
                      <li key={a.id}>
                        <Link href={art(a.slug)} className="flex items-center gap-2 rounded-lg py-1.5 text-sm font-medium text-foreground/85 transition hover:text-foreground">
                          <BookOpenText className="size-3.5 shrink-0 text-muted-foreground" /> <span className="truncate">{a.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="faq" className="scroll-mt-24">
          <h2 className="mb-3 flex items-center gap-2 px-1 text-lg font-bold">
            <CircleHelp className="size-5" /> {F.title}
          </h2>
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {F.groups.map((g) => (
              <section key={g.title} className="rounded-3xl bg-card p-2 shadow-soft">
                <h3 className="px-3 pb-1 pt-3 font-bold">{g.title}</h3>
                {g.items.map((i) => (
                  <details key={i.q} className="group border-t border-border first-of-type:border-0">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-3 py-3 font-semibold transition hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
                      {i.q}
                      <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                    </summary>
                    <p className="px-3 pb-4 leading-relaxed text-muted-foreground">{i.a}</p>
                  </details>
                ))}
              </section>
            ))}
          </div>
        </section>

        <section id="contact" className="scroll-mt-24 xl:hidden">
          <h2 className="mb-3 flex items-center gap-2 px-1 text-lg font-bold">
            <Mail className="size-5" /> {S.contact}
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Link href={`${href(lang, "/contact")}?topic=support`} className="flex items-start gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
              <LifeBuoy className="mt-0.5 size-5 shrink-0" />
              <span>
                <span className="block font-semibold">{H.stillNeed}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{H.stillText}</span>
              </span>
            </Link>
            <Link href={`${href(lang, "/contact")}?topic=feature`} className="flex items-start gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
              <Lightbulb className="mt-0.5 size-5 shrink-0 text-warning" />
              <span>
                <span className="block font-semibold">{H.suggest}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{H.suggestText}</span>
              </span>
            </Link>
            <Link href={`${href(lang, "/")}?tour`} className="member-only flex items-start gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
              <Compass className="mt-0.5 size-5 shrink-0 text-primary" />
              <span>
                <span className="block font-semibold">{t.tour.restart}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{t.tour.restartText}</span>
              </span>
            </Link>
          </div>
        </section>
      </div>
      </div>
    </SideRight>
  );
}
