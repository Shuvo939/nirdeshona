import type { Metadata } from "next";
import { ArrowLeft, ExternalLink, Paperclip, Pin } from "@/components/icons";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { kindOf, KIND_TONE } from "@/components/notices/kind";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getNotice } from "@/lib/notices";
import { publicUrl } from "@/lib/storage/url";
import { cn, href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/notices/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const n = await getNotice(slug, false).catch(() => null);
  if (!n) return {};
  const title = lang === "en" && n.titleEn ? n.titleEn : n.titleBn;
  const body = (lang === "en" && n.bodyEn ? n.bodyEn : n.bodyBn).replace(/[#*_>`[\]()]/g, "").trim();
  return { title, description: body.slice(0, 160) || undefined, alternates: { canonical: `/${lang}/notices/${slug}` } };
}

/** One notice: its text, attachment and link. Drafts open only for staff, as a preview. */
export default async function NoticePage({ params }: PageProps<"/[lang]/notices/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const user = await getSessionUser();
  const staff = !!user && roleAtLeast(user.role, "editor");
  const n = await getNotice(slug, staff).catch(() => null);
  if (!n) notFound();
  const t = getDict(lang);
  const N = t.notices;
  const kind = kindOf(n.kind);
  const en = lang === "en";
  const title = en && n.titleEn ? n.titleEn : n.titleBn;
  const body = en && n.bodyEn ? n.bodyEn : n.bodyBn;
  const file = publicUrl(n.fileKey);
  const link = n.linkUrl ? (n.linkUrl.startsWith("/") ? href(lang, n.linkUrl) : n.linkUrl) : null;
  const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition";
  return (
    <>
      {n.status !== "published" && <p className="bg-warning-soft px-4 py-2 text-center text-sm font-semibold text-warning">{N.preview}</p>}
      <PageHero
        title={title}
        lang={en && n.titleEn ? "en" : "bn"}
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold", KIND_TONE[kind])}>{N.kind[kind]}</span>
            {n.pinned && (
              <span className="inline-flex items-center gap-1">
                <Pin className="size-3.5" /> {N.pinned}
              </span>
            )}
          </span>
        }
        text={n.publishedAt ? `${N.published}: ${formatDate(n.publishedAt, lang)}` : undefined}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: N.title, href: href(lang, "/notices") }, { label: title }]}
        narrow
      />
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4">
        <article className="rounded-3xl bg-card p-6 shadow-soft sm:p-8">
          {body ? <Markdown className="prose-nd max-w-none">{body}</Markdown> : null}
          {(file || link) && (
            <div className={cn("flex flex-wrap gap-2", body && "mt-6 border-t border-border pt-6")}>
              {file && (
                <a href={file} target="_blank" rel="noopener noreferrer" className={`${btn} bg-foreground text-background hover:opacity-90`}>
                  <Paperclip className="size-4" /> {N.attachment}
                </a>
              )}
              {link && (
                <a href={link} {...(link.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={`${btn} border border-border hover:bg-foreground/[0.05]`}>
                  <ExternalLink className="size-4" /> {N.openLink}
                </a>
              )}
            </div>
          )}
        </article>
        <Link href={href(lang, "/notices")} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary">
          <ArrowLeft className="size-4" /> {N.all}
        </Link>
      </div>
    </>
  );
}
