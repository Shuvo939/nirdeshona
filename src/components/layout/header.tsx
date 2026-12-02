import { ChevronDown, ClipboardCheck, GraduationCap, LogIn } from "lucide-react";
import Link from "next/link";

import { NotificationBell } from "@/components/community/notification-bell";
import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import { Icon } from "@/components/ui/icon";
import { mainNav } from "@/config/site";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { unreadCount } from "@/lib/community/notify";
import { getNavTree, type NavSection } from "@/lib/content/queries";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

import { BrandMark } from "./brand";
import { LangSwitch } from "./lang-switch";
import { MobileMenu, type DrawerSection } from "./mobile-menu";
import { NavProgress } from "./nav-progress";
import { UserMenu } from "./user-menu";

export async function Header({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const bn = locale === "bn";
  const [user, tree] = await Promise.all([getSessionUser(), getNavTree()]);
  const isStaff = !!user && roleAtLeast(user.role, "teacher");
  const unread = user ? await unreadCount(user.id) : 0;

  // Sections come from the database; the static list keeps the menu usable if it is empty.
  const sections: NavSection[] = tree.length
    ? tree
    : mainNav
        .filter((n) => n.href !== "/exams")
        .map((n) => ({ slug: n.href.slice(1), nameBn: n.bn, nameEn: n.en, taglineBn: null, taglineEn: null, icon: null, categories: [] }));

  const drawer: DrawerSection[] = sections.map((s) => ({
    href: href(locale, `/${s.slug}`),
    label: bn ? s.nameBn : s.nameEn,
    icon: s.icon,
    children: s.categories.map((c) => ({ href: href(locale, `/${s.slug}/${c.slug}`), label: bn ? c.nameBn : c.nameEn })),
  }));

  const searchLabels = {
    search: t.ui.search,
    placeholder: t.ui.searchPlaceholder,
    hint: t.ui.searchHint,
    empty: t.ui.searchEmpty,
    all: t.ui.searchAll,
    searching: t.ui.searching,
    close: t.ui.close,
    kinds: t.ui.kinds,
  };

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.ui.skip}
      </a>
      <NavProgress />
      <header className="sticky top-0 z-40 border-b print:hidden border-border/80 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1 px-2.5 sm:gap-2 sm:px-4 lg:gap-6">
          <div className="flex items-center gap-1 lg:hidden">
            <MobileMenu
              locale={locale}
              sections={drawer}
              examsHref={href(locale, "/exams")}
              coursesHref={href(locale, "/courses")}
              user={user ? { name: user.name, image: user.image } : null}
              loginHref={href(locale, "/login")}
              signupHref={href(locale, "/signup")}
              labels={{
                menu: t.nav.menu,
                close: t.ui.close,
                exams: t.nav.exams,
                courses: t.nav.courses,
                login: t.nav.login,
                signup: t.nav.signup,
                theme: t.ui.theme,
                light: t.ui.light,
                dark: t.ui.dark,
                system: t.ui.system,
                language: t.ui.language,
                search: t.ui.searchPlaceholder,
                dashboard: t.nav.dashboard,
                allTopics: t.ui.allTopics,
                brand: t.brand,
              }}
            />
          </div>

          <Link href={href(locale, "/")} className="flex shrink-0 items-center gap-2" aria-label={t.brand}>
            <BrandMark className="size-8 sm:size-9" />
            <span className={cn("font-display text-[1.2rem] leading-none text-brand-deep sm:text-[1.35rem]", user && "max-[379px]:hidden")}>{t.brand}</span>
          </Link>

          <nav className="relative hidden flex-1 items-center justify-center gap-0.5 lg:flex" aria-label="main">
            {sections.map((s) => (
              <div key={s.slug} className="group">
                <Link
                  href={href(locale, `/${s.slug}`)}
                  className="flex items-center gap-1 rounded-full px-3 py-2 text-[0.95rem] font-medium text-foreground/80 transition hover:bg-muted hover:text-primary"
                >
                  {bn ? s.nameBn : s.nameEn}
                  {s.categories.length > 0 && <ChevronDown className="size-3.5 opacity-60 transition group-hover:rotate-180" />}
                </Link>
                {s.categories.length > 0 && <MegaPanel s={s} locale={locale} allLabel={t.ui.allTopics} />}
              </div>
            ))}
            <Link
              href={href(locale, "/courses")}
              className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.95rem] font-medium text-foreground/80 transition hover:bg-muted hover:text-primary"
            >
              <GraduationCap className="size-4" /> {t.nav.courses}
            </Link>
            <Link
              href={href(locale, "/exams")}
              className="ml-1 flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-2 text-[0.95rem] font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
            >
              <ClipboardCheck className="size-4" /> {t.nav.exams}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <SearchButton label={t.ui.search} />
            <ThemeMenu labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
            <LangSwitch locale={locale} label={t.ui.language} />
            {user && <NotificationBell locale={locale} unread={unread} labels={{ title: t.community.notifications, empty: t.community.noNotifications, markAll: t.community.markAllRead }} />}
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
              <Link
                href={href(locale, "/login")}
                aria-label={t.nav.login}
                className="ml-1 inline-flex size-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-brand-deep sm:size-auto sm:rounded-full sm:px-4 sm:py-2 dark:hover:bg-primary/85"
              >
                <LogIn className="size-4 sm:hidden" />
                <span className="hidden sm:inline">{t.nav.login}</span>
              </Link>
            )}
          </div>
        </div>
      </header>
      <SearchDialog locale={locale} labels={searchLabels} />
    </>
  );
}

function MegaPanel({ s, locale, allLabel }: { s: NavSection; locale: Locale; allLabel: string }) {
  const bn = locale === "bn";
  const cats = s.categories.slice(0, 10);
  const tagline = bn ? s.taglineBn : s.taglineEn;
  return (
    <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2 opacity-0 transition duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
      <div className="flex w-[36rem] overflow-hidden rounded-3xl border border-border bg-card shadow-float">
        <Link href={href(locale, `/${s.slug}`)} className="flex w-52 shrink-0 flex-col justify-between bg-secondary/70 p-5 hover:bg-secondary">
          <span>
            <span className="grid size-11 place-items-center rounded-2xl bg-card text-primary shadow-soft">
              <Icon name={s.icon} section={s.slug} className="size-5" />
            </span>
            <span className="mt-3 block font-display text-xl text-brand-deep">{bn ? s.nameBn : s.nameEn}</span>
            {tagline && <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{tagline}</span>}
          </span>
          <span className="mt-4 text-sm font-semibold text-primary">{allLabel} →</span>
        </Link>
        <ul className="grid flex-1 grid-cols-2 content-start gap-1 p-3">
          {cats.map((c) => (
            <li key={c.slug}>
              <Link href={href(locale, `/${s.slug}/${c.slug}`)} className="block rounded-xl px-3 py-2 text-[0.93rem] text-foreground/85 hover:bg-muted hover:text-primary">
                {bn ? c.nameBn : c.nameEn}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
