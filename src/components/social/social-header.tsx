import { Menu } from "lucide-react";

import { BrandLogo } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { headerKit } from "@/components/layout/header";
import { LangSwitch } from "@/components/layout/lang-switch";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavProgress } from "@/components/layout/nav-progress";
import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { CreateMenu } from "./create-menu";
import { SocialTabBar, SocialTabs } from "./social-tabs";

/**
 * The community's own header: logo and name on the left, the four sections as icon tabs in the
 * middle, create / search / account on the right. Phones get a slim top bar and a bottom tab bar
 * (the community has no footer: its pages scroll forever).
 */
export async function SocialHeader({ locale }: { locale: Locale }) {
  const { t, topics, resources, feed, tools, searchLabels, quickLinks, mobileLabels, accountLabels } = await headerKit(locale);
  const S = t.social;
  const tabs = { feed: S.feed, qa: S.qa, groups: S.groups, blog: S.blog };
  const create = [
    { kind: "write" as const, href: href(locale, "/write/new"), label: S.write, desc: S.writeDesc },
    { kind: "ask" as const, href: href(locale, "/community/questions/ask"), label: S.ask, desc: S.askDesc },
    { kind: "group" as const, href: href(locale, "/community/groups"), label: S.groupPost, desc: S.groupPostDesc },
  ];
  const menu = (
    <MobileMenu
      locale={locale}
      sections={topics}
      resources={resources}
      feed={feed}
      tools={tools}
      loginHref={href(locale, "/login")}
      signupHref={href(locale, "/signup")}
      labels={mobileLabels}
      trigger={{
        className: "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground",
        content: (
          <>
            <Menu className="size-[23px]" strokeWidth={1.9} />
            {S.menu}
          </>
        ),
      }}
    />
  );

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto] items-center gap-2 px-3 sm:px-4 md:h-16 md:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href={href(locale, "/")} className="flex shrink-0 items-center" aria-label={t.brand}>
              <BrandLogo className="h-10 -translate-y-0.5 md:h-11" alt={t.brand} />
            </Link>
            <Link
              href={href(locale, "/community")}
              className="flex h-7 translate-y-[2px] items-center border-l border-border pl-2.5 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground"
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
            <div className="hidden sm:block">
              <LangSwitch locale={locale} label={t.ui.language} />
            </div>
            <CreateMenu label={S.create} items={create} />
            <HeaderAccount locale={locale} labels={accountLabels} />
          </div>
        </div>
      </header>
      <SocialTabBar locale={locale} labels={tabs} messages={t.messages.title} menu={menu} />
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
    </>
  );
}
