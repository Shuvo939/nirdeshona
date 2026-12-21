import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ViewBeacon } from "@/components/content/view-beacon";
import { PostCard } from "@/components/forum/group-parts";
import { MyGroupsRail } from "@/components/forum/my-groups-rail";
import { RulesCard } from "@/components/social/composer";
import { CommunityFrame } from "@/components/social/frame";
import Link from "@/components/ui/link";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getPost } from "@/lib/forum/groups";
import { excerpt } from "@/lib/forum/rules";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

async function load(lang: string, slug: string, id: string) {
  if (!isLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const user = await getSessionUser();
  const staff = !!user && roleAtLeast(user.role, "teacher");
  const post = await getPost(id, user ? { id: user.id, staff } : null);
  if (!post?.group || post.group.slug !== decodeURIComponent(slug)) notFound();
  return { locale: lang as Locale, staff, post: post as typeof post & { group: NonNullable<typeof post.group> } };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/community/groups/[slug]/posts/[id]">): Promise<Metadata> {
  const { lang, slug, id } = await params;
  const { locale, post } = await load(lang, slug, id);
  const group = locale === "en" ? post.group.nameEn : post.group.nameBn;
  return { title: `${excerpt(post.body, 60)} · ${group}`, description: excerpt(post.body, 160), alternates: { canonical: `/${lang}/community/groups/${post.group.slug}/posts/${id}` } };
}

/** One group post with its comments open. */
export default async function GroupPostPage({ params }: PageProps<"/[lang]/community/groups/[slug]/posts/[id]">) {
  const { lang, slug, id } = await params;
  const { locale, staff, post } = await load(lang, slug, id);
  const t = getDict(locale);
  const base = href(locale, `/community/groups/${post.group.slug}`);
  const self = `${base}/posts/${post.id}`;
  return (
    <CommunityFrame locale={locale} left={<MyGroupsRail locale={locale} />} right={<RulesCard locale={locale} />}>
      <ViewBeacon type="thread" id={post.id} />
      <Link href={base} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t.groups.back}: {locale === "en" ? post.group.nameEn : post.group.nameBn}
      </Link>
      <PostCard
        p={post}
        locale={locale}
        G={t.groups}
        Q={t.qa}
        community={t.community}
        staff={staff}
        showGroup
        openComments
        postHref={self}
        groupHref={base}
        loginHref={`${href(locale, "/login")}?next=${encodeURIComponent(self)}`}
      />
    </CommunityFrame>
  );
}
