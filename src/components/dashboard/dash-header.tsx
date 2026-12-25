import { AppMark } from "@/components/layout/brand";
import { createItems, headerKit } from "@/components/layout/header";
import { CreateMenu } from "@/components/social/create-menu";
import { HeaderAccount } from "@/components/layout/header-account";

import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavProgress } from "@/components/layout/nav-progress";
import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { DashboardMobileBar } from "./dashboard-nav";
import { DashTopLinks } from "./dash-top-links";

/**
 * The dashboard's own header (not the main site's): the app icon (back to my home), "Dashboard",
 * search and the account. On laptops a short row of the main places; on phones a second row with
 * a dashboard button at the far right opens every dashboard page. Nothing wraps at 360px.
 */
export async function DashHeader({ locale }: { locale: Locale }) {
  const { t, searchLabels, quickLinks, accountLabels, menuData } = await headerKit(locale);
  const D = t.dashboard;
  const S = t.dshell;
  const base = `/${locale}/dashboard`;
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-site-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:px-4 lg:h-[4.5rem]">
          {/* The site menu on the left, as on every other page. */}
          <div className="lg:hidden">
            <MobileMenu {...menuData} />
          </div>
          <Link href={href(locale, "/")} aria-label={S.mySpace} className="flex shrink-0 items-center rounded-xl transition active:scale-95">
            <AppMark priority className="size-9 lg:size-10" alt={t.brand} />
          </Link>
          {/* Same as the community header: a hairline, then the section name in small bold letters. */}
          <Link href={base} className="flex h-7 min-w-0 translate-y-[2px] items-center truncate border-l max-[399px]:hidden border-border pl-2.5 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground lg:text-[15px]">
            {S.title}
          </Link>
          <DashTopLinks
            locale={locale}
            items={[
              { to: "", label: S.home },
              { to: "/exams", label: S.exams },
              { to: "/courses", label: S.courses },
              { to: "/community", label: S.community },
            ]}
          />
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <CreateMenu label={t.social.create} items={createItems(locale)} membersOnly />
            <SearchButton label={t.ui.search} />
            <ThemeMenu className="hidden lg:block" labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
            <HeaderAccount locale={locale} labels={accountLabels} beforeAvatar={<DashboardMobileBar base={base} lang={locale} labels={{ ...D.nav, customize: t.custom.title }} groups={D.groups} allLabel={S.allPages} />} />
          </div>
        </div>
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
    </>
  );
}
