import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";

import { NoFooter } from "@/components/layout/no-footer";
import { PostStream } from "@/components/profile/post-stream";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { threadCardLabels } from "@/lib/feed/labels";
import { memberPosts } from "@/lib/feed/mixed";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getPublicProfile } from "@/lib/profile";
import { profileHref } from "@/lib/profile/link";

export async function generateMetadata({ params }: PageProps<"/[lang]/u/[slug]/posts">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const p = await getPublicProfile(slug).catch(() => null);
  return p ? { title: `${p.name} · ${getDict(lang).profile.tabPosts}`, robots: { index: false } } : {};
}

/** All of a member's posts, newest first, loading more as you scroll (no footer: the list has no end to reach). */
export default async function MemberPostsPage({ params }: PageProps<"/[lang]/u/[slug]/posts">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const p = await getPublicProfile(slug).catch(() => null);
  if (!p || p.banned) notFound();
  if (p.username && decodeURIComponent(slug) !== p.username) permanentRedirect(`${profileHref(lang, p)}/posts`);
  const t = getDict(lang);
  const viewer = await getSessionUser();
  const posts = await memberPosts(p.id, viewer ? { id: viewer.id, staff: roleAtLeast(viewer.role, "teacher") } : null, lang, 10).catch(() => []);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-2 pb-8 sm:gap-3 sm:px-4 sm:pt-4">
      <NoFooter />
      <div className="flex items-center gap-2 bg-card px-2 py-2 shadow-soft sm:rounded-2xl">
        <Link href={profileHref(lang, p)} aria-label={p.name} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted">
          <ArrowLeft className="size-5" />
        </Link>
        <UserAvatar name={p.name} image={p.image} className="size-9 rounded-full text-sm" />
        <div className="min-w-0">
          <h1 className="truncate text-[15px] font-bold leading-tight">{p.name}</h1>
          <p className="text-xs text-muted-foreground">{t.profile.tabPosts}</p>
        </div>
      </div>
      {posts.length ? (
        <PostStream userId={p.id} initial={posts} locale={lang} L={threadCardLabels(t)} community={t.community} end={t.profile.allPostsSeen} />
      ) : (
        <p className="bg-card px-4 py-8 text-center text-sm text-muted-foreground sm:rounded-2xl">{viewer?.id === p.id ? t.feed.noPostsSelf : t.feed.noPosts}</p>
      )}
    </div>
  );
}
