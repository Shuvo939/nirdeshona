import { Footer } from "@/components/layout/footer";
import { Header, SiteTabBar } from "@/components/layout/header";
import { isLocale } from "@/lib/i18n/config";

/** The main site: full header, page, footer. The community has its own shell in (social). */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <Header locale={locale} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer locale={locale} />
      <SiteTabBar locale={locale} />
    </>
  );
}
