import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PostEditor } from "@/components/blog/post-editor";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { writerPage } from "@/lib/blog/page";
import { getBlogPost } from "@/lib/blog/queries";
import { canEditPost } from "@/lib/blog/rules";
import { roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function EditPost({ params }: PageProps<"/[lang]/dashboard/studio/writing/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { user, writer, categories, canPublish } = await writerPage(lang, `/${lang}/dashboard/studio/writing/${id}`);
  const row = await getBlogPost(id);
  // Someone else's post looks like a missing one (staff may open any).
  if (!row || (row.article.authorId !== user.id && !roleAtLeast(user.role, "editor"))) notFound();
  const a = row.article;
  const t = getDict(lang);
  const crumbs = [{ label: t.nav.home, href: href(lang, "/") }, { label: t.blog.myWriting, href: href(lang, "/dashboard/studio/writing") }, { label: a.title }];

  if (!canEditPost(writer, { authorId: a.authorId, status: a.status })) {
    const live = a.status === "published" ? href(a.locale, `/blog/${row.categorySlug ?? "general"}/${a.slug}`) : null;
    return (
      <>
        <PageHero compact title={a.title} crumbs={crumbs} />
        <div className="mx-auto flex max-w-3xl flex-col items-start gap-4 px-4 pb-6">
          <p className="rounded-2xl bg-secondary p-4 text-sm">{t.blog.editor.locked}</p>
          <div className="flex flex-wrap gap-2">
            {live && (
              <Link href={live} className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
                {t.blog.list.view}
              </Link>
            )}
            <Link href={href(lang, "/dashboard/studio/writing")} className="rounded-full border border-border px-5 py-2.5 font-semibold">
              {t.blog.editor.back}
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHero compact title={t.blog.editor.editTitle} crumbs={crumbs} />
      <div className="mx-auto max-w-6xl px-4 pb-6">
        <PostEditor
          post={{
            id: a.id,
            title: a.title,
            excerpt: a.excerpt,
            body: a.body,
            categoryId: a.categoryId,
            locale: a.locale,
            coverKey: a.coverKey,
            seoTitle: a.seoTitle,
            seoDescription: a.seoDescription,
            sourceName: a.sourceName,
            sourceUrl: a.sourceUrl,
            status: a.status,
            reviewNote: a.reviewNote,
            updatedAt: a.updatedAt.toISOString(),
          }}
          categories={categories}
          uiLocale={lang}
          base={href(lang, "/dashboard/studio/writing")}
          canPublish={canPublish}
          t={t.blog}
        />
      </div>
    </>
  );
}
