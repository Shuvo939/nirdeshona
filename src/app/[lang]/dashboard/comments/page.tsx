import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { EmptyBox } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { myRecentComments } from "@/lib/community/comments";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyCommentsPage({ params }: PageProps<"/[lang]/dashboard/comments">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/comments`);
  const t = getDict(lang);
  const items = await myRecentComments(user.id, lang, 100).catch(() => []);
  return (
    <>
      <PageHero title={t.dashboard.myComments} text={t.dashboard.pages.commentsText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.comments }]} />
      <div className="mx-auto max-w-3xl px-4 pb-6">
        {items.length === 0 ? (
          <EmptyBox>{t.dashboard.noComments}</EmptyBox>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
            {items.map((c) => (
              <li key={c.id}>
                <Link href={c.where ? href(lang, c.where.path) : "#"} className="block px-4 py-3.5 transition hover:bg-muted">
                  <span className="line-clamp-3 whitespace-pre-line text-[15px]">{c.body}</span>
                  <span className="mt-1 block truncate text-xs text-muted-foreground">
                    {c.where?.title ?? "—"} · {formatDate(c.createdAt, lang, true)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
