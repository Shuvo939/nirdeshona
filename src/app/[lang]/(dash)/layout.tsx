import { DashFooter } from "@/components/dashboard/dash-footer";
import { DashHeader } from "@/components/dashboard/dash-header";
import { SiteTabBar } from "@/components/layout/header";
import { isLocale } from "@/lib/i18n/config";

/**
 * The dashboard and account settings: their own header (dashboard pages as chips on phones) and
 * footer (the member's shortcuts and settings), not the main site's. The phone tab bar stays, so
 * moving between the site and the dashboard feels like one app.
 */
export default async function DashShellLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <DashHeader locale={locale} />
      <main id="main" data-shell="dash" className="nd-phone-edge flex-1">
        {children}
      </main>
      <DashFooter locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
