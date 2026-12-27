import type { ReactNode } from "react";

import { SideFooter, SideFooterShell } from "@/components/layout/side-footer";
import { SideShell } from "@/components/ui/side-shell";
import type { SessionUser } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";

import { DashFooterSwitch } from "./dash-footer-switch";
import { DashShortcuts } from "./dash-shortcuts";
import { DashboardSidebar } from "./dashboard-nav";

/**
 * The dashboard and account settings: on laptops a full-height sidebar (you, the grouped pages,
 * settings and help) beside the page, with a footer that fits the part you are in; on phones the
 * pages are in the dashboard header's menu ((dash)/layout.tsx).
 */
export function DashFrame({ lang, user, children }: { lang: Locale; user: SessionUser; children: ReactNode }) {
  const t = getDict(lang);
  const D = t.dashboard;
  const S = t.dshell;
  const maker = user.roles.length > 0 || user.role !== "student";
  return (
    <SideShell
      label={D.title}
      sidebar={<DashboardSidebar base={`/${lang}/dashboard`} lang={lang} labels={{ ...D.nav, customize: t.custom.title }} groups={D.groups} user={{ name: user.name, image: user.image, profileHref: profileHref(lang, user) }} />}
      footer={
        <DashFooterSwitch
          main={
            <SideFooterShell locale={lang} t={t}>
              <DashShortcuts locale={lang} labels={t.custom.items} title={S.shortcuts} edit={S.editShortcuts} empty={S.noShortcuts} />
            </SideFooterShell>
          }
          studio={<SideFooter locale={lang} kind={maker ? "studio" : "plain"} />}
          settings={<SideFooter locale={lang} kind="settings" />}
          work={<SideFooter locale={lang} kind="plain" />}
        />
      }
    >
      <div className="dash-main mx-auto w-full min-w-0 max-w-[72rem] pb-2 sm:pb-10 lg:px-6 lg:pb-0 lg:pt-6">{children}</div>
    </SideShell>
  );
}
