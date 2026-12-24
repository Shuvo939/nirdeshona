import { HelpSidebar } from "@/components/help/help-menu";
import { HelpFooter, HelpHeader, helpMenuLabels, helpNav } from "@/components/help/help-shell";
import { SiteTabBar } from "@/components/layout/header";
import { isLocale } from "@/lib/i18n/config";

/** The help centre, laid out like the docs: the same header and footer, topics and articles on the left. */
export default async function HelpLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  const topics = await helpNav(locale);
  return (
    <>
      <HelpHeader locale={locale} />
      <div className="mx-auto flex w-full max-w-[90rem] flex-1 gap-6 lg:px-4 xl:gap-10">
        <HelpSidebar topics={topics} labels={helpMenuLabels(locale)} />
        <main id="main" className="nd-phone-edge min-w-0 flex-1">
          {children}
        </main>
      </div>
      <HelpFooter locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
