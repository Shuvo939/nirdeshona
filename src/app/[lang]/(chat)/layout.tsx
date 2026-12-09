import { Header, SiteTabBar } from "@/components/layout/header";
import { isLocale } from "@/lib/i18n/config";

/** Messages: the site header and phone tab bar, no footer (the chat fills the screen). */
export default async function ChatLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <Header locale={locale} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteTabBar locale={locale} />
    </>
  );
}
