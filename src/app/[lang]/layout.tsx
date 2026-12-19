import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import "../globals.css";

import { PrefsProvider } from "@/components/account/prefs-provider";
import { AccountProvider } from "@/components/account/account-provider";
import { LiveProvider } from "@/components/live/live-provider";
import { SathiDock } from "@/components/help/sathi-dock";
import { ChatDock } from "@/components/messages/chat-dock";
import { WebVitals } from "@/components/analytics/web-vitals";
import { LoginDialog } from "@/components/auth/login-dialog";
import { ModerationLabels } from "@/components/moderation/text-hint";
import { ReportDialog } from "@/components/report/report-dialog";
import { themeInitScript } from "@/components/theme/init-script";
import { uiInitScript } from "@/lib/prefs/defs";
import { site } from "@/config/site";
import { accountInitScript } from "@/lib/auth/cookies";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

// Upper bound for every cached page below (pages can ask for less). Pages that read the
// session (dashboard, exams, admin …) stay dynamic.
export const revalidate = 86400;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return {
    metadataBase: new URL(site.url),
    title: { default: `${t.brand} — ${t.tagline}`, template: `%s · ${t.brand}` },
    description: t.home.heroText,
    // No site-wide hreflang: pages that have a true counterpart declare it themselves (home, posts).
    applicationName: t.brand,
    // Installed to the home screen (manifest.ts): full screen, and on iPhone the only way to get web push.
    appleWebApp: { capable: true, title: t.brand, statusBarStyle: "default" },
    openGraph: { siteName: t.brand, locale: lang === "en" ? "en_US" : "bn_BD", type: "website" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript + accountInitScript + uiInitScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <AccountProvider>
          <PrefsProvider>
          <LiveProvider>
            <ModerationLabels labels={getDict(lang).moderation}>
              <ChatDock locale={lang} L={getDict(lang).messages} agent={getDict(lang).help.agent}>
                {children}
              </ChatDock>
            </ModerationLabels>
            <SathiDock locale={lang} labels={getDict(lang).help.agent} />
            <WebVitals />
            <LoginDialog locale={lang} t={getDict(lang).auth} />
            <ReportDialog labels={getDict(lang).report} />
          </LiveProvider>
          </PrefsProvider>
        </AccountProvider>
      </body>
    </html>
  );
}
