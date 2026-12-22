import { SiteTabBar } from "@/components/layout/header";
import { TopStrip } from "@/components/layout/top-strip";
import { SocialHeader } from "@/components/social/social-header";
import { isLocale } from "@/lib/i18n/config";

/** The community (feed, Q&A, groups, blog): its own header, no footer; phones share the site's bottom tab bar. */
export default async function SocialLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <TopStrip locale={locale} />
      <SocialHeader locale={locale} />
      <main id="main" className="nd-phone-edge flex-1">
        {children}
      </main>
      <SiteTabBar locale={locale} />
    </>
  );
}
