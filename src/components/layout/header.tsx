import { ChevronDown, ClipboardCheck, GraduationCap } from "lucide-react";
import Link from "@/components/ui/link";

import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import { Icon } from "@/components/ui/icon";
import { mainNav } from "@/config/site";
import { getNavTree, type NavSection } from "@/lib/content/queries";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { BrandLogo } from "./brand";
import { HeaderAccount } from "./header-account";
import { LangSwitch } from "./lang-switch";
import { MobileMenu, type DrawerSection } from "./mobile-menu";
import { NavProgress } from "./nav-progress";

export async function Header({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const bn = locale === "bn";
  // No session here: the header is part of every cached page. The account loads in the browser.
  const tree = await getNavTree();

  // Sections come from the database; the static list keeps the menu usable if it is empty.
  const sections: NavSection[] = tree.length
    ? tree
    : mainNav
        .filter((n) => n.href !== "/exams")
        .map((n) => ({
          slug: n.href.slice(1),
          nameBn: n.bn,
          nameEn: n.en,
          taglineBn: null,
          taglineEn: null,
          icon: null,
          categories: [],
        }));

  const drawer: DrawerSection[] = sections.map((s) => ({
    href: href(locale, `/${s.slug}`),
    label: bn ? s.nameBn : s.nameEn,
    desc: bn ? s.taglineBn : s.taglineEn,
    icon: s.icon,
    children: s.categories.map((c) => ({
      href: href(locale, `/${s.slug}/${c.slug}`),
      label: bn ? c.nameBn : c.nameEn,
    })),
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
    quick: t.ui.searchQuick,
    recent: t.ui.searchRecent,
    cancel: t.ui.searchCancel,
    clear: t.ui.searchClear,
    noFor: t.ui.searchNoFor,
    tryOther: t.ui.searchTry,
    navigate: t.ui.searchNav,
    open: t.ui.searchOpen,
    anywhere: t.ui.searchAnywhere,
    or: t.ui.searchOr,
    clearAll: t.ui.searchClearAll,
    remove: t.ui.searchRemove,
  };
  const quickLinks = [
    ...drawer.slice(0, 4).map((d) => ({ href: d.href, label: d.label, desc: d.desc, icon: "section" as const })),
    { href: href(locale, "/exams"), label: t.nav.exams, desc: t.shell.examsDesc, icon: "exam" as const },
    { href: href(locale, "/courses"), label: t.nav.courses, desc: t.shell.coursesDesc, icon: "course" as const },
  ];

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        {t.ui.skip}
      </a>
      <NavProgress />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-3 sm:gap-2 sm:px-4 xl:h-[4.5rem] xl:gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="xl:hidden">
              <MobileMenu
                locale={locale}
                sections={drawer}
                loginHref={href(locale, "/login")}
                signupHref={href(locale, "/signup")}
                labels={{
                  menu: t.shell.openMenu,
                  close: t.shell.closeMenu,
                  exams: t.nav.exams,
                  courses: t.nav.courses,
                  login: t.nav.login,
                  theme: t.ui.theme,
                  light: t.ui.light,
                  dark: t.ui.dark,
                  system: t.ui.system,
                  language: t.ui.language,
                  search: t.ui.searchPlaceholder,
                  dashboard: t.nav.dashboard,
                  profile: t.nav.profile,
                  admin: t.nav.admin,
                  brand: t.brand,
                  shell: t.shell,
                  legal: { privacy: t.footer.privacyShort, terms: t.footer.termsShort, copyright: `© ${formatNumber(new Date().getFullYear(), locale)} ${t.brand}. ${t.footer.rights}` },
                }}
              />
            </div>
            <Link
              href={href(locale, "/")}
              className="flex shrink-0 items-center"
              aria-label={t.brand}
            >
              <BrandLogo className="h-12 -translate-y-1" alt={t.brand} />
            </Link>
          </div>

          <nav
            className="relative hidden flex-1 items-center justify-center gap-0.5 xl:flex"
            aria-label="main"
          >
            {sections.map((s) => (
              <div key={s.slug} className="group">
                <Link
                  href={href(locale, `/${s.slug}`)}
                  className="flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.93rem] font-medium text-foreground/75 transition hover:bg-muted hover:text-foreground"
                >
                  {bn ? s.nameBn : s.nameEn}
                  {s.categories.length > 0 && (
                    <ChevronDown className="size-3.5 opacity-60 transition group-hover:rotate-180" />
                  )}
                </Link>
                {s.categories.length > 0 && (
                  <MegaPanel s={s} locale={locale} allLabel={t.ui.allTopics} />
                )}
              </div>
            ))}
            <Link
              href={href(locale, "/courses")}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.93rem] font-medium text-foreground/75 transition hover:bg-muted hover:text-foreground"
            >
              <GraduationCap className="size-4" /> {t.nav.courses}
            </Link>
            <Link
              href={href(locale, "/exams")}
              className="ml-1 flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-[0.95rem] font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <ClipboardCheck className="size-4" /> {t.nav.exams}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <SearchButton label={t.ui.search} />
            <ThemeMenu
              labels={{
                theme: t.ui.theme,
                light: t.ui.light,
                dark: t.ui.dark,
                system: t.ui.system,
              }}
            />
            <LangSwitch locale={locale} label={t.ui.language} />
            <HeaderAccount
              locale={locale}
              labels={{
                login: t.nav.login,
                menu: {
                  myAccount: t.shell.myAccount,
                  dashboard: t.nav.dashboard,
                  dashboardDesc: t.shell.dashboardDesc,
                  profile: t.nav.profile,
                  profileDesc: t.shell.profileDesc,
                  admin: t.nav.admin,
                  adminDesc: t.shell.adminDesc,
                  support: t.shell.support,
                  supportDesc: t.shell.supportDesc,
                  logout: t.nav.logout,
                  logoutTitle: t.shell.logoutTitle,
                  logoutText: t.shell.logoutText,
                  cancel: t.shell.cancel,
                  close: t.ui.close,
                  roles: t.shell.roles,
                  more: t.userMenu,
                  theme: { theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system },
                  language: t.ui.language,
                },
                notifications: {
                  title: t.community.notifications,
                  empty: t.community.noNotifications,
                  markAll: t.community.markAllRead,
                  viewAll: t.community.viewAll,
                },
              }}
            />
          </div>
        </div>
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
    </>
  );
}

function MegaPanel({
  s,
  locale,
  allLabel,
}: {
  s: NavSection;
  locale: Locale;
  allLabel: string;
}) {
  const bn = locale === "bn";
  const cats = s.categories.slice(0, 10);
  const tagline = bn ? s.taglineBn : s.taglineEn;
  return (
    <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2 opacity-0 transition duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
      <div className="flex w-[36rem] overflow-hidden rounded-3xl border border-border bg-card shadow-float">
        <Link
          href={href(locale, `/${s.slug}`)}
          className="flex w-52 shrink-0 flex-col justify-between bg-secondary/70 p-5 hover:bg-secondary"
        >
          <span>
            <span className="grid size-11 place-items-center rounded-2xl bg-card text-primary shadow-soft">
              <Icon name={s.icon} section={s.slug} className="size-5" />
            </span>
            <span className="mt-3 block font-display text-xl text-brand-deep">
              {bn ? s.nameBn : s.nameEn}
            </span>
            {tagline && (
              <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                {tagline}
              </span>
            )}
          </span>
          <span className="mt-4 text-sm font-semibold text-primary">
            {allLabel} →
          </span>
        </Link>
        <ul className="grid flex-1 grid-cols-2 content-start gap-1 p-3">
          {cats.map((c) => (
            <li key={c.slug}>
              <Link
                href={href(locale, `/${s.slug}/${c.slug}`)}
                className="block rounded-xl px-3 py-2 text-[0.93rem] text-foreground/85 hover:bg-muted hover:text-primary"
              >
                {bn ? c.nameBn : c.nameEn}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
