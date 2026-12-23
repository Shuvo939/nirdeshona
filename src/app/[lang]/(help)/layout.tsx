import { HelpFooter, HelpHeader } from "@/components/help/help-shell";
import { faq } from "@/content/pages";
import { HelpNav } from "@/components/help/help-nav";
import { SiteTabBar } from "@/components/layout/header";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

/**
 * The help centre: its own header (with the site menu on phones) and footer, its sections as a chip row
 * on phones, and the same bottom tab bar as the rest of the site (no chat bubbles).
 */
export default async function HelpLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  const S = getDict(locale).help.shell;
  return (
    <>
      <HelpHeader locale={locale} />
      <HelpNav locale={locale} labels={{ home: S.home, topics: S.topics, ask: S.ask, contact: S.contact, faq: faq[locale].title }} variant="row" />
      <main id="main" className="nd-phone-edge flex-1">
        {children}
      </main>
      <HelpFooter locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
