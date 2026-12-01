import Link from "next/link";

import { mainNav } from "@/config/site";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { LangSwitch } from "./lang-switch";
import { MobileMenu } from "./mobile-menu";
import { UserMenu } from "./user-menu";

export async function Header({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const user = await getSessionUser();
  const links = mainNav.map((n) => ({ href: href(locale, n.href), label: locale === "bn" ? n.bn : n.en }));
  const isStaff = !!user && roleAtLeast(user.role, "teacher");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2 lg:hidden">
          <MobileMenu links={links} label={t.nav.menu} locale={locale} />
        </div>

        <Link href={href(locale, "/")} className="flex items-center gap-2" aria-label={t.brand}>
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">ন</span>
          <span className="text-xl font-bold text-brand-deep">{t.brand}</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3 py-1.5 text-[0.95rem] font-medium text-foreground/80 hover:bg-secondary hover:text-primary">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LangSwitch locale={locale} />
          {user ? (
            <UserMenu
              name={user.name}
              image={user.image}
              links={[
                { href: href(locale, "/dashboard"), label: t.nav.dashboard },
                { href: href(locale, "/account"), label: t.nav.profile },
                ...(isStaff ? [{ href: href(locale, "/admin"), label: t.nav.admin }] : []),
              ]}
              logoutLabel={t.nav.logout}
              homeHref={href(locale, "/")}
            />
          ) : (
            <Link href={href(locale, "/login")} className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-brand-deep">
              {t.nav.login}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
