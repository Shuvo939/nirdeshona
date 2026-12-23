import type { Metadata } from "next";
import { BookOpenCheck, Clock, Eye, FilePen, Files, Hourglass, Lightbulb, PenLine, Plus, Send } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { StatCard } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import Link from "@/components/ui/link";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { getWriter, myPosts } from "@/lib/blog/queries";
import { canWrite } from "@/lib/blog/rules";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const tone: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  returned: "bg-warning-soft text-warning",
  review: "bg-secondary text-primary",
  published: "bg-success-soft text-success",
  archived: "bg-muted text-muted-foreground",
};

/** /write — the blog team's posts; everyone else is pointed to the feed. */
export default async function WritePage({ params, searchParams }: PageProps<"/[lang]/write">) {
  const { lang } = await params;
  const sp = await searchParams;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/write`);
  // Staff who haven't entered their sign-in code yet finish that first (they publish directly).
  if (user.needsCode && roleAtLeast(user.actualRole, "editor")) redirect(`/${lang}/verify-login?next=${encodeURIComponent(`/${lang}/write`)}`);
  const t = getDict(lang);
  const B = t.blog;
  const writer = await getWriter(user.id);
  const isWriter = canWrite({ role: user.role, writerSince: writer?.writerSince ?? null });
  const crumbs = [{ label: t.nav.home, href: href(lang, "/") }, { label: B.myWriting }];

  // The blog is written by the team (and members an admin made writers); members post in the feed.
  if (!isWriter) {
    const F = t.feed;
    return (
      <>
        <PageHero title={F.blogClosedTitle} text={F.blogClosedText} crumbs={crumbs} />
        <div className="mx-auto max-w-3xl px-4 pb-6">
          <Link href={href(lang, "/community")} className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 font-semibold text-background">
            <Plus className="size-4" /> {F.toFeed}
          </Link>
        </div>
      </>
    );
  }

  const posts = await myPosts(user.id);
  const stateOf = (p: (typeof posts)[number]) => (p.status === "draft" && p.reviewNote ? "returned" : p.status);
  const TABS = ["all", "draft", "review", "published"] as const;
  const tab = TABS.find((x) => x === sp.tab) ?? "all";
  const inTab = (p: (typeof posts)[number]) => tab === "all" || (tab === "draft" ? p.status === "draft" : p.status === tab);
  const shown = posts.filter(inTab);
  const count = (k: (typeof TABS)[number]) => posts.filter((p) => k === "all" || (k === "draft" ? p.status === "draft" : p.status === k)).length;
  const views = posts.reduce((n, p) => n + (p.status === "published" ? p.views : 0), 0);
  const newBtn = (
    <Link href={href(lang, "/write/new")} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
      <Plus className="size-4" /> {B.list.new}
    </Link>
  );
  return (
    <>
      <PageHero title={B.myWriting} text={B.hubText} crumbs={crumbs}>
        <div className="mt-5">{newBtn}</div>
      </PageHero>
      <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard icon={<Files className="size-5" />} label={B.list.total} value={formatNumber(posts.length, lang)} tint="tint-blue" />
            <StatCard icon={<BookOpenCheck className="size-5" />} label={B.status.published} value={formatNumber(count("published"), lang)} tint="tint-green" />
            <StatCard icon={<Hourglass className="size-5" />} label={B.status.review} value={formatNumber(count("review"), lang)} tint="tint-amber" />
            <StatCard icon={<Eye className="size-5" />} label={B.list.totalViews} value={formatNumber(views, lang)} tint="tint-violet" />
          </div>

          {posts.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl bg-card p-10 text-center shadow-soft">
              <span className="tint-blue grid size-14 place-items-center rounded-2xl">
                <FilePen className="size-7" aria-hidden />
              </span>
              <p className="text-muted-foreground">{B.list.empty}</p>
              {newBtn}
            </div>
          ) : (
            <section className="overflow-hidden rounded-3xl bg-card shadow-soft max-sm:-mx-4 max-sm:rounded-none">
              {/* Tabs as an underlined row (LinkedIn), counts beside each. */}
              <nav className="no-scrollbar flex gap-5 overflow-x-auto border-b border-border px-4" aria-label={B.myWriting}>
                {TABS.map((k) => (
                  <Link
                    key={k}
                    href={href(lang, k === "all" ? "/write" : `/write?tab=${k}`)}
                    aria-current={tab === k ? "page" : undefined}
                    className={cn("-mb-px inline-flex h-12 shrink-0 items-center gap-1.5 border-b-2 text-[15px] font-semibold transition", tab === k ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
                  >
                    {k === "all" ? B.list.all : B.status[k]}
                    <span className="rounded-full bg-muted px-1.5 text-xs font-medium tabular-nums">{formatNumber(count(k), lang)}</span>
                  </Link>
                ))}
              </nav>
              {shown.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-muted-foreground">{B.list.none}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {shown.map((p) => {
                    const state = stateOf(p);
                    const live = p.status === "published" ? href(p.locale, `/blog/${p.categorySlug ?? "general"}/${p.slug}`) : null;
                    const editable = p.status === "draft" || p.status === "review" || roleAtLeast(user.role, "editor");
                    const to = editable ? href(lang, `/write/${p.id}`) : (live ?? href(lang, "/write"));
                    const cover = publicUrl(p.coverKey);
                    const cat = lang === "en" ? p.categoryEn : p.categoryBn;
                    const dot = state === "published" ? "bg-success" : state === "review" ? "bg-warning" : state === "returned" ? "bg-danger" : "bg-muted-foreground";
                    return (
                      <li key={p.id} className="group relative flex gap-3.5 px-4 py-4 transition hover:bg-muted/40">
                        {/* The whole card opens the post; the small buttons sit above this link. */}
                        <Link href={to} aria-label={p.title} className="absolute inset-0" />
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold", tone[state])}>
                              <span className={cn("size-1.5 rounded-full", dot)} aria-hidden /> {B.status[state as keyof typeof B.status]}
                            </span>
                            {cat && <span className="font-medium text-foreground/70">{cat}</span>}
                            {p.locale !== lang && <span className="rounded-full bg-muted px-2 py-0.5">{p.locale === "en" ? "English" : "বাংলা"}</span>}
                          </p>
                          <h3 className="mt-1.5 line-clamp-2 text-[16px] font-bold leading-snug group-hover:underline sm:text-[17px]">{p.title || B.editor.newTitle}</h3>
                          {p.excerpt && <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{p.excerpt}</p>}
                          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3.5" /> {formatDate(p.updatedAt, lang)}
                            </span>
                            {p.status === "published" && (
                              <span className="inline-flex items-center gap-1">
                                <Eye className="size-3.5" /> {formatNumber(p.views, lang)}
                              </span>
                            )}
                            {!!p.readingMinutes && <span>{formatNumber(p.readingMinutes, lang)} {t.section.minutes}</span>}
                          </p>
                          {state === "returned" && p.reviewNote && <p className="mt-2 line-clamp-2 rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger">{p.reviewNote}</p>}
                        </div>
                        <div className="relative flex shrink-0 flex-col items-end justify-between gap-2">
                          {cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={cover} alt="" loading="lazy" className="size-20 rounded-xl object-cover sm:h-20 sm:w-28" />
                          ) : (
                            <span aria-hidden className={cn("grid size-20 place-items-center rounded-xl sm:h-20 sm:w-28", state === "published" ? "tint-green" : state === "review" ? "tint-amber" : "tint-blue")}>
                              {state === "published" ? <BookOpenCheck className="size-6" /> : state === "review" ? <Send className="size-6" /> : <FilePen className="size-6" />}
                            </span>
                          )}
                          <div className="relative z-10 flex gap-1">
                            {live && (
                              <Link href={live} aria-label={B.list.view} title={B.list.view} className="grid size-9 place-items-center rounded-full bg-muted hover:bg-foreground/10">
                                <Eye className="size-4" />
                              </Link>
                            )}
                            {editable && (
                              <Link href={href(lang, `/write/${p.id}`)} aria-label={B.list.open} title={B.list.open} className="grid size-9 place-items-center rounded-full bg-muted hover:bg-foreground/10">
                                <PenLine className="size-4" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <span className="tint-amber grid size-8 place-items-center rounded-xl">
                <Lightbulb className="size-4" />
              </span>
              {B.list.tipsTitle}
            </h2>
            <ul className="mt-3 flex flex-col gap-2.5 text-sm text-muted-foreground">
              {B.list.tips.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/40" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
