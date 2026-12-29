import { AppMark } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { createItems, headerKit } from "@/components/layout/header";

import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavProgress } from "@/components/layout/nav-progress";
import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { CreateMenu } from "./create-menu";
import type { SocialSpace } from "./nav";
import { SocialName, SocialSubnav, SocialTabs } from "./social-tabs";
import { spaceText } from "./space-text";

/**
 * The header of the community and of the quotes (`space`): logo and name on the left, its sections as icon tabs in the
 * middle, create / search / account on the right. Phones get a slim top bar (with the site menu and,
 * inside it, a row of its sections); the bottom tab bar is the site's own (layout).
 */
export async function SocialHeader({ locale, space = "community" }: { locale: Locale; space?: SocialSpace }) {
  const { t, searchLabels, quickLinks, menuData, accountLabels } = await headerKit(locale);
  const S = t.social;
  const { name, tabs } = spaceText(locale, space);
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-social-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto grid h-(--header-h) max-w-7xl grid-cols-[1fr_auto] items-center gap-2 px-3 sm:px-4 md:grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg:hidden">
              <MobileMenu {...menuData} />
            </div>
            <Link href={href(locale, "/")} className="flex shrink-0 items-center" aria-label={t.brand}>
              <AppMark priority className="size-9 lg:size-10" alt={t.brand} />
            </Link>
            <SocialName locale={locale} name={name} space={space} />
          </div>

          <div className="hidden h-full justify-center md:flex">
            <SocialTabs locale={locale} labels={tabs} name={name} space={space} />
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1.5">
            {/* A signed-out phone has "Log in" here: no room for both, and the box below the header writes a post too. */}
            <div className="max-sm:[html:not([data-account=in])_&]:hidden">
              <CreateMenu label={S.create} items={createItems(locale)} />
            </div>
            <SearchButton label={t.ui.search} />
            <div className="hidden sm:block">
              <ThemeMenu labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
            </div>
            <HeaderAccount locale={locale} labels={accountLabels} />
          </div>
        </div>
        <SocialSubnav locale={locale} labels={tabs} name={name} space={space} />
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
    </>
  );
}
