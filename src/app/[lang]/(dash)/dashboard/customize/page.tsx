import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { CustomizeForm } from "@/components/account/customize-form";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { levels, profiles } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { defaultHomeOrder, normalizePrefs } from "@/lib/prefs/defs";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Customise: the member's bottom bar, shortcuts, home and dashboard layout, display and helpers. */
export default async function CustomizePage({ params }: PageProps<"/[lang]/dashboard/customize">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/customize`);
  const t = getDict(lang);
  const [profile] = await db
    .select({ prefs: profiles.prefs, accountType: profiles.accountType, group: profiles.groupSlug, levelBn: levels.nameBn, levelEn: levels.nameEn })
    .from(profiles)
    .leftJoin(levels, eq(levels.slug, profiles.levelSlug))
    .where(eq(profiles.userId, user.id));
  const groups = t.onboarding.groups as Record<string, string>;
  const level = lang === "bn" ? profile?.levelBn : (profile?.levelEn ?? profile?.levelBn);
  const study = level ? [level, profile?.group ? groups[profile.group] : null].filter(Boolean).join(" · ") : null;
  const kind = profile?.accountType === "teacher" || roleAtLeast(user.role, "teacher") ? "teacher" : profile?.accountType === "general" ? "general" : "student";
  return (
    <>
      <PageHero title={t.custom.title} text={t.custom.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.custom.title }]} compact />
      <div className="mx-auto max-w-3xl px-4">
        <CustomizeForm
          locale={lang}
          t={t.custom}
          theme={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }}
          initial={normalizePrefs(profile?.prefs)}
          homeDefaults={defaultHomeOrder(kind)}
          teacher={kind === "teacher"}
          editHref={`/${lang}/welcome?edit&next=${encodeURIComponent(`/${lang}/dashboard/customize`)}`}
          study={study}
          labels={{ messages: t.messages.title, home: t.me.nav.home }}
        />
      </div>
    </>
  );
}
