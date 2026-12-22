import type { Metadata } from "next";
import { and, asc, eq, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";

import { BellRing } from "lucide-react";

import { AccountView } from "@/components/account/account-view";
import { SecurityPanel } from "@/components/account/security-panel";
import { ExperienceEditor } from "@/components/account/experience-editor";
import { CoverEditor } from "@/components/account/cover-editor";
import { listExperiences } from "@/lib/profile/experience";
import { HeroAction, PageHero } from "@/components/ui/page-hero";
import { listDevices } from "@/lib/account/security";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { getReadingTopics } from "@/lib/content/queries";
import { db } from "@/lib/db";
import { accounts, levels, profiles, users } from "@/lib/db/schema";
import { profileHref } from "@/lib/profile/link";
import { env } from "@/lib/env";
import { isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  const t = getDict(lang);
  const [[profile], lvls, accs, devices, sections, [me]] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    db.select({ slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).where(and(isNull(levels.parentId), eq(levels.hidden, false))).orderBy(asc(levels.sort)),
    db.select({ providerId: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id)),
    listDevices(user.id, user.sessionId),
    getReadingTopics(),
    db.select({ username: users.username }).from(users).where(eq(users.id, user.id)),
  ]);
  const interestName = (slug: string) =>
    slug === "exams" ? t.onboarding.exams : slug === "courses" ? t.onboarding.courses : (sections.find((x) => x.slug === slug) ? pick(sections.find((x) => x.slug === slug)!, "name", lang) : slug);
  const type = profile?.accountType as keyof typeof t.onboarding.types | null | undefined;
  const J = t.account.jump;
  const experiences = await listExperiences(user.id).catch(() => []);
  const hasPassword = accs.some((a) => a.providerId === "credential");
  const student = !profile?.accountType || profile.accountType === "student";

  return (
    <>
      {/* The card below already shows the email and the public-profile link; the dashboard is in the tabs. */}
      <PageHero
        compact
        title={t.account.title}
        crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.account.title }]}
        actions={<HeroAction href={href(lang, "/dashboard/notifications/settings")} icon={<BellRing className="size-[18px]" />} label={t.notifyPrefs.title} />}
      />
      {/* Jump to a part: on phones everything is one long column. */}
      <nav aria-label={t.account.title} className="nd-scroll-x mx-auto -mt-1 mb-4 flex max-w-6xl gap-2 overflow-x-auto px-4" data-jump>
        {(
          [
            ["profile", J.profile],
            ["about", J.about],
            ["cover", t.profile.cover.title],
            ["experience", t.profile.experience.title],
            ["devices", J.devices],
            ...(hasPassword ? [["password", J.password]] : []),
            ...(student ? [["guardian", J.guardian]] : []),
            ["data", J.data],
          ] as [string, string][]
        ).map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full bg-card px-3.5 py-1.5 text-sm font-semibold shadow-soft hover:bg-muted">
            {label}
          </a>
        ))}
      </nav>
      <div className="mx-auto grid max-w-6xl items-start gap-5 px-4 pb-10 lg:grid-cols-2">
        <div>
        <AccountView
          t={t.account}
          pt={t.profile}
          authT={t.auth}
          locale={lang}
          user={{ id: user.id, name: user.name, email: user.email, username: me?.username ?? null }}
          publicHref={profileHref(lang, { id: user.id, username: me?.username })}
          origin={env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com"}
          avatar={publicUrl(profile?.avatarKey) ?? user.image}
          profile={{
            bio: profile?.bio ?? "",
            institution: profile?.institution ?? "",
            levelSlug: profile?.levelSlug ?? "",
            district: profile?.district ?? "",
            phone: profile?.phone ?? "",
          }}
          levels={lvls.map((l) => ({ value: l.slug, label: lang === "bn" ? l.nameBn : l.nameEn }))}
          hasPassword={hasPassword}
          editorLabels={t.imageEditor}
        />
        <div className="mt-5">
          <CoverEditor cover={publicUrl(profile?.coverKey)} L={t.profile.cover} />
        </div>
        <div className="mt-5">
          <ExperienceEditor items={experiences} locale={lang} L={t.profile.experience} />
        </div>
        </div>
        <div>
          <SecurityPanel
            t={t.account.security}
            locale={lang}
            devices={devices}
            guardianEmail={profile?.guardianEmail ?? ""}
            student={student}
            staff={roleAtLeast(user.actualRole, "teacher")}
            hasPassword={hasPassword}
            about={{
              type: type ? t.onboarding.types[type].label : null,
              interests: (profile?.interests ?? []).map(interestName),
              editHref: `/${lang}/welcome?edit&next=${encodeURIComponent(`/${lang}/account`)}`,
            }}
          />
        </div>
      </div>
    </>
  );
}
