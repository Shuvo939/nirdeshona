import { notFound, permanentRedirect } from "next/navigation";

import { isLocale } from "@/lib/i18n/config";
import { getPublicProfile } from "@/lib/profile";
import { profileHref } from "@/lib/profile/link";

/** Old address of the posts timeline: posts are now a tab on the profile itself. */
export default async function MemberPostsPage({ params }: PageProps<"/[lang]/u/[slug]/posts">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const p = await getPublicProfile(slug).catch(() => null);
  if (!p) notFound();
  permanentRedirect(profileHref(lang, p));
}
