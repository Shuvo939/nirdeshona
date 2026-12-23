import type { Metadata } from "next";
import { and, asc, eq, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";

import { BellRing, ShieldUser, UserPen } from "lucide-react";
import type { ReactNode } from "react";
import Link from "@/components/ui/link";
import { ChangePassword } from "@/components/account/account-view";
import { ProfileTabs } from "@/components/profile/profile-tabs";

import { SecurityPanel } from "@/components/account/security-panel";

import { HeroAction, PageHero } from "@/components/ui/page-hero";
import { listDevices } from "@/lib/account/security";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { getReadingTopics } from "@/lib/content/queries";
import { db } from "@/lib/db";
import { accounts, levels, profiles, users } from "@/lib/db/schema";

import { isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params, searchParams }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  const tab = String((await searchParams).tab ?? "");
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  const t = getDict(lang);
  const [[profile], , accs, devices, sections] = await Promise.all([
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
  const hasPassword = accs.some((a) => a.providerId === "credential");
  const student = !profile?.accountType || profile.accountType === "student";
  const A = t.account;
  const panel = {
    t: t.account.security,
    locale: lang,
    devices,
    guardianEmail: profile?.guardianEmail ?? "",
    student,
    staff: roleAtLeast(user.actualRole, "teacher"),
    hasPassword,
    about: {
      type: type ? t.onboarding.types[type].label : null,
      interests: (profile?.interests ?? []).map(interestName),
      editHref: `/${lang}/welcome?edit&next=${encodeURIComponent(`/${lang}/account?tab=interests`)}`,
    },
  };

  return (
    <>
      {/* The card below already shows the email and the public-profile link; the dashboard is in the tabs. */}
      <PageHero
        compact
        title={t.account.title}
        crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.account.title }]}
        actions={<HeroAction href={href(lang, "/dashboard/notifications/settings")} icon={<BellRing className="size-[18px]" />} label={t.notifyPrefs.title} />}
      />
      {/* Settings in tabs; the profile itself (photo, cover, name, about, experience) is edited on the profile page. */}
      <div className="mx-auto max-w-3xl px-4 pb-10">
        <Link href={href(lang, "/dashboard/profile/edit")} className="mb-4 flex items-center gap-3 rounded-2xl bg-card p-4 shadow-soft hover:bg-muted/40">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><UserPen className="size-5" /></span>
          <span className="min-w-0 flex-1 text-sm text-muted-foreground">{A.editProfileCard}</span>
          <span className="shrink-0 text-sm font-semibold">{A.editProfileOpen} →</span>
        </Link>
        <ProfileTabs
          param="tab"
          initial={tab}
          tabs={[
            { key: "security", label: A.tabs.security, count: 0, always: true, body: <SecurityPanel {...panel} only={["devices"]} /> },
            ...(hasPassword ? [{ key: "password", label: A.tabs.password, count: 0, always: true, body: <ChangePassword t={t.account} authT={t.auth} /> }] : []),
            { key: "alerts", label: A.tabs.alerts, count: 0, always: true, body: <LinkCard icon={<BellRing className="size-5" />} title={t.notifyPrefs.title} text={A.alertsLead} cta={A.alertsOpen} to={href(lang, "/dashboard/notifications/settings")} /> },
            { key: "privacy", label: A.tabs.privacy, count: 0, always: true, body: <LinkCard icon={<ShieldUser className="size-5" />} title={A.tabs.privacy} text={A.privacyLead} cta={A.privacyOpen} to={href(lang, "/messages/settings")} /> },
            { key: "interests", label: A.tabs.interests, count: 0, always: true, body: <SecurityPanel {...panel} only={["about"]} /> },
            ...(student ? [{ key: "guardian", label: A.tabs.guardian, count: 0, always: true, body: <SecurityPanel {...panel} only={["guardian"]} /> }] : []),
            { key: "data", label: A.tabs.data, count: 0, always: true, body: <SecurityPanel {...panel} only={["data"]} /> },
          ]}
        />
      </div>
    </>
  );
}

/** A tab whose settings live on their own page: what's there and the way in. */
function LinkCard({ icon, title, text, cta, to }: { icon: ReactNode; title: string; text: string; cta: string; to: string }) {
  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <span className="grid size-9 place-items-center rounded-xl bg-muted">{icon}</span> {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      <Link href={to} className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
        {cta}
      </Link>
    </section>
  );
}
