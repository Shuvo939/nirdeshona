import { AppMark } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { createItems, headerKit } from "@/components/layout/header";
import { LangSwitch } from "@/components/layout/lang-switch";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavProgress } from "@/components/layout/nav-progress";
import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import { AskDialog } from "@/components/forum/ask-dialog";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { CreateMenu } from "./create-menu";
import { SocialSubnav, SocialTabs } from "./social-tabs";

/**
 * The community's own header: logo and name on the left, the four sections as icon tabs in the
 * middle, create / search / account on the right. Phones get a slim top bar (with the site menu and,
 * inside the community, a row of its sections); the bottom tab bar is the site's own (layout).
 */
export async function SocialHeader({ locale }: { locale: Locale }) {
  const { t, searchLabels, quickLinks, menuData, accountLabels } = await headerKit(locale);
  const S = t.social;
  const tabs = { feed: S.feed, qa: S.qa, groups: S.groups, blog: S.blog };
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto] items-center gap-2 px-3 sm:px-4 lg:h-[4.5rem] md:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg:hidden">
              <MobileMenu {...menuData} />
            </div>
            <Link href={href(locale, "/")} className="flex shrink-0 items-center" aria-label={t.brand}>
              <AppMark priority className="size-9 md:size-10" alt={t.brand} />
            </Link>
            <Link
              href={href(locale, "/community")}
              className="hidden h-7 translate-y-[2px] items-center border-l border-border pl-2.5 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground min-[400px]:flex"
            >
              {S.name}
            </Link>
          </div>

          <div className="hidden h-full md:block">
            <SocialTabs locale={locale} labels={tabs} />
          </div>

          <div className="flex shrink-0 items-center justify-end gap-0.5 sm:gap-1">
            <SearchButton label={t.ui.search} />
            <div className="hidden sm:block">
              <ThemeMenu labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
            </div>
            <LangSwitch locale={locale} label={t.ui.language} />
            <CreateMenu label={S.create} items={createItems(locale)} />
            <HeaderAccount locale={locale} labels={accountLabels} />
          </div>
        </div>
        <SocialSubnav locale={locale} labels={tabs} tutors={t.custom.items.tutors} write={t.nav.write} />
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
      <AskDialog locale={locale} L={t.qa} loginLabel={t.nav.login} />
    </>
  );
}
