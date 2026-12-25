import { LifeBuoy } from "@/components/icons";

import { DocsSearch } from "@/components/docs/docs-search";
import { AppMark } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavProgress } from "@/components/layout/nav-progress";
import Link from "@/components/ui/link";
import { faq } from "@/content/pages";
import { HELP_TOPICS, publishedHelp } from "@/lib/help";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { HelpMobileMenu } from "./help-menu";

/** Topics with their published articles, for the sidebar, the phone menu and the article pages. */
export async function helpNav(locale: Locale) {
  const H = getDict(locale).help;
  const all = await publishedHelp(locale).catch(() => []);
  return HELP_TOPICS.map((k) => ({
    key: k as string,
    title: H.topics[k],
    pages: all.filter((a) => a.topic === k).map((a) => ({ href: href(locale, `/help/${a.slug}`), title: a.title, slug: a.slug })),
  })).filter((t) => t.pages.length);
}

export function helpMenuLabels(locale: Locale) {
  const H = getDict(locale).help;
  const S = H.shell;
  return { menu: S.menu, close: S.close, title: S.centre, faq: faq[locale].title, ask: H.agent.askCta, contact: S.contact };
}

/** Labels for the shared search palette, worded for the help centre. */
export function helpSearchLabels(locale: Locale) {
  const t = getDict(locale);
  return { ...t.docs, search: t.help.shell.searchIn, searchPh: t.help.searchPh };
}

/** Most-read articles, offered in the palette before anything is typed. */
export async function popularHelp(locale: Locale) {
  const all = await publishedHelp(locale).catch(() => []);
  return [...all].sort((a, b) => b.views - a.views).slice(0, 5).map((a) => ({ title: a.title, href: href(locale, `/help/${a.slug}`) }));
}

/** The help centre's header, built like the docs': site menu, logo, hairline and name, search, account, contents. */
export async function HelpHeader({ locale }: { locale: Locale }) {
  // Lazy: a top-level import of the site header here crashed the build worker (stack overflow) while collecting page data.
  const { headerKit } = await import("@/components/layout/header");
  const { t, menuData, accountLabels } = await headerKit(locale);
  const S = t.help.shell;
  const [topics, popular] = await Promise.all([helpNav(locale), popularHelp(locale)]);
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-site-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-1.5 px-3 sm:gap-2 sm:px-4 lg:h-[4.5rem]">
          <div className="lg:hidden">
            <MobileMenu {...menuData} />
          </div>
          <Link href={href(locale, "/")} aria-label={t.brand} className="flex shrink-0 items-center">
            <AppMark priority className="size-9 lg:size-10" alt={t.brand} />
          </Link>
          <Link href={href(locale, "/help")} className="flex h-7 shrink-0 translate-y-[2px] items-center gap-1.5 whitespace-nowrap border-l border-border pl-2 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground max-[399px]:hidden sm:pl-2.5 lg:text-[15px]">
            <LifeBuoy className="hidden size-[18px] shrink-0 text-accent lg:block" />
            {S.centre}
          </Link>
          <div className="flex min-w-0 flex-1 justify-end md:justify-center">
            <DocsSearch locale={locale} labels={helpSearchLabels(locale)} popular={popular} source="help" />
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <HeaderAccount locale={locale} labels={accountLabels} beforeAvatar={<HelpMobileMenu locale={locale} topics={topics} labels={helpMenuLabels(locale)} />} />
          </div>
        </div>
      </header>
    </>
  );
}

/** A quiet footer like the docs': the promise about replies, and the usual links. */
export function HelpFooter({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const S = t.help.shell;
  const year = new Date().getFullYear();
  return (
    <footer data-help-footer className="border-t border-border bg-background print:hidden">
      <div className="mx-auto flex max-w-[90rem] flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md">{S.footer}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <Link href={href(locale, "/")} className="hover:text-foreground">{S.back}</Link>
          <Link href={href(locale, "/docs")} className="hover:text-foreground">{t.docs.title}</Link>
          <Link href={href(locale, "/privacy")} className="hover:text-foreground">{t.footer.privacyShort}</Link>
          <span>© {year} {t.brand}</span>
        </p>
      </div>
    </footer>
  );
}
