import { ExternalLink, LifeBuoy, MessageCircleHeart, Settings } from "@/components/icons";

import { AppMark } from "@/components/layout/brand";

import { LangSwitch } from "@/components/layout/lang-switch";
import { ThemeMenu } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import { progress } from "@/content/progress";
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
  const tile = "flex items-center gap-3 rounded-2xl bg-muted/60 px-3.5 py-3 text-sm font-semibold transition hover:bg-muted";
  const ico = "grid size-9 shrink-0 place-items-center rounded-full bg-card shadow-soft";
  const small = "hover:text-foreground hover:underline";
  return (
    <footer data-dash-footer className="mt-2 border-t sm:mt-8 border-border bg-card print:hidden">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:py-8">
        <DashShortcuts locale={locale} labels={t.custom.items} title={S.shortcuts} edit={S.editShortcuts} empty={S.noShortcuts} />
        {/* The few ways on: settings, help, Disha and the main site — as tiles, like LinkedIn's / Facebook's menu. */}
        <nav aria-label={S.settings} className="grid grid-cols-2 gap-2 border-t border-border pt-5 lg:grid-cols-4">
          <Link href={href(locale, "/account")} className={tile}>
            <span className={ico}><Settings className="size-4" /></span> {S.settings}
          </Link>
          <Link href={href(locale, "/help")} className={tile}>
            <span className={ico}><LifeBuoy className="size-4" /></span> {S.help}
          </Link>
          <SathiLink className={tile} label={S.askSathi} icon={<span className={ico}><MessageCircleHeart className="size-4" /></span>} />
          <Link href={href(locale, "/")} className={tile}>
            <span className={ico}><ExternalLink className="size-4" /></span> {S.backToSite}
          </Link>
        </nav>
        {/* Small print, centred (LinkedIn-style), then the brand and language / theme. */}
        <div className="flex flex-col items-center gap-3 border-t border-border pt-5 text-center text-xs text-muted-foreground">
          <p className="flex flex-wrap justify-center gap-x-3 gap-y-1">
            <Link href={href(locale, "/about")} className={small}>{t.footer.about}</Link>
            <Link href={href(locale, "/progress")} className={small}>{progress[locale].link}</Link>
            <Link href={href(locale, "/privacy")} className={small}>{S.privacy}</Link>
            <Link href={href(locale, "/terms")} className={small}>{S.terms}</Link>
            <Link href={href(locale, "/contact")} className={small}>{t.footer.contact}</Link>
            <Link href={href(locale, "/pricing")} className={small}>{t.footer.pricing}</Link>
          </p>
          {/* Brand on the left, theme and language on the right — one row. */}
          <div className="flex w-full items-center justify-between gap-3">
            <p className="flex items-center gap-2">
              <AppMark className="size-5" alt="" /> <span className="font-semibold text-foreground/80">{t.brand}</span> © {formatNumber(new Date().getFullYear(), locale)}
            </p>
            <div className="flex items-center gap-1">
              <ThemeMenu up end labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
              <LangSwitch up end locale={locale} label={t.ui.language} />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
