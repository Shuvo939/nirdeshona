import { SiteTabBar } from "@/components/layout/header";
import { TopStrip } from "@/components/layout/top-strip";
import { SocialHeader } from "@/components/social/social-header";
import { isLocale } from "@/lib/i18n/config";

/** The tools: the community's header with their own name and tabs; phones share the site's bottom tab bar. */
export default async function ToolsLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <TopStrip locale={locale} />
      <SocialHeader locale={locale} space="tools" />
      <main id="main" className="flex-1 max-lg:pb-4">
        {children}
      </main>
      <SiteTabBar locale={locale} />
    </>
  );
}
