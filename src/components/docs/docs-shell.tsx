import { ArrowLeft, LifeBuoy } from "lucide-react";

import { AppMark } from "@/components/layout/brand";
import { LangSwitch } from "@/components/layout/lang-switch";
import { NavProgress } from "@/components/layout/nav-progress";
import { ThemeMenu } from "@/components/theme/theme";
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
export function DocsHeader({ locale }: { locale: Locale }) {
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
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-2 px-2 sm:px-4 lg:h-[4.5rem]">
          <DocsMobileMenu
            nav={nav}
            labels={{
              menu: D.menu,
              close: D.close,
              teamOnly: D.teamOnly,
              title: D.title,
            }}
          />
          <Link
            href={href(locale, "/docs")}
            className="flex min-w-0 items-center gap-2.5"
            aria-label={`${t.brand} — ${D.title}`}
          >
            <AppMark className="size-9 sm:size-10" alt={t.brand} />
            <span className="hidden h-7 w-px bg-border sm:block" aria-hidden />
            <span className="hidden items-center gap-1.5 truncate text-base font-bold sm:flex">
              <DocsMark className="size-[18px] shrink-0 text-accent" />{" "}
              {D.title}
            </span>
          </Link>
          <div className="flex flex-1 justify-end md:justify-center">
            <DocsSearch
              locale={locale}
              labels={D}
              popular={popularDocs(locale)}
            />
          </div>
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Link
              href={href(locale, "/help")}
              title={D.helpCentre}
              aria-label={D.helpCentre}
              className="hidden size-10 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground sm:grid"
            >
              <LifeBuoy className="size-[18px]" />
            </Link>
            <ThemeMenu
              labels={{
                theme: t.ui.theme,
                light: t.ui.light,
                dark: t.ui.dark,
                system: t.ui.system,
              }}
            />
            <LangSwitch locale={locale} label={t.ui.language} />
            <Link
              href={href(locale, "/")}
              aria-label={D.back}
              title={D.back}
              className="ml-1 inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-2.5 text-sm font-semibold transition hover:bg-muted sm:px-3.5"
            >
              <ArrowLeft className="size-4" /> <span className="hidden sm:inline">{D.back}</span>
            </Link>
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
    <footer className="border-t border-border bg-background print:hidden">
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
