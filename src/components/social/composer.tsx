import { PostComposer } from "@/components/feed/post-composer";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

/** The "what's on your mind" card at the top of the community feed: post, ask, or go to a group. */
export function CommunityComposer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const F = t.feed;
  return <PostComposer locale={locale} L={{ composer: F.composer, post: F.post, posted: F.posted, createPost: F.createPost, close: F.close, anon: t.groups.anon, ask: t.social.ask, groupPost: t.social.groupPost, failed: t.qa.failed, ...F.where }} />;
}

/** Short community rules for the right rail. */
export function RulesCard({ locale }: { locale: Locale }) {
  const S = getDict(locale).social;
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <h2 className="text-base font-semibold">{S.rules}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{S.rulesText}</p>
    </section>
  );
}
