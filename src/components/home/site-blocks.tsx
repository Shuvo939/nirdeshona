import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Eye, MessageCircleQuestion, MessageSquare } from "@/components/icons";

import { CircularCard, type CardCircular } from "@/components/circulars/circular-card";
import { articleHref } from "@/components/content/article-card";
import { SectionHead } from "@/components/home/section-head";
import { TOOL_CATALOG } from "@/components/tools/catalog";
import Link from "@/components/ui/link";
import { faq } from "@/content/pages";
import type { FeedItem } from "@/lib/blog/feed";
import type { ThreadCard } from "@/lib/forum";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

/*
 * Homepage sections that show other parts of the site: open circulars, the community,
 * the free tools and the FAQ. A section with nothing to show renders nothing.
 */

const wrap = "mx-auto mt-12 max-w-6xl px-4 sm:mt-20";

export function CircularsSection({ rows, today, locale }: { rows: CardCircular[]; today: string; locale: Locale }) {
  if (!rows.length) return null;
  const t = getDict(locale);
  return (
    <section className={wrap}>
      <SectionHead title={t.home.circularsTitle} text={t.home.circularsText} action={{ href: href(locale, "/circulars"), label: t.home.allCirculars }} />
      <div className="nd-rail grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((c) => (
          <CircularCard key={c.slug} c={c} today={today} lang={locale} L={t.circulars} />
        ))}
      </div>
    </section>
  );
}

export function CommunitySection({ questions, posts, locale }: { questions: ThreadCard[]; posts: FeedItem[]; locale: Locale }) {
  if (!questions.length && !posts.length) return null;
  const t = getDict(locale);
  const H = t.home;
  const both = questions.length > 0 && posts.length > 0;
  return (
    <section className={wrap}>
      <SectionHead title={H.communityTitle} text={H.communityText} action={{ href: href(locale, "/community/questions/ask"), label: H.askQuestion }} />
      <div className={cn("grid gap-5", both && "lg:grid-cols-[1.25fr_1fr]")}>
        {questions.length > 0 && (
          <Panel icon={<MessageCircleQuestion className="size-5" />} tint="tint-violet" title={H.recentQuestions} more={{ href: href(locale, "/community/questions"), label: H.allQuestions }}>
            {questions.map((q) => (
              <li key={q.id}>
                <Link href={href(locale, `/community/questions/${q.id}`)} className="group flex items-start gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-medium group-hover:text-primary">{q.title ?? q.excerpt}</span>
                    {q.tags.length > 0 && <span className="mt-1 block truncate text-xs text-muted-foreground">{q.tags.slice(0, 3).map((x) => `#${x}`).join("  ")}</span>}
                  </span>
                  <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", q.solved ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>
                    {q.solved ? <CheckCircle2 className="size-3.5" aria-label={H.solved} /> : <MessageSquare className="size-3.5" aria-hidden />}
                    {formatNumber(q.answerCount, locale)}
                  </span>
                </Link>
              </li>
            ))}
          </Panel>
        )}
        {posts.length > 0 && (
          <Panel icon={<BookOpen className="size-5" />} tint="tint-amber" title={H.popularBlog} more={{ href: href(locale, "/blog"), label: H.allBlog }}>
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={articleHref(locale, p)} className="group block py-3">
                  <span className="line-clamp-2 font-medium group-hover:text-primary">{p.title}</span>
                  <span className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    {p.authorName && <span className="truncate">{p.authorName}</span>}
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <Eye className="size-3.5" aria-hidden /> {formatNumber(p.views, locale)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </Panel>
        )}
      </div>
    </section>
  );
}

function Panel({ icon, tint, title, more, children }: { icon: React.ReactNode; tint: string; title: string; more: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h3 className="mb-1 flex items-center gap-3 font-display text-xl text-brand-deep">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl", tint)}>{icon}</span>
        {title}
      </h3>
      <ul className="flex flex-1 flex-col divide-y divide-border">{children}</ul>
      <Link href={more.href} className="mt-3 inline-flex min-h-10 w-fit items-center gap-1.5 text-sm font-semibold text-primary">
        {more.label} <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

const TOOL_TINTS = ["tint-blue", "tint-green", "tint-violet", "tint-amber", "tint-teal", "tint-rose"];

export function ToolsSection({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  return (
    <section className={wrap}>
      <SectionHead title={t.home.toolsTitle} text={t.home.toolsText} action={{ href: href(locale, "/tools"), label: t.home.allTools }} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TOOL_CATALOG.slice(0, 8).map((x, i) => {
          const I = x.icon;
          return (
            <Link
              key={x.slug}
              href={href(locale, `/tools/${x.slug}`)}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-hover sm:p-4"
            >
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl transition group-hover:scale-105", TOOL_TINTS[i % TOOL_TINTS.length])}>
                <I className="size-5" />
              </span>
              <span className="line-clamp-2 min-w-0 text-sm font-semibold leading-snug">{t.tools[x.key].short}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function FaqSection({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const items = faq[locale].groups.flatMap((g) => g.items).slice(0, 5);
  if (!items.length) return null;
  return (
    <section className={wrap}>
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
        <div>
          <h2 className="font-display text-[1.65rem] leading-tight text-brand-deep sm:text-3xl">{t.home.faqTitle}</h2>
          <p className="mt-1.5 text-muted-foreground">{t.home.faqText}</p>
          <Link href={href(locale, "/faq")} className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-primary shadow-soft transition hover:shadow-hover">
            {t.home.allFaq} <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="flex flex-col gap-2.5">
          {items.map((i) => (
            <details key={i.q} className="group rounded-2xl border border-border bg-card shadow-soft open:border-primary/30">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                {i.q}
                <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180 group-open:text-primary" />
              </summary>
              <p className="px-5 pb-5 leading-relaxed text-muted-foreground">{i.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
