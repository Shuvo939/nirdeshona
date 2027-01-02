import type { Metadata } from "next";
import { and, asc, eq, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";

import { BellRing, ShieldUser } from "@/components/icons";
import { ChangePassword } from "@/components/account/account-view";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { OwnAiPanel } from "@/components/account/own-ai-panel";
import { UsagePanel } from "@/components/credits/usage-panel";
import { CustomizeForm } from "@/components/account/customize-form";
import { NotifyPrefsForm } from "@/components/dashboard/notify-prefs-form";
import { MessageSettings } from "@/components/messages/message-ui";
import { PushSwitch } from "@/components/messages/push-prompt";
import { ownState } from "@/lib/ai/own";
import { getMessagesFrom, listBlocked } from "@/lib/messages";
import { getPrefs } from "@/lib/notifications";
import { defaultHomeOrder, normalizePrefs } from "@/lib/prefs/defs";
import { customizeData } from "@/lib/profile/mine";

import { SecurityPanel } from "@/components/account/security-panel";

import { PageHero } from "@/components/ui/page-hero";
import { listDevices } from "@/lib/account/security";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { accounts, levels, profiles, users } from "@/lib/db/schema";

import { isLocale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { ownText } from "@/lib/i18n/own-ai";
import { getDict } from "@/lib/i18n/dict";

import { chosenSubjects, subjectChoices } from "@/lib/syllabus/choices";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params, searchParams }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  const q = await searchParams;
  const tab = String(q.tab ?? "");
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  const t = getDict(lang);
  const [[profile], , accs, devices] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    db.select({ slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).where(and(isNull(levels.parentId), eq(levels.hidden, false))).orderBy(asc(levels.sort)),
    db.select({ providerId: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id)),
    listDevices(user.id, user.sessionId),
    db.select({ username: users.username }).from(users).where(eq(users.id, user.id)),
  ]);
  const type = profile?.accountType as keyof typeof t.onboarding.types | null | undefined;
  const hasPassword = accs.some((a) => a.providerId === "credential");
  const student = !profile?.accountType || profile.accountType === "student";
  const A = t.account;
  const N = t.notifyPrefs;
  const [notifyPrefs, msgFrom, blocked, cz, ownAi] = await Promise.all([getPrefs(user.id), getMessagesFrom(user.id), listBlocked(user.id), customizeData(user.id), ownState(user.id).catch(() => null)]);
  const groups = t.onboarding.groups as Record<string, string>;
  const czLevel = lang === "bn" ? cz?.levelBn : (cz?.levelEn ?? cz?.levelBn);
  // The subjects they chose, by name, so the line shows everything the site goes by.
  const own = { level: profile?.levelSlug ?? null, group: profile?.groupSlug ?? null, subjects: profile?.subjectSlugs };
  const ownSubjects = chosenSubjects(own).flatMap((s) => subjectChoices(own.level, own.group)?.choose.find((x) => x.slug === s)?.[lang] ?? []);
  const study = czLevel ? [czLevel, cz?.group ? groups[cz.group] : null, ownSubjects.join(", ")].filter(Boolean).join(" · ") : null;
  const kind = cz?.accountType === "teacher" || roleAtLeast(user.role, "teacher") ? "teacher" : cz?.accountType === "general" ? "general" : "student";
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
      studies: czLevel ? [czLevel, cz?.group ? groups[cz.group] : null, ...ownSubjects].filter((x): x is string => !!x) : [],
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
      />
      {/* Settings in tabs (the profile itself is edited on the profile page). */}
      <div className="mx-auto max-w-3xl px-4 pb-10">
        <ProfileTabs
          param="tab"
          initial={tab}
          tabs={[
            {
              // Everything about keeping the account safe in one place: devices, password, who can message you.
              key: "security",
              label: A.tabs.security,
              count: 0,
              always: true,
              body: (
                <div className="flex flex-col gap-5">
                  <SecurityPanel {...panel} only={["devices"]} />
                  {hasPassword && <ChangePassword t={t.account} authT={t.auth} />}
                  <section id="privacy" className="scroll-mt-24 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
                    <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
                      <span className="grid size-9 place-items-center rounded-xl bg-muted"><ShieldUser className="size-[18px]" /></span> {A.tabs.privacy}
                    </h2>
                    <p className="mb-4 text-sm text-muted-foreground">{A.privacyLead}</p>
                    {/* The same settings as the chat popup's (one place on the server, so both stay in step). */}
                    <MessageSettings value={msgFrom} blocked={blocked.map((b) => ({ id: b.id, name: b.name }))} locale={lang} L={t.messages} noPush />
                  </section>
                </div>
              ),
            },
            { key: "usage", label: creditText(lang).tab, count: 0, always: true, body: <UsagePanel userId={user.id} lang={lang} /> },
            ...(ownAi?.on ? [{ key: "ai", label: ownText(lang).tab, count: 0, always: true, body: <OwnAiPanel lang={lang} first={ownAi} end={typeof q.ai === "string" ? q.ai : undefined} back={q.back === "1"} /> }] : []),
            {
              key: "alerts",
              label: A.tabs.alerts,
              count: 0,
              always: true,
              body: (
                <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
                  <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
                    <span className="grid size-9 place-items-center rounded-xl bg-muted"><BellRing className="size-[18px]" /></span> {N.title}
                  </h2>
                  <p className="mb-4 text-sm text-muted-foreground">{N.text}</p>
                  {/* Phone / computer notifications for this browser, then what comes where. */}
                  <div className="mb-5">
                    <PushSwitch L={t.messages.push} />
                  </div>
                  <NotifyPrefsForm prefs={notifyPrefs} labels={{ kindsTitle: N.kindsTitle, app: N.app, email: N.email, kinds: N.kinds, digestTitle: N.digestTitle, digestText: N.digestText, digest: N.digest, remindTitle: N.remindTitle, remindText: N.remindText, remind: N.remind, emailOff: N.emailOff, emailOffText: N.emailOffText, save: N.save, saved: N.saved }} />
                </section>
              ),
            },
            {
              key: "customize",
              label: t.custom.title,
              count: 0,
              always: true,
              body: (
                <CustomizeForm
                  locale={lang}
                  t={t.custom}
                  theme={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }}
                  initial={normalizePrefs(cz?.prefs)}
                  homeDefaults={defaultHomeOrder(kind)}
                  teacher={kind === "teacher"}
                  editHref={`/${lang}/welcome?edit&next=${encodeURIComponent(`/${lang}/account?tab=customize`)}`}
                  study={study}
                  labels={{ messages: t.messages.title, home: t.me.nav.home, profile: t.account.jump.profile, language: t.ui.language }}
                />
              ),
            },
            ...(student ? [{ key: "guardian", label: A.tabs.guardian, count: 0, always: true, body: <SecurityPanel {...panel} only={["guardian"]} /> }] : []),
            { key: "data", label: A.tabs.data, count: 0, always: true, body: <SecurityPanel {...panel} only={["data"]} /> },
          ]}
        />
      </div>
    </>
  );
}

