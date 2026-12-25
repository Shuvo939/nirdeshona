
import Link from "@/components/ui/link";
import { AskDialog } from "@/components/forum/ask-dialog";

import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import { mainNav } from "@/config/site";
import { getNavLevels, getNavTree, type NavSection } from "@/lib/content/queries";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { SiteLogo } from "./brand";
import { StudyName } from "@/components/social/social-tabs";
import { DesktopNav, type LevelLink, type LinkItem, type NavItem } from "./desktop-nav";
import { CreateMenu } from "@/components/social/create-menu";
import { HeaderAccount } from "./header-account";

import { MemberTabBar } from "./member-tab-bar";
import { TutorSubnav } from "@/components/tutors/tutor-subnav";
import { MobileMenu, type DrawerSection, type MobileMenuData } from "./mobile-menu";
import { NavProgress } from "./nav-progress";

/** Sections grouped under "Resources" in the desktop menu; the rest (but the blog) are "Topics". */
const RESOURCE_SLUGS = new Set(["documents", "quotes", "library"]);

/** Everything both headers (site and community) need: the section tree, labels, quick links. */
/** The "+" menu's items (CreateMenu shows each to the people it's for). */
export function createItems(locale: Locale) {
  const S = getDict(locale).social;
  return [
    { kind: "ask" as const, href: href(locale, "/community/questions/ask"), label: S.ask, desc: S.askDesc, need: "member" as const },
    { kind: "post" as const, href: href(locale, "/community"), label: S.newPost, desc: S.newPostDesc, need: "member" as const },
    { kind: "write" as const, href: href(locale, "/dashboard/studio/writing/new"), label: S.write, desc: S.writeDesc, need: "writer" as const },
    { kind: "group" as const, href: href(locale, "/community/groups"), label: S.groupPost, desc: S.groupPostDesc, need: "member" as const },
    { kind: "quiz" as const, href: href(locale, "/exams/practice"), label: S.quiz, desc: S.quizDesc, need: "member" as const },
    { kind: "question" as const, href: href(locale, "/dashboard/studio/questions/new"), label: S.newQuestion, desc: S.newQuestionDesc, need: "teacher" as const },
    { kind: "exam" as const, href: href(locale, "/dashboard/studio/exams/new"), label: S.newExam, desc: S.newExamDesc, need: "teacher" as const },
    { kind: "work" as const, href: href(locale, "/dashboard/work"), label: S.work, desc: S.workDesc, need: "staff" as const },
  ];
}

export async function headerKit(locale: Locale) {
  const t = getDict(locale);
  const bn = locale === "bn";
  // No session here: the header is part of every cached page. The account loads in the browser.
  const [tree, levelRows] = await Promise.all([getNavTree(), getNavLevels()]);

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
    { href: href(locale, "/tuition"), label: t.tutors.title, desc: t.tutors.navDesc, glyph: "tutor" },
    { href: href(locale, "/tuition"), label: t.tuition.title, desc: t.tuition.navDesc, glyph: "tuition" },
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
  ];
  const X = t.navx;
  const learn: LinkItem[] = [
    { href: href(locale, "/exams"), label: X.allExams, desc: X.allExamsDesc, glyph: "exam" },
    { href: href(locale, "/exams/practice"), label: X.practice, desc: X.practiceDesc, glyph: "practice" },
    { href: href(locale, "/circulars"), label: X.circulars, desc: X.circularsDesc, glyph: "circular" },
    { href: href(locale, "/courses"), label: t.nav.courses, desc: t.shell.coursesDesc, glyph: "course" },
    { href: href(locale, "/ict"), label: t.ict.title, desc: t.ict.menuDesc, glyph: "practice" },
    { href: href(locale, "/study"), label: N.study, desc: N.studyDesc, glyph: "study" },
    { href: href(locale, "/exams/join"), label: X.join, desc: X.joinDesc, glyph: "join" },
    { href: href(locale, "/institutions"), label: X.institutions, desc: X.institutionsDesc, glyph: "institution" },
    { href: href(locale, "/leaderboard"), label: X.leaderboard, desc: X.leaderboardDesc, glyph: "leaderboard" },
    { href: href(locale, "/dashboard/results"), label: X.results, desc: X.resultsDesc, glyph: "results" },
  ];
  const levels: LevelLink[] = levelRows.map((l) => ({ href: href(locale, `/exams?level=${l.id}`), label: bn ? l.nameBn : l.nameEn }));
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
    remove: t.ui.searchRemove,
  };
  const quickLinks = [
    ...drawer.slice(0, 4).map((d) => ({ href: d.href, label: d.label, desc: d.desc, icon: "section" as const })),
    { href: href(locale, "/exams"), label: t.nav.exams, desc: t.shell.examsDesc, icon: "exam" as const },
    { href: href(locale, "/courses"), label: t.nav.courses, desc: t.shell.coursesDesc, icon: "course" as const },
    { href: href(locale, "/ict"), label: t.ict.title, desc: t.ict.menuDesc, icon: "course" as const },
  ];

  const mobileLabels: MobileMenuData["labels"] = {
    customize: t.custom.open,
    studio: t.userMenu.studio,
    work: t.userMenu.work,
    memberRoles: t.userMenu.memberRoles,
    items: t.custom.items,
    menu: t.shell.openMenu,
    menuTitle: t.nav.menu,
    close: t.shell.closeMenu,
    login: t.nav.login,
    theme: t.ui.theme,
    light: t.ui.light,
    dark: t.ui.dark,
    system: t.ui.system,
    language: t.ui.language,
    search: t.ui.searchPlaceholder,
    dashboard: t.nav.dashboard,
    profile: t.nav.profile,
    myProfile: t.dashboard.groups.viewProfile,
    admin: t.nav.admin,
    brand: t.brand,
    help: t.help.title,
    helpDesc: t.help.text,
    x: { tabs: X.tabs, startExam: X.startExam, learnLead: X.learnLead, byLevel: X.byLevel, resources: N.resources, tools: N.tools, allTools: N.allTools, help: X.help },
    shell: t.shell,
    legal: { privacy: t.footer.privacyShort, terms: t.footer.termsShort, copyright: `© ${formatNumber(new Date().getFullYear(), locale)} ${t.brand}. ${t.footer.rights}` },
  };
  /** Props for every MobileMenu (header button, bottom-bar tab, community header). */
  const menuData: MobileMenuData = {
    locale,
    learn,
    levels,
    sections: topics,
    resources,
    feed,
    tools,
    loginHref: href(locale, "/login"),
    signupHref: href(locale, "/signup"),
    labels: mobileLabels,
  };
  const accountLabels = {
    login: t.nav.login,
    language: t.ui.language,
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
      all: t.community.bellAll,
      unreadTab: t.community.bellUnread,
      newer: t.community.bellNew,
      earlier: t.community.bellEarlier,
      settings: t.community.bellSettings,
      remove: t.community.bellRemove,
      markRead: t.community.bellMarkRead,
      close: t.community.bellClose,
      noUnread: t.community.bellNoUnread,
      markAllText: t.community.bellAllText,
    },
  };
  return { t, drawer, learn, levels, topics, resources, feed, tools, searchLabels, quickLinks, menuData, accountLabels };
}

export async function Header({ locale }: { locale: Locale }) {
  const { t, learn, levels, topics, resources, feed, tools, searchLabels, quickLinks, menuData, accountLabels } = await headerKit(locale);
  const N = t.nav;
  const X = t.navx;

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        {t.ui.skip}
      </a>
      <NavProgress />
      <header data-site-header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1 px-3 sm:gap-2 sm:px-4 lg:h-[4.5rem] lg:gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg:hidden">
              <MobileMenu {...menuData} />
            </div>
            <Link href={href(locale, "/")} className="flex shrink-0 items-center" aria-label={t.brand}>
              <SiteLogo className="h-12 -translate-y-1" alt={t.brand} />
            </Link>
            <StudyName locale={locale} label={t.custom.items.study} />
          </div>

          <DesktopNav
            learn={learn}
            levels={levels}
            topics={topics}
            resources={resources}
            feed={feed}
            tools={tools}
            toolsHref={href(locale, "/tools")}
            examsHref={href(locale, "/exams")}
            labels={{
              learn: X.learn,
              learnLead: X.learnLead,
              byLevel: X.byLevel,
              topics: N.topics,
              topicsLead: N.topicsLead,
              community: X.community,
              feedLead: N.feedLead,
              more: X.more,
              moreLead: X.moreLead,
              resources: N.resources,
              tools: N.tools,
              allTools: N.allTools,
              allExams: X.allExams,
              startExam: X.startExam,
            }}
          />

          {/* Phones and small laptops: search, language and account only — the theme lives in the menu, the account card and the footer. */}
          <div className="flex shrink-0 items-center gap-1.5">
            <CreateMenu label={t.social.create} items={createItems(locale)} membersOnly />
            <SearchButton label={t.ui.search} />
            <ThemeMenu className="hidden xl:block" labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
            <HeaderAccount locale={locale} labels={accountLabels} />
          </div>
        </div>
        {/* The tutor section's own tabs (only on tutor and tuition pages). */}
        <TutorSubnav locale={locale} labels={{ title: t.tutors.title, find: t.tutors.findTutors, tuition: t.tuition.title, post: t.tuition.post, mine: t.tuition.mine, join: t.tutors.become }} />
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
      <AskDialog locale={locale} L={t.qa} loginLabel={t.nav.login} />
    </>
  );
}

/** Phones: the bottom tab bar of the main site, for guests and members (rendered after the footer). */
export async function SiteTabBar({ locale }: { locale: Locale }) {
  const { t } = await headerKit(locale);
  const M = t.me.nav;
  return (
    <MemberTabBar
      locale={locale}
      labels={{ home: M.home, guestHome: t.navx.home, feed: M.feed, messages: t.messages.title, login: t.nav.login, profile: t.nav.profile, items: t.custom.items }}
    />
  );
}
