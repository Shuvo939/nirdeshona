import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { AccountView } from "@/components/account/account-view";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { accounts, levels, profiles } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  const t = getDict(lang);
  const [[profile], lvls, accs] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    db.select({ slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).orderBy(asc(levels.sort)),
    db.select({ providerId: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id)),
  ]);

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
      </div>
    </>
  );
}
