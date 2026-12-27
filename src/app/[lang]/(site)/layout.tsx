import { AdSlot } from "@/components/ads/ad-slot";
import { Footer } from "@/components/layout/footer";
import { Header, SiteTabBar } from "@/components/layout/header";
import { TopStrip } from "@/components/layout/top-strip";
import { isLocale } from "@/lib/i18n/config";

/** The main site: full header, page, footer. The community has its own shell in (social). */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <TopStrip locale={locale} />
      <Header locale={locale} />
      <main id="main" className="nd-phone-edge flex-1">
        {children}
      </main>
      <div data-footer-ad>
        <AdSlot slot="footer" className="px-4 pb-8 pt-2" />
      </div>
      <Footer locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
