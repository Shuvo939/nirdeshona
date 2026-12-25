import { Award, Hash, MessageCircleQuestion } from "@/components/icons";

import { RulesCard } from "@/components/social/composer";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { popularTags, topHelpers } from "@/lib/forum";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { href } from "@/lib/utils";

const card = "rounded-2xl border border-border bg-card p-4 shadow-soft";

/** Right rail of the Q&A pages: ask, popular tags, this month's top helpers, rules. */
export async function QaRail({ locale }: { locale: Locale }) {
  const L = getDict(locale).qa;
  const n = (v: number) => formatNumber(v, locale);
  const [tags, helpers] = await Promise.all([popularTags(16).catch(() => []), topHelpers(5).catch(() => [])]);
  return (
    <>
      <section className="hero-pattern rounded-2xl p-5 text-white">
        <MessageCircleQuestion className="size-7" />
        <p className="mt-2 font-display text-lg leading-snug">{L.askTitle}</p>
        <p className="mt-1 text-sm text-white/80">{L.askText}</p>
        <Link href={href(locale, "/community/questions/ask")} className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">
          {L.ask}
        </Link>
      </section>
      {tags.length > 0 && (
        <section className={card}>
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
            <Hash className="size-4" /> {L.tags}
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <li key={t.tag}>
                <Link href={`${href(locale, "/community/questions")}?tag=${encodeURIComponent(t.tag)}`} className="inline-flex items-center gap-1 rounded-md bg-foreground/[0.06] px-2 py-1 text-xs font-medium transition hover:bg-foreground/[0.12]">
                  #{t.tag} <span className="text-muted-foreground">{n(t.n)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {helpers.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 flex items-center gap-2 text-base font-semibold">
            <Award className="size-4 text-warning" /> {L.helpers}
          </h2>
          <ul className="flex flex-col gap-1">
            {helpers.map((h) => (
              <li key={h.id}>
                <Link href={profileHref(locale, h)} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-muted">
                  <UserAvatar name={h.name} image={h.image} className="size-9 text-xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{h.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {h.accepted ? L.bestN.replace("{n}", n(h.accepted)) : L.answersN.replace("{n}", n(h.answers))}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <RulesCard locale={locale} />
    </>
  );
}
