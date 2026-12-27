import { AppMark } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavProgress } from "@/components/layout/nav-progress";
import Link from "@/components/ui/link";
import { docHref, navFor } from "@/lib/docs";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { DocsMobileMenu } from "./docs-nav";
import { DocsSearch } from "./docs-search";
import { DocsMark } from "./icons";

/** Pages offered before the reader types anything. */
export function popularDocs(locale: Locale) {
  const pick: [string, string][] = [
    ["start", "introduction"],
    ["learners", "exams"],
    ["learners", "courses"],
    ["teachers", "question-bank"],
    ["start", "account"],
  ];
  const nav = navFor(locale);
  return pick.flatMap(([s, p]) => {
    const page = nav.find((x) => x.id === s)?.pages.find((x) => x.slug === p);
    return page
      ? [{ title: page.title, href: docHref(locale, { section: s, slug: p }) }]
      : [];
  });
}

/** The docs' own header: menu (phones), name, search, help centre, theme, language and the way back. */
export async function DocsHeader({ locale }: { locale: Locale }) {
  // Lazy, like the help centre (a top-level import of the site header broke the build worker).
  const { headerKit } = await import("@/components/layout/header");
  const { accountLabels, menuData } = await headerKit(locale);
  const t = getDict(locale);
  const D = t.docs;
  const nav = navFor(locale);
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-site-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-1.5 px-3 sm:gap-2 sm:px-4 lg:h-[4.5rem]">
          {/* Same as the help centre: the site menu on the left, then the logo (home) and the section name. */}
          <div className="lg:hidden">
            <MobileMenu {...menuData} />
          </div>
          <Link href={href(locale, "/")} aria-label={t.brand} className="flex shrink-0 items-center">
            <AppMark priority className="size-9 lg:size-10" alt={t.brand} />
          </Link>
          {/* Same as the dashboard header: a hairline, then the section name in small bold letters. */}
          <Link href={href(locale, "/docs")} className="flex h-7 shrink-0 translate-y-[2px] items-center gap-1.5 whitespace-nowrap border-l border-border pl-2 max-[399px]:hidden sm:pl-2.5 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground lg:text-[15px]">
            <DocsMark className="hidden size-[18px] shrink-0 text-accent lg:block" />
            {D.title}
          </Link>
          <div className="flex min-w-0 flex-1 justify-end md:justify-center">
            <DocsSearch locale={locale} labels={D} popular={popularDocs(locale)} />
          </div>
          {/* The account, then (phones) the docs' contents at the far right, like the dashboard's menu. */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <HeaderAccount locale={locale} labels={accountLabels} beforeAvatar={<DocsMobileMenu nav={nav} labels={{ menu: D.menu, close: D.close, teamOnly: D.teamOnly, title: D.title }} />} />
          </div>
        </div>
      </header>
    </>
  );
}

export function DocsFooter({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const year = new Date().getFullYear();
  return (
    <footer data-docs-footer className="border-t border-border bg-background print:hidden">
      <div className="mx-auto flex max-w-[90rem] flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md">{t.docs.footer}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <Link href={href(locale, "/")} className="hover:text-foreground">
            {t.docs.back}
          </Link>
          <Link href={href(locale, "/help")} className="hover:text-foreground">
            {t.docs.helpCentre}
          </Link>
          <Link
            href={href(locale, "/privacy")}
            className="hover:text-foreground"
          >
            {t.footer.privacyShort}
          </Link>
          <span>
            © {year} {t.brand}
          </span>
        </p>
      </div>
    </footer>
  );
}
