import { LifeBuoy } from "lucide-react";

import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { AppMark } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";

import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavProgress } from "@/components/layout/nav-progress";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { faq } from "@/content/pages";
import { HelpNav } from "./help-nav";

/** The help centre's own header: its name, its sections, theme, language and the way back to the site. */
export async function HelpHeader({ locale }: { locale: Locale }) {
  // Loaded lazily: a top-level import of the site header here crashed the build worker (stack overflow) while collecting page data.
  const { headerKit } = await import("@/components/layout/header");
  const { t, menuData, accountLabels, searchLabels, quickLinks } = await headerKit(locale);
  const S = t.help.shell;
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-site-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4 lg:h-[4.5rem]">
          <div className="flex min-w-0 items-center gap-2">
          <div className="lg:hidden">
            <MobileMenu {...menuData} />
          </div>
          {/* The logo always goes to the site's home; the name next to it to the help centre's. */}
          <Link href={href(locale, "/")} aria-label={t.brand} className="flex shrink-0 items-center">
            <AppMark priority className="size-9 sm:size-10" alt={t.brand} />
          </Link>
          <Link href={href(locale, "/help")} className="flex min-w-0 items-center gap-2.5" aria-label={S.centre}>
            {/* Narrow phones: the chip row under the header already says where you are. */}
            <span className="hidden h-7 w-px bg-border min-[420px]:block" aria-hidden />
            <span className="hidden items-center gap-1.5 truncate text-[15px] font-bold min-[420px]:flex sm:text-base">
              <LifeBuoy className="size-[18px] shrink-0 text-accent" /> <span className="hidden truncate min-[420px]:inline">{S.centre}</span>
            </span>
          </Link>
          </div>
          <HelpNav locale={locale} labels={{ home: S.home, topics: S.topics, ask: S.ask, contact: S.contact, faq: faq[locale].title }} variant="top" />
          {/* Same right side as every header (no "create" here): search and the account. */}
          <div className="flex shrink-0 items-center gap-1.5">
            <SearchButton label={t.ui.search} />
            <HeaderAccount locale={locale} labels={accountLabels} />
          </div>
        </div>
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
    </>
  );
}

/** A quiet footer: the promise about replies, and the usual links. */
export function HelpFooter({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const S = t.help.shell;
  const year = new Date().getFullYear();
  return (
    <footer data-help-footer className="border-t border-border bg-background print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md">{S.footer}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <Link href={href(locale, "/")} className="hover:text-foreground">{S.site}</Link>
          <Link href={href(locale, "/privacy")} className="hover:text-foreground">{t.footer.privacyShort}</Link>
          <Link href={href(locale, "/terms")} className="hover:text-foreground">{t.footer.termsShort}</Link>
          <span>© {year} {t.brand}</span>
        </p>
      </div>
    </footer>
  );
}
