import { DocsSidebar } from "@/components/docs/docs-nav";
import { DocsFooter, DocsHeader } from "@/components/docs/docs-shell";
import { SiteTabBar } from "@/components/layout/header";
import { SideFooter } from "@/components/layout/side-footer";
import { SideShell } from "@/components/ui/side-shell";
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
      <main id="main" className="nd-phone-edge flex-1">
        <SideShell
          label={D.title}
          footer={<SideFooter locale={locale} kind="docs" />}
          sidebar={
        <DocsSidebar
          nav={navFor(locale)}
          labels={{
            menu: D.menu,
            close: D.close,
            teamOnly: D.teamOnly,
            title: D.title,
          }}
        />
          }
        >
          {children}
        </SideShell>
      </main>
      <DocsFooter locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
