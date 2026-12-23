import { Bell, ExternalLink, LifeBuoy, MessageCircleHeart, Settings, SlidersHorizontal } from "lucide-react";

import { LangSwitch } from "@/components/layout/lang-switch";
import { ThemeMenu } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { DashShortcuts } from "./dash-shortcuts";
import { SathiLink } from "./sathi-link";

/**
 * The dashboard's own footer: the member's shortcuts first (what they use most), then their
 * settings, help and the way back to the main site. Short on purpose — no site map here.
 */
export function DashFooter({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const S = t.dshell;
  const row = "flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold leading-snug transition hover:bg-muted";
  return (
    <footer data-dash-footer className="mt-10 border-t border-border bg-card print:hidden">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:py-8">
        <DashShortcuts locale={locale} labels={t.custom.items} title={S.shortcuts} edit={S.editShortcuts} empty={S.noShortcuts} />
        <nav aria-label={S.settings} className="grid grid-cols-2 gap-1 border-t border-border pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <Link href={href(locale, "/dashboard/customize")} className={row}>
            <SlidersHorizontal className="size-4 shrink-0" /> {S.customize}
          </Link>
          <Link href={href(locale, "/account")} className={row}>
            <Settings className="size-4 shrink-0" /> {S.settings}
          </Link>
          <Link href={href(locale, "/dashboard/notifications/settings")} className={row}>
            <Bell className="size-4 shrink-0" /> <span className="leading-snug">{S.notifySettings}</span>
          </Link>
          <Link href={href(locale, "/help")} className={row}>
            <LifeBuoy className="size-4 shrink-0" /> {S.help}
          </Link>
          <SathiLink className={row} label={S.askSathi} icon={<MessageCircleHeart className="size-4 shrink-0" />} />
          <Link href={href(locale, "/")} className={row}>
            <ExternalLink className="size-4 shrink-0" /> {S.backToSite}
          </Link>
        </nav>
        <div className="flex flex-col gap-3 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            {S.footerNote} © {formatNumber(new Date().getFullYear(), locale)} {t.brand} ·{" "}
            <Link href={href(locale, "/privacy")} className="hover:text-foreground hover:underline">
              {S.privacy}
            </Link>{" "}
            ·{" "}
            <Link href={href(locale, "/terms")} className="hover:text-foreground hover:underline">
              {S.terms}
            </Link>
          </p>
          <div className="flex items-center gap-1">
            <ThemeMenu up labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
            <LangSwitch locale={locale} label={t.ui.language} />
          </div>
        </div>
      </div>
    </footer>
  );
}
