import type { Metadata } from "next";
import { BookOpenCheck, Clock, Eye, FilePen, Files, Hourglass, Lightbulb, Plus, Send } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { ApplyForm } from "@/components/blog/apply-form";
import { StatCard } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import Link from "@/components/ui/link";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { blogSection, getWriter, latestApplication, myPosts } from "@/lib/blog/queries";
import { canWrite } from "@/lib/blog/rules";
import { formatDate, formatNumber, isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const tone: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  returned: "bg-warning-soft text-warning",
  review: "bg-secondary text-primary",
  published: "bg-success-soft text-success",
  archived: "bg-muted text-muted-foreground",
};

/** /write — members apply here; approved writers see their posts and start new ones. */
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

  if (!isWriter) {
    const [latest, blog] = await Promise.all([latestApplication(user.id), blogSection()]);
    const topics = (blog?.categories ?? []).filter((c) => !c.parentId).map((c) => ({ slug: c.slug, name: pick(c, "name", lang) }));
    return (
      <>
        <PageHero title={B.hubTitle} text={B.hubText} crumbs={crumbs} />
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-6">
          <ol className="grid gap-3 sm:grid-cols-2">
            {B.steps.map((s, i) => (
              <li key={s.t} className="flex gap-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{formatNumber(i + 1, lang)}</span>
                <span>
                  <span className="block font-semibold">{s.t}</span>
                  <span className="text-sm text-muted-foreground">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>

          {latest?.status === "pending" ? (
            <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
              <h2 className="text-xl text-brand-deep">{B.apply.pending}</h2>
              <p className="mt-2 text-muted-foreground">{B.apply.pendingText}</p>
              <p className="mt-3 text-sm text-muted-foreground">
                {B.apply.sentOn}: {formatDate(latest.createdAt, lang)}
              </p>
            </section>
          ) : (
            <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
              {latest?.status === "rejected" && (
                <div className="mb-5 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm">
                  <p className="font-semibold">{B.apply.rejected}</p>
                  <p className="mt-1">{B.apply.rejectedText}</p>
                  {latest.note && (
                    <p className="mt-2 whitespace-pre-wrap">
                      <span className="font-semibold">{B.apply.editorNote}:</span> {latest.note}
                    </p>
                  )}
                </div>
              )}
              <h2 className="mb-4 text-xl text-brand-deep">{B.apply.title}</h2>
              <ApplyForm topics={topics} t={B} />
            </section>
          )}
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
            <section className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
              <nav className="flex gap-1 overflow-x-auto rounded-full bg-muted p-1" aria-label={B.myWriting}>
                {TABS.map((k) => (
                  <Link
                    key={k}
                    href={href(lang, k === "all" ? "/write" : `/write?tab=${k}`)}
                    aria-current={tab === k ? "page" : undefined}
                    className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition", tab === k ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
                  >
                    {k === "all" ? B.list.all : B.status[k]}
                    <span className="text-xs font-normal tabular-nums opacity-70">{formatNumber(count(k), lang)}</span>
                  </Link>
                ))}
              </nav>
              {shown.length === 0 ? (
                <p className="px-2 py-10 text-center text-sm text-muted-foreground">{B.list.none}</p>
              ) : (
                <ul className="mt-2 flex flex-col">
                  {shown.map((p) => {
                    const state = stateOf(p);
                    const live = p.status === "published" ? href(p.locale, `/blog/${p.categorySlug ?? "general"}/${p.slug}`) : null;
                    const editable = p.status === "draft" || p.status === "review" || roleAtLeast(user.role, "editor");
                    return (
                      <li key={p.id} className="flex flex-col gap-3 rounded-2xl p-3 transition hover:bg-muted/50 sm:flex-row sm:items-center">
                        <span className={cn("hidden size-11 shrink-0 place-items-center rounded-2xl sm:grid", state === "published" ? "tint-green" : state === "review" ? "tint-amber" : state === "returned" ? "tint-rose" : "tint-blue")}>
                          {state === "published" ? <BookOpenCheck className="size-5" /> : state === "review" ? <Send className="size-5" /> : <FilePen className="size-5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", tone[state])}>{B.status[state as keyof typeof B.status]}</span>
                            {p.locale !== lang && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{p.locale === "en" ? "English" : "বাংলা"}</span>}
                          </div>
                          {editable ? (
                            <Link href={href(lang, `/write/${p.id}`)} className="mt-1.5 block truncate font-semibold hover:underline">
                              {p.title}
                            </Link>
                          ) : (
                            <p className="mt-1.5 truncate font-semibold">{p.title}</p>
                          )}
                          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3.5" /> {B.list.updated}: {formatDate(p.updatedAt, lang)}
                            </span>
                            {p.status === "published" && (
                              <span className="inline-flex items-center gap-1">
                                <Eye className="size-3.5" /> {formatNumber(p.views, lang)} {B.list.views}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          {live && (
                            <Link href={live} className="rounded-full bg-muted px-4 py-2 text-sm font-semibold hover:bg-muted/70">
                              {B.list.view}
                            </Link>
                          )}
                          {editable && (
                            <Link href={href(lang, `/write/${p.id}`)} className="rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background">
                              {B.list.open}
                            </Link>
                          )}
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
