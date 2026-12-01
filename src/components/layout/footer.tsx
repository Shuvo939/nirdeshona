import Link from "next/link";

import { mainNav, services } from "@/config/site";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="text-xl font-bold text-brand-deep">{t.brand}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t.tagline}</p>
        </div>
        <nav className="grid grid-cols-2 gap-2 text-sm">
          {mainNav.map((n) => (
            <Link key={n.href} href={href(locale, n.href)} className="text-foreground/80 hover:text-primary">
              {locale === "bn" ? n.bn : n.en}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-2 text-sm">
          {services.map((s) => (
            <a key={s.key} href={s.href} className="text-foreground/80 hover:text-primary">
              {locale === "bn" ? s.titleBn : s.titleEn}
              {!s.live && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-warning">{t.home.soon}</span>}
            </a>
          ))}
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {formatNumber(year, locale)} {t.brand} · {t.footer.rights}
      </div>
    </footer>
  );
}
