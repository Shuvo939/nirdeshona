import { AdSlot } from "@/components/ads/ad-slot";
import { AreaShell } from "@/components/layout/area-shell";
import { areaParts } from "@/components/layout/areas";
import { Footer } from "@/components/layout/footer";
import { Header, SiteTabBar } from "@/components/layout/header";
import { TopStrip } from "@/components/layout/top-strip";
import { isLocale } from "@/lib/i18n/config";

/** The main site: full header, page (beside its area's sidebars on computers), footer. The community has its own shell in (social). */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <TopStrip locale={locale} />
      <Header locale={locale} />
      <main id="main" className="nd-phone-edge flex-1">
        <AreaShell areas={await areaParts(locale)}>{children}</AreaShell>
      </main>
      <div data-footer-ad>
        <AdSlot slot="footer" className="px-4 pb-8 pt-2" />
      </div>
      <Footer locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
