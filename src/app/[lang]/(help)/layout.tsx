import { HelpSidebar } from "@/components/help/help-menu";
import { HelpFooter, HelpHeader, helpMenuLabels, helpNav } from "@/components/help/help-shell";
import { SiteTabBar } from "@/components/layout/header";
import { SideFooter } from "@/components/layout/side-footer";
import { SideShell } from "@/components/ui/side-shell";
import { isLocale } from "@/lib/i18n/config";

/** The help centre, laid out like the docs: the same header and footer, topics and articles on the left. */
export default async function HelpLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  const topics = await helpNav(locale);
  return (
    <>
      <HelpHeader locale={locale} />
      <main id="main" className="nd-phone-edge flex-1">
        <SideShell
          label={helpMenuLabels(locale).title}
          footer={<SideFooter locale={locale} kind="help" />}
          sidebar={
        <HelpSidebar topics={topics} labels={helpMenuLabels(locale)} />
          }
        >
          {children}
        </SideShell>
      </main>
      <HelpFooter locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
