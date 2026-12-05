import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { AccountView } from "@/components/account/account-view";
import { SecurityPanel } from "@/components/account/security-panel";
import { PageHero } from "@/components/ui/page-hero";
import { listDevices } from "@/lib/account/security";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { getSections } from "@/lib/content/queries";
import { db } from "@/lib/db";
import { accounts, levels, profiles } from "@/lib/db/schema";
import { isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  const t = getDict(lang);
  const [[profile], lvls, accs, devices, sections] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    db.select({ slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).orderBy(asc(levels.sort)),
    db.select({ providerId: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id)),
    listDevices(user.id, user.sessionId),
    getSections(),
  ]);
  const interestName = (slug: string) =>
    slug === "exams" ? t.onboarding.exams : slug === "courses" ? t.onboarding.courses : (sections.find((x) => x.slug === slug) ? pick(sections.find((x) => x.slug === slug)!, "name", lang) : slug);
  const type = profile?.accountType as keyof typeof t.onboarding.types | null | undefined;

  return (
    <>
      <PageHero title={t.account.title} text={user.email} />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <AccountView
          t={t.account}
          authT={t.auth}
          locale={lang}
          user={{ name: user.name, email: user.email }}
          avatar={publicUrl(profile?.avatarKey) ?? user.image}
          profile={{
            bio: profile?.bio ?? "",
            institution: profile?.institution ?? "",
            levelSlug: profile?.levelSlug ?? "",
            district: profile?.district ?? "",
            phone: profile?.phone ?? "",
          }}
          levels={lvls.map((l) => ({ value: l.slug, label: lang === "bn" ? l.nameBn : l.nameEn }))}
          hasPassword={accs.some((a) => a.providerId === "credential")}
        />
        <div className="mt-5">
          <SecurityPanel
            t={t.account.security}
            locale={lang}
            devices={devices}
            guardianEmail={profile?.guardianEmail ?? ""}
            student={!profile?.accountType || profile.accountType === "student"}
            staff={roleAtLeast(user.actualRole, "teacher")}
            hasPassword={accs.some((a) => a.providerId === "credential")}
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
