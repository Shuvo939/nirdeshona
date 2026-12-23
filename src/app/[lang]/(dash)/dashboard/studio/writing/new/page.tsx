import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PostEditor } from "@/components/blog/post-editor";
import { PageHero } from "@/components/ui/page-hero";
import { writerPage } from "@/lib/blog/page";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function NewPost({ params }: PageProps<"/[lang]/dashboard/studio/writing/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { categories, canPublish } = await writerPage(lang, `/${lang}/dashboard/studio/writing/new`);
  const t = getDict(lang);
  return (
    <>
      <PageHero compact title={t.blog.editor.newTitle} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.blog.myWriting, href: href(lang, "/dashboard/studio/writing") }, { label: t.blog.editor.newTitle }]} />
      <div className="mx-auto max-w-6xl px-4 pb-6">
        <PostEditor post={null} categories={categories} uiLocale={lang} base={href(lang, "/dashboard/studio/writing")} canPublish={canPublish} t={t.blog} />
      </div>
    </>
  );
}
