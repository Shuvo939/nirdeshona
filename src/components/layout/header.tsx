import { Menu } from "lucide-react";

import Link from "@/components/ui/link";

import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import { mainNav } from "@/config/site";
import { getNavTree, type NavSection } from "@/lib/content/queries";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { BrandLogo } from "./brand";
import { DesktopNav, type LinkItem, type NavItem } from "./desktop-nav";
import { HeaderAccount } from "./header-account";
import { LangSwitch } from "./lang-switch";
import { MemberTabBar } from "./member-tab-bar";
import { MobileMenu, type DrawerSection } from "./mobile-menu";
import { NavProgress } from "./nav-progress";

/** Sections grouped under "Resources" in the desktop menu; the rest (but the blog) are "Topics". */
const RESOURCE_SLUGS = new Set(["documents", "quotes", "library"]);

/** Everything both headers (site and community) need: the section tree, labels, quick links. */
export async function headerKit(locale: Locale) {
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

  const drawer: (DrawerSection & NavItem)[] = sections.map((s) => ({
    slug: s.slug,
    href: href(locale, `/${s.slug}`),
    label: bn ? s.nameBn : s.nameEn,
    desc: bn ? s.taglineBn : s.taglineEn,
    icon: s.icon,
    children: s.categories.map((c) => ({
      href: href(locale, `/${s.slug}/${c.slug}`),
      label: bn ? c.nameBn : c.nameEn,
    })),
  }));

  const N = t.nav;
  const feed: LinkItem[] = [
    { href: href(locale, "/community"), label: N.feedHome, desc: N.feedHomeDesc, glyph: "home" },
    ...(sections.some((s) => s.slug === "blog") ? [{ href: href(locale, "/blog"), label: N.posts, desc: N.postsDesc, glyph: "posts" as const }] : []),
    { href: href(locale, "/community/questions"), label: t.social.qa, desc: N.qaDesc, glyph: "qa" },
    { href: href(locale, "/community/groups"), label: t.social.groups, desc: N.groupsDesc, glyph: "groups" },
    { href: href(locale, "/tutors"), label: t.tutors.title, desc: t.tutors.navDesc, glyph: "tutor" },
    { href: href(locale, "/tuition"), label: t.tuition.title, desc: t.tuition.navDesc, glyph: "tuition" },
    { href: href(locale, "/write"), label: N.write, desc: N.writeDesc, glyph: "write" },
  ];
  const T = t.tools;
  const tools: LinkItem[] = [
    { href: href(locale, "/tools/gpa-calculator"), label: T.gpa.short, desc: T.gpa.text, glyph: "gpa" },
    { href: href(locale, "/tools/cgpa-calculator"), label: T.cgpa.short, desc: T.cgpa.text, glyph: "cgpa" },
    { href: href(locale, "/tools/word-counter"), label: T.words.short, desc: T.words.text, glyph: "words" },
    { href: href(locale, "/tools/stopwatch-timer"), label: T.clock.short, desc: T.clock.text, glyph: "clock" },
    { href: href(locale, "/tools/typing-practice"), label: T.typing.short, desc: T.typing.text, glyph: "typing" },
    { href: href(locale, "/tools/photo-resizer"), label: T.resizer.short, desc: T.resizer.text, glyph: "resizer" },
    { href: href(locale, "/tools/cv-maker"), label: T.cv.short, desc: T.cv.text, glyph: "cv" },
    { href: href(locale, "/tools/letter-maker"), label: T.letter.short, desc: T.letter.text, glyph: "letter" },
    { href: href(locale, "/study"), label: N.study, desc: N.studyDesc, glyph: "study" },
  ];
  const topics = drawer.filter((d) => !RESOURCE_SLUGS.has(d.slug) && d.slug !== "blog");
  const resources = drawer.filter((d) => RESOURCE_SLUGS.has(d.slug));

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

  const mobileLabels = {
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
    groups: { articles: N.articles, community: N.community, learn: N.learn, resources: N.resources, tools: N.tools, allTools: N.allTools },
    study: N.study,
    help: t.help.title,
    helpDesc: t.help.text,
    studyDesc: N.studyDesc,
    legal: { privacy: t.footer.privacyShort, terms: t.footer.termsShort, copyright: `© ${formatNumber(new Date().getFullYear(), locale)} ${t.brand}. ${t.footer.rights}` },
  };
  const accountLabels = {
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
    messages: t.messages.title,
    notifications: {
      title: t.community.notifications,
      empty: t.community.noNotifications,
      markAll: t.community.markAllRead,
      viewAll: t.community.viewAll,
    },
  };
  return { t, drawer, topics, resources, feed, tools, searchLabels, quickLinks, mobileLabels, accountLabels };
}

export async function Header({ locale }: { locale: Locale }) {
  const { t, topics, resources, feed, tools, searchLabels, quickLinks, mobileLabels, accountLabels } = await headerKit(locale);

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
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-3 sm:gap-2 sm:px-4 lg:h-[4.5rem] lg:gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg:hidden">
              <MobileMenu
                locale={locale}
                sections={topics}
                resources={resources}
                feed={feed}
                tools={tools}
                loginHref={href(locale, "/login")}
                signupHref={href(locale, "/signup")}
                labels={mobileLabels}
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

          <DesktopNav
            topics={topics}
            resources={resources}
            feed={feed}
            tools={tools}
            toolsHref={href(locale, "/tools")}
            coursesHref={href(locale, "/courses")}
            examsHref={href(locale, "/exams")}
            labels={{ topics: t.nav.topics, topicsLead: t.nav.topicsLead, resources: t.nav.resources, resourcesLead: t.nav.resourcesLead, feed: t.nav.feed, feedLead: t.nav.feedLead, tools: t.nav.tools, toolsLead: t.nav.toolsLead, allTools: t.nav.allTools, courses: t.nav.courses, exams: t.nav.exams, allTopics: t.ui.allTopics }}
          />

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
              labels={accountLabels}
            />
          </div>
        </div>
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
    </>
  );
}

/** Phones, signed in: the bottom tab bar of the main site (rendered after the footer). */
export async function SiteTabBar({ locale }: { locale: Locale }) {
  const { t, topics, resources, feed, tools, mobileLabels } = await headerKit(locale);
  const M = t.me.nav;
  return (
    <MemberTabBar
      locale={locale}
      labels={{ home: M.home, exams: M.exams, review: M.review, feed: M.feed, messages: t.messages.title }}
      menu={
        <MobileMenu
          locale={locale}
          sections={topics}
          resources={resources}
          feed={feed}
          tools={tools}
          loginHref={href(locale, "/login")}
          signupHref={href(locale, "/signup")}
          labels={mobileLabels}
          trigger={{
            className: "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground",
            content: (
              <>
                <Menu className="size-[23px]" strokeWidth={1.9} />
                {M.menu}
              </>
            ),
          }}
        />
      }
    />
  );
}
