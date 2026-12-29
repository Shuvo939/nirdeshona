import { preload } from "react-dom";

import { SiteTabBar } from "@/components/layout/header";
import { TopStrip } from "@/components/layout/top-strip";
import { SocialHeader } from "@/components/social/social-header";
import { isLocale } from "@/lib/i18n/config";

/** The quotes: the community's header and frame with their own name and tabs; phones share the site's bottom tab bar. */
export default async function QuotesLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  // The Latin file also holds the spaces and commas of the Bangla ones.
  for (const f of locale === "bn" ? ["bengali", "latin"] : ["latin"]) preload(`/fonts/quote-tiro-${f}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <>
      <TopStrip locale={locale} />
      <SocialHeader locale={locale} space="quotes" />
      <main id="main" className="nd-phone-edge flex-1">
        {children}
      </main>
      <SiteTabBar locale={locale} />
    </>
  );
}
