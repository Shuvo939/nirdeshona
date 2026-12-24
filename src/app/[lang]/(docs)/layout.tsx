import { DocsSidebar } from "@/components/docs/docs-nav";
import { DocsFooter, DocsHeader } from "@/components/docs/docs-shell";
import { SiteTabBar } from "@/components/layout/header";
import { navFor } from "@/lib/docs";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

/** The documentation: the same header and bottom bar as the help centre, a section tree on the left. */
export default async function DocsLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  const D = getDict(locale).docs;
  return (
    <>
      <DocsHeader locale={locale} />
      <div className="mx-auto flex w-full max-w-[90rem] flex-1 gap-6 lg:px-4 xl:gap-10">
        <DocsSidebar
          nav={navFor(locale)}
          labels={{
            menu: D.menu,
            close: D.close,
            teamOnly: D.teamOnly,
            title: D.title,
          }}
        />
        <main id="main" className="nd-phone-edge min-w-0 flex-1">
          {children}
        </main>
      </div>
      <DocsFooter locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
