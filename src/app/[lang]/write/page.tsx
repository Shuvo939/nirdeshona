import type { Metadata } from "next";
import { Clock, Eye, FilePen, Plus } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { ApplyForm } from "@/components/blog/apply-form";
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
export default async function WritePage({ params }: PageProps<"/[lang]/write">) {
  const { lang } = await params;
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
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-12">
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
  return (
    <>
      <PageHero title={B.myWriting} text={B.hubText} crumbs={crumbs}>
        <Link href={href(lang, "/write/new")} className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
          <Plus className="size-4" /> {B.list.new}
        </Link>
      </PageHero>
      <div className="mx-auto max-w-4xl px-4 pb-12">
        {posts.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border p-10 text-center">
            <FilePen className="size-10 text-muted-foreground" aria-hidden />
            <p className="text-muted-foreground">{B.list.empty}</p>
            <Link href={href(lang, "/write/new")} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
              <Plus className="size-4" /> {B.list.new}
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {posts.map((p) => {
              const state = p.status === "draft" && p.reviewNote ? "returned" : p.status;
              const live = p.status === "published" ? href(p.locale, `/blog/${p.categorySlug ?? "general"}/${p.slug}`) : null;
              return (
                <li key={p.id} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:p-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", tone[state])}>{B.status[state as keyof typeof B.status]}</span>
                      {p.locale !== lang && <span className="rounded-full border border-border px-2 py-0.5 text-xs">{p.locale === "en" ? "English" : "বাংলা"}</span>}
                    </div>
                    <p className="mt-1.5 truncate font-semibold">{p.title}</p>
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
                      <Link href={live} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary">
                        {B.list.view}
                      </Link>
                    )}
                    {(p.status === "draft" || p.status === "review" || roleAtLeast(user.role, "editor")) && (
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
      </div>
    </>
  );
}
