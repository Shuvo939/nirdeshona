import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { z } from "zod";

import { ViewBeacon } from "@/components/content/view-beacon";
import { RecordRead } from "@/components/blog/record-read";
import { ThreadCard } from "@/components/feed/thread-card";
import { postToCard } from "@/lib/forum/groups";
import { threadCardLabels } from "@/lib/feed/labels";
import { GroupsCard, MyGroupsRail } from "@/components/forum/my-groups-rail";
import { RulesCard } from "@/components/social/composer";
import { CommunityFrame } from "@/components/social/frame";
import { PostPageBar } from "@/components/feed/post-page-bar";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getPost } from "@/lib/forum/groups";
import { excerpt } from "@/lib/forum/rules";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

async function load(lang: string, id: string) {
  if (!isLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const user = await getSessionUser();
  const staff = !!user && roleAtLeast(user.role, "teacher");
  const post = await getPost(id, user ? { id: user.id, staff } : null);
  if (!post) notFound();
  // A group's post lives under its group.
  if (post.group) permanentRedirect(href(lang, `/community/groups/${post.group.slug}/posts/${id}`));
  return { locale: lang as Locale, staff, post };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/community/posts/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  const { post } = await load(lang, id);
  const who = post.author?.name;
  return { title: `${excerpt(post.body, 60)}${who ? ` · ${who}` : ""}`, description: excerpt(post.body, 160), alternates: { canonical: `/${lang}/community/posts/${id}` } };
}

/** A member's own post (not in a group), with its comments open. */
export default async function MemberPostPage({ params }: PageProps<"/[lang]/community/posts/[id]">) {
  const { lang, id } = await params;
  const { locale, post } = await load(lang, id);
  const t = getDict(locale);
  return (
    <CommunityFrame locale={locale} left={<MyGroupsRail locale={locale} />} right={<><RulesCard locale={locale} /><GroupsCard locale={locale} /></>}>
      <ViewBeacon type="thread" id={post.id} />
      <RecordRead id={`t:${post.id}`} cat={post.group?.slug ?? null} author={post.anonymous ? null : (post.author?.id ?? null)} />
      <PostPageBar back={href(locale, "/community")} backLabel={t.social.feed} title={post.author?.name && !post.anonymous ? t.feed.postOf.replace("{name}", post.author.name) : t.feed.aPost} sub={t.social.feed} />
      <ThreadCard t={postToCard(post, locale)} locale={locale} L={threadCardLabels(t)} community={t.community} openComments />
    </CommunityFrame>
  );
}
