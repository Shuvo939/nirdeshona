import { TopStrip } from "@/components/layout/top-strip";
import { SocialHeader } from "@/components/social/social-header";
import { isLocale } from "@/lib/i18n/config";

/** The community (feed, Q&A, groups, blog): its own header and phone tab bar, no footer. */
export default async function SocialLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <>
      <TopStrip locale={locale} />
      <SocialHeader locale={locale} />
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}
