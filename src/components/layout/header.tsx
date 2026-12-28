
import Link from "@/components/ui/link";

import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { ThemeMenu } from "@/components/theme/theme";
import { mainNav } from "@/config/site";
import { getNavLevels, getNavTree, type NavSection } from "@/lib/content/queries";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { SiteLogo } from "./brand";
import { StudyName } from "@/components/social/social-tabs";
import { DesktopNav, type LevelLink, type LinkItem, type MoreGroup } from "./desktop-nav";
import { CreateMenu } from "@/components/social/create-menu";
import { HeaderAccount } from "./header-account";

import { MemberTabBar } from "./member-tab-bar";
import { MobileMenu, type MobileMenuData } from "./mobile-menu";
import { NavProgress } from "./nav-progress";

/** Everything both headers (site and community) need: the section tree, labels, quick links. */
/** The "+" menu's items (CreateMenu shows each to the people it's for). */
export function createItems(locale: Locale) {
  const S = getDict(locale).social;
  return [
    { kind: "post" as const, href: href(locale, "/community?post=1"), label: S.newPost, desc: S.newPostDesc, need: "member" as const },
    { kind: "write" as const, href: href(locale, "/dashboard/studio/writing/new"), label: S.write, desc: S.writeDesc, need: "writer" as const },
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

  const drawer = sections.map((s) => ({ slug: s.slug, href: href(locale, `/${s.slug}`), label: bn ? s.nameBn : s.nameEn, desc: bn ? s.taglineBn : s.taglineEn }));

  const N = t.nav;
  const X = t.navx;
  const feed: LinkItem[] = [
    { href: href(locale, "/community"), label: N.feedHome, desc: N.feedHomeDesc, glyph: "home" },
    ...(sections.some((s) => s.slug === "blog") ? [{ href: href(locale, "/blog"), label: t.social.blog, desc: N.postsDesc, glyph: "posts" as const }] : []),
    { href: href(locale, "/community/groups"), label: t.social.groups, desc: N.groupsDesc, glyph: "groups" },
    { href: href(locale, "/leaderboard"), label: X.leaderboard, desc: X.leaderboardDesc, glyph: "leaderboard" },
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
  const learn: LinkItem[] = [
    { href: href(locale, "/exams"), label: X.allExams, desc: X.allExamsDesc, glyph: "exam" },
    { href: href(locale, "/exams/practice"), label: X.practice, desc: X.practiceDesc, glyph: "practice" },
    { href: href(locale, "/circulars"), label: X.circulars, desc: X.circularsDesc, glyph: "circular" },
    { href: href(locale, "/courses"), label: t.nav.courses, desc: t.shell.coursesDesc, glyph: "course" },
    { href: href(locale, "/ict"), label: t.ict.title, desc: t.ict.menuDesc, glyph: "practice" },
    { href: href(locale, "/study"), label: N.study, desc: N.studyDesc, glyph: "study" },
    { href: href(locale, "/exams/join"), label: X.join, desc: X.joinDesc, glyph: "join" },
    { href: href(locale, "/institutions"), label: X.institutions, desc: X.institutionsDesc, glyph: "institution" },
    { href: href(locale, "/dashboard/results"), label: X.results, desc: X.resultsDesc, glyph: "results" },
  ];
  const levels: LevelLink[] = levelRows.map((l) => ({ href: href(locale, `/exams?level=${l.id}`), label: bn ? l.nameBn : l.nameEn }));
  // "More": whatever is not learning, community or a tool. Documents and quotes only while their section is on.
  const on = new Set(sections.map((s) => s.slug));
  const nameOf = (slug: string) => drawer.find((d) => d.slug === slug)?.label ?? "";
  const D = X.moreDesc;
  const F = t.footer;
  const to = (path: string, label: string, desc: string, glyph: LinkItem["glyph"]): LinkItem => ({ href: href(locale, path), label, desc, glyph });
  const more: MoreGroup[] = [
    {
      title: X.moreGroups.useful,
      links: [
        ...(on.has("documents") ? [to("/documents", nameOf("documents"), D.documents, "document")] : []),
        ...(on.has("quotes") ? [to("/quotes", nameOf("quotes"), D.quotes, "quote")] : []),
        to("/notices", t.notices.title, D.notices, "notice"),
        to("/surveys", t.surveys.title, D.surveys, "survey"),
      ],
    },
    {
      title: X.moreGroups.help,
      links: [
        to("/help", t.help.title, D.help, "help"),
        to("/docs", t.docs.title, D.docs, "docs"),
        to("/faq", F.faq, D.faq, "faq"),
        to("/contact", F.contact, D.contact, "contact"),
      ],
    },
    {
      title: X.moreGroups.about,
      links: [
        to("/about", F.about, D.about, "about"),
        to("/pricing", F.pricing, D.pricing, "pricing"),
        to("/work-with-us", t.work.title, D.work, "work"),
        to("/contact?topic=report", F.report, D.report, "report"),
      ],
    },
  ];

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
    x: { tabs: X.tabs, startExam: X.startExam, learnLead: X.learnLead, byLevel: X.byLevel, allTools: N.allTools },
    shell: t.shell,
    legal: { privacy: t.footer.privacyShort, terms: t.footer.termsShort, copyright: `© ${formatNumber(new Date().getFullYear(), locale)} ${t.brand}. ${t.footer.rights}` },
  };
  /** Props for every MobileMenu (header button, bottom-bar tab, community header). */
  const menuData: MobileMenuData = {
    locale,
    learn,
    levels,
    feed,
    tools,
    more,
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
  return { t, learn, levels, feed, tools, more, searchLabels, quickLinks, menuData, accountLabels };
}

export async function Header({ locale }: { locale: Locale }) {
  const { t, learn, levels, feed, tools, more, searchLabels, quickLinks, menuData, accountLabels } = await headerKit(locale);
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
        <div className="mx-auto flex h-(--header-h) max-w-7xl items-center justify-between gap-1 px-3 sm:gap-2 sm:px-4 lg:gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg:hidden">
              <MobileMenu {...menuData} />
            </div>
            <Link href={href(locale, "/")} className="flex shrink-0 items-center" aria-label={t.brand}>
              <SiteLogo className="h-9 -translate-y-[7px] lg:-translate-y-[5px]" alt={t.brand} />
            </Link>
            <StudyName locale={locale} label={t.custom.items.study} />
          </div>

          <DesktopNav
            learn={learn}
            levels={levels}
            feed={feed}
            tools={tools}
            more={more}
            toolsHref={href(locale, "/tools")}
            examsHref={href(locale, "/exams")}
            labels={{
              learn: X.learn,
              learnLead: X.learnLead,
              byLevel: X.byLevel,
              community: X.community,
              feedLead: N.feedLead,
              more: X.more,
              moreLead: X.moreLead,
              tools: X.tools,
              toolsLead: N.toolsLead,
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
      </header>
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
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
      labels={{ home: M.home, guestHome: t.navx.home, feed: M.feed, messages: t.messages.tab, login: t.nav.login, profile: t.nav.profile, items: t.custom.items }}
    />
  );
}
