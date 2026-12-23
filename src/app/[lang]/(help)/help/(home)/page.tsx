import type { Metadata } from "next";
import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Compass,
  House,
  LayoutGrid,
  Lightbulb,
  LifeBuoy,
  Mail,
  MessageCircle,
  MessageCircleQuestion,
  Search,
} from "lucide-react";

import { HelpTabs } from "@/components/help/help-tabs";
import { faq } from "@/content/pages";
import { notFound } from "next/navigation";

import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { HELP_TOPICS, publishedHelp, searchHelp } from "@/lib/help";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { TOPIC_ICON } from "../topic-icons";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/help">): Promise<Metadata> {
  const { lang } = await params;
  const H = getDict(isLocale(lang) ? lang : "bn").help;
  return {
    title: H.title,
    description: H.text,
    alternates: { canonical: `/${lang}/help` },
  };
}

/** Help centre: search, the assistant, articles by topic, the most read, and ways to reach us. */
export default async function HelpPage({
  params,
  searchParams,
}: PageProps<"/[lang]/help">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const H = t.help;
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 200) : "";
  const [all, hits] = await Promise.all([
    publishedHelp(lang).catch(() => []),
    q ? searchHelp(lang, q, "search").catch(() => []) : Promise.resolve(null),
  ]);
  const popular = [...all].sort((a, b) => b.views - a.views).slice(0, 5);
  const byTopic = HELP_TOPICS.map((k) => ({
    k,
    items: all.filter((a) => a.topic === k),
  })).filter((g) => g.items.length);
  const art = (slug: string) => href(lang, `/help/${slug}`);
  const A = H.agent;
  const S = H.shell;
  const F = faq[lang];
  const quick =
    lang === "bn"
      ? ["পাসওয়ার্ড ভুলে গেছি", "প্রো প্ল্যানের দাম কত?", "সার্টিফিকেট কীভাবে পাব?"]
      : [
          "I forgot my password",
          "How much is Pro?",
          "How do I get a certificate?",
        ];

  return (
    <>
      <PageHero
        title={H.title}
        text={H.text}
        crumbs={[
          { label: t.nav.home, href: href(lang, "/") },
          { label: H.title },
        ]}
      >
        <form
          action={href(lang, "/help")}
          className="search-field mt-6 flex max-w-xl items-center gap-2 bg-card p-1.5 pl-4"
        >
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            name="q"
            defaultValue={q}
            placeholder={H.searchPh}
            aria-label={H.searchPh}
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            {H.search}
          </button>
        </form>
      </PageHero>

      <div className="mx-auto max-w-4xl px-4 pb-8">
        <HelpTabs
          tabs={[
            {
              key: "home",
              label: S.home,
              icon: <House className="size-4" />,
              body: (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
                  <div className="flex min-w-0 flex-col gap-4">
                    {hits && (
                      <section>
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                          <h2 className="text-lg font-bold">
                            {hits.length
                              ? H.results
                                  .replace("{q}", q)
                                  .replace(
                                    "{n}",
                                    formatNumber(hits.length, lang),
                                  )
                              : H.noResults.replace("{q}", q)}
                          </h2>
                          <Link
                            href={href(lang, "/help")}
                            className="text-sm font-semibold text-muted-foreground hover:text-foreground"
                          >
                            {H.clear}
                          </Link>
                        </div>
                        <ul className="flex flex-col gap-2.5">
                          {hits.map((a) => (
                            <li key={a.id}>
                              <Link
                                href={art(a.slug)}
                                className="block rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover"
                              >
                                <span className="block font-semibold">
                                  {a.title}
                                </span>
                                {a.summary && (
                                  <span className="mt-1 block text-sm text-muted-foreground">
                                    {a.summary}
                                  </span>
                                )}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {popular.length > 0 && !hits && (
                      <section className="rounded-2xl bg-card p-4 shadow-soft">
                        <h2 className="mb-1 text-sm font-semibold">
                          {H.popular}
                        </h2>
                        <ol className="flex flex-col">
                          {popular.map((a, i) => (
                            <li key={a.id}>
                              <Link
                                href={art(a.slug)}
                                className="flex gap-3 rounded-xl p-2 text-sm font-medium leading-snug transition hover:bg-muted"
                              >
                                <span className="font-display text-muted-foreground/60">
                                  {formatNumber(i + 1, lang)}
                                </span>
                                {a.title}
                              </Link>
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}
                  </div>
                  <div className="flex flex-col gap-4">
                    <section className="rounded-3xl bg-card p-5 shadow-soft">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className="relative grid size-11 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
                        >
                          {A.name.slice(0, 1)}
                          <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-card bg-success" />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-bold leading-tight">
                            {A.name}
                          </span>
                          <span className="block text-xs text-success">
                            {A.status}
                          </span>
                        </span>
                      </div>
                      <p className="mt-3 text-sm text-muted-foreground">
                        {A.askText}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {quick.map((s) => (
                          <Link
                            key={s}
                            href={`${href(lang, "/help/ask")}?q=${encodeURIComponent(s)}`}
                            className="rounded-full border border-border px-3 py-1 text-xs font-medium transition hover:bg-muted"
                          >
                            {s}
                          </Link>
                        ))}
                      </div>
                      <Link
                        href={href(lang, "/help/ask")}
                        className="mt-4 flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                      >
                        <MessageCircle className="size-4" /> {A.askCta}
                      </Link>
                    </section>
                  </div>
                </div>
              ),
            },
            {
              key: "topics",
              label: S.topics,
              icon: <LayoutGrid className="size-4" />,
              body: (
                <div className="flex flex-col gap-6">
                  {byTopic.map(({ k, items }) => {
                    const T = TOPIC_ICON[k] ?? TOPIC_ICON.start;
                    return (
                      <section key={k} id={k} className="scroll-mt-24">
                        <h2 className="mb-3 flex items-center gap-2.5 px-1 text-lg font-bold">
                          <span
                            className={`grid size-8 place-items-center rounded-lg ${T.tint}`}
                          >
                            <T.icon className="size-4" />
                          </span>
                          {H.topics[k]}
                        </h2>
                        <ul className="overflow-hidden rounded-2xl bg-card shadow-soft">
                          {items.map((a, i) => (
                            <li
                              key={a.id}
                              className={i ? "border-t border-border" : ""}
                            >
                              <Link
                                href={art(a.slug)}
                                className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-muted/60"
                              >
                                <span className="min-w-0 flex-1">
                                  <span className="block font-semibold group-hover:text-primary">
                                    {a.title}
                                  </span>
                                  {a.summary && (
                                    <span className="mt-0.5 line-clamp-1 block text-sm text-muted-foreground">
                                      {a.summary}
                                    </span>
                                  )}
                                </span>
                                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              ),
            },
            {
              key: "faq",
              label: F.title,
              icon: <CircleHelp className="size-4" />,
              body: (
                <div className="flex flex-col gap-6">
                  {F.groups.map((g) => (
                    <section key={g.title}>
                      <h2 className="mb-3 px-1 text-lg font-bold">{g.title}</h2>
                      <div className="flex flex-col gap-2">
                        {g.items.map((i) => (
                          <details
                            key={i.q}
                            className="group rounded-2xl bg-card shadow-soft"
                          >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                              {i.q}
                              <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                            </summary>
                            <p className="px-5 pb-5 leading-relaxed text-muted-foreground">
                              {i.a}
                            </p>
                          </details>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ),
            },
            {
              key: "ask",
              label: S.ask,
              icon: <MessageCircleQuestion className="size-4" />,
              body: (
                <div className="max-w-xl">
                  <section className="rounded-3xl bg-card p-5 shadow-soft">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="relative grid size-11 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
                      >
                        {A.name.slice(0, 1)}
                        <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-card bg-success" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold leading-tight">
                          {A.name}
                        </span>
                        <span className="block text-xs text-success">
                          {A.status}
                        </span>
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">
                      {A.askText}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {quick.map((s) => (
                        <Link
                          key={s}
                          href={`${href(lang, "/help/ask")}?q=${encodeURIComponent(s)}`}
                          className="rounded-full border border-border px-3 py-1 text-xs font-medium transition hover:bg-muted"
                        >
                          {s}
                        </Link>
                      ))}
                    </div>
                    <Link
                      href={href(lang, "/help/ask")}
                      className="mt-4 flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                    >
                      <MessageCircle className="size-4" /> {A.askCta}
                    </Link>
                  </section>
                </div>
              ),
            },
            {
              key: "contact",
              label: S.contact,
              icon: <Mail className="size-4" />,
              body: (
                <div className="grid gap-3 sm:grid-cols-2 ">
                  <Link
                    href={`${href(lang, "/contact")}?topic=support`}
                    className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover"
                  >
                    <LifeBuoy className="mt-0.5 size-5 shrink-0" />
                    <span>
                      <span className="block font-semibold">{H.stillNeed}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {H.stillText}
                      </span>
                    </span>
                  </Link>
                  <Link
                    href={`${href(lang, "/contact")}?topic=feature`}
                    className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover"
                  >
                    <Lightbulb className="mt-0.5 size-5 shrink-0 text-warning" />
                    <span>
                      <span className="block font-semibold">{H.suggest}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {H.suggestText}
                      </span>
                    </span>
                  </Link>
                  <Link
                    href={`${href(lang, "/")}?tour`}
                    className="member-only flex items-start gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover"
                  >
                    <Compass className="mt-0.5 size-5 shrink-0 text-primary" />
                    <span>
                      <span className="block font-semibold">
                        {t.tour.restart}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {t.tour.restartText}
                      </span>
                    </span>
                  </Link>
                </div>
              ),
            },
          ]}
        />
      </div>
    </>
  );
}
