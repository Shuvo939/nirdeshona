import { notFound, redirect } from "next/navigation";

import { qs, sp } from "@/lib/admin/params";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Blog posts" };

/** Every article is a blog post now: the list lives in Admin → Blog posts (the editor stays at /articles/<id>). */
export default async function ArticlesMoved({ params, searchParams }: PageProps<"/[lang]/admin/articles">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const s = await searchParams;
  const status = sp(s, "status");
  redirect(qs(`/${lang}/admin/blog`, { tab: status && status !== "review" ? status : undefined, q: sp(s, "q"), locale: sp(s, "locale") }));
}
