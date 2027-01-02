import {
  ImagePlus,
  Activity,
  Bot,
  BellRing,
  Briefcase,
  Vote,
  UserRoundSearch,
  CalendarHeart,
  ChartNoAxesColumn,
  ClipboardCheck,
  Copy,
  LayoutTemplate,
  ScrollText,
  CheckCheck,
  Layers,
  Megaphone,
  Rocket,
  Power,
  Sparkles,
  ClipboardList, Coins, Receipt,
  FileText,
  Flag,
  FolderTree,
  Gauge,
  Gem, Gift,
  GraduationCap,
  House,
  Images,
  Inbox,
  KeyRound,
  LifeBuoy,
  Lightbulb,
  ListChecks,
  Mail,
  MessageCircleQuestion,
  Library,
  MessageSquare,
  Network,
  NotebookPen,
  PenLine,
  Puzzle,
  Quote,
  SearchCheck,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
  type LucideIcon,
} from "@/components/icons";

import { TINTS } from "@/lib/content/tint";

/** Who sees what: teachers get exams, editors also content and community, admins also the system, owners usage. */
/** staff: platform staff (not an instructor, who is a teacher through a member role and works on their own things). */
export type AdminAccess = { content: boolean; admin: boolean; owner: boolean; staff?: boolean };
type Need = "teacher" | "staff" | "editor" | "admin" | "owner";

/** `also`: other path prefixes that belong to this page . */
export type AdminLink = { href: string; label: string; icon: LucideIcon; need: Need; keywords?: string; also?: string[] };
/** One area of the menu: a single row, or a row that opens its pages. `under`: the small heading it stands below. */
export type AdminGroup = { title: string; icon: LucideIcon; under: string; links: AdminLink[] };

/**
 * The admin area. Every kind of work is one row of the menu (so the whole menu fits one screen) and
 * its pages open under it; the open page's area is always open. The sidebar, the phone drawer, the
 * row of pages above each title on phones and the "Jump to" dialog all read this.
 */
export const ADMIN_GROUPS: AdminGroup[] = [
  { title: "Dashboard", icon: Gauge, under: "", links: [{ href: "", label: "Dashboard", icon: Gauge, need: "teacher", keywords: "overview home stats" }] },
  { title: "Insights", icon: Lightbulb, under: "", links: [{ href: "/insights", label: "Insights", icon: Lightbulb, need: "editor", keywords: "analytics traffic" }] },
  { title: "Inbox", icon: Inbox, under: "", links: [{ href: "/inbox", label: "Inbox", icon: Inbox, need: "editor", keywords: "contact messages" }] },
  {
    title: "Questions",
    icon: ListChecks,
    under: "Learning",
    links: [
      { href: "/questions", label: "Question bank", icon: ListChecks, need: "teacher", keywords: "mcq import csv" },
      { href: "/questions/review", label: "Question review", icon: CheckCheck, need: "staff", keywords: "approve publish ai checked queue" },
      { href: "/questions/checks", label: "Marking checks", icon: ListChecks, need: "staff", keywords: "rubric checks written answers approve draft marks grade" },
      { href: "/questions/explanations", label: "Explanations", icon: Lightbulb, need: "staff", keywords: "why right wrong answer key check ai draft approve solution" },
      { href: "/questions/papers", label: "Past papers", icon: ScrollText, need: "editor", keywords: "board question import pdf scan bcs ssc hsc admission" },
      { href: "/questions/factory", label: "AI factory", icon: Sparkles, need: "editor", keywords: "generate ai question mcq create pilot" },
      { href: "/questions/starter", label: "Starter bank", icon: Layers, need: "editor", keywords: "coverage targets gaps fill bank ssc hsc batch" },
      { href: "/questions/duplicates", label: "Duplicates", icon: Copy, need: "staff", keywords: "same similar copies clean up question" },
    ],
  },
  {
    title: "Exams",
    icon: ClipboardList,
    under: "Learning",
    links: [
      { href: "/exams", label: "Exams", icon: ClipboardList, need: "teacher", keywords: "quiz model test competition" },
      { href: "/review", label: "Grading", icon: ClipboardCheck, need: "teacher", keywords: "teacher review grading written answers ai marks" },
      { href: "/exams/patterns", label: "Exam patterns", icon: LayoutTemplate, need: "staff", keywords: "bcs bank primary model test generator chapter blueprint" },
      { href: "/exercises", label: "Exercises", icon: Puzzle, need: "staff", keywords: "practice" },
    ],
  },
  {
    title: "Courses",
    icon: GraduationCap,
    under: "Learning",
    links: [
      { href: "/courses", label: "Courses", icon: GraduationCap, need: "teacher", keywords: "lessons modules certificate hsc ict এইচএসসি আইসিটি" },
      { href: "/courses/learning", label: "Course learning", icon: ChartNoAxesColumn, need: "staff", keywords: "stuck hard questions wrong answers ict english teacher progress accuracy কোথায় আটকায়" },
      { href: "/syllabus", label: "Syllabus", icon: Network, need: "editor", keywords: "levels subjects chapters topics papers curriculum tree" },
    ],
  },
  {
    title: "Blog",
    icon: NotebookPen,
    under: "Content",
    links: [
      // Everything written is a blog post (education, health, perspective and legal are blog categories).
      { href: "/blog", label: "Blog posts", icon: NotebookPen, need: "editor", keywords: "articles review submissions publish drafts" },
      { href: "/writers", label: "Writers", icon: PenLine, need: "editor", keywords: "applications authors" },
      { href: "/categories", label: "Categories", icon: FolderTree, need: "editor", keywords: "sections topics" },
    ],
  },
  {
    title: "Quotes",
    icon: Quote,
    under: "Content",
    links: [
      { href: "/quotes", label: "All quotes", icon: Quote, need: "editor", keywords: "quotes bani drafts publish delete বাণী" },
      { href: "/quotes/sources", label: "Check sources", icon: SearchCheck, need: "editor", keywords: "quotes verify book page বাণী" },
      { href: "/quotes/authors", label: "Authors", icon: UserRoundSearch, need: "editor", keywords: "quotes writers photo লেখক" },
      { href: "/quotes/daily", label: "Quote of the day", icon: CalendarHeart, need: "editor", keywords: "quotes plan আজকের বাণী" },
      { href: "/quotes/tags", label: "Tags", icon: FolderTree, need: "editor", keywords: "quotes hidden search" },
      { href: "/quotes/fonts", label: "Picture studio", icon: ImagePlus, need: "editor", keywords: "quotes fonts templates backgrounds licence used ছবি ফন্ট" },
      { href: "/quotes/import", label: "Import & repeats", icon: FileText, need: "editor", keywords: "quotes csv file repeats duplicates same", also: ["/quotes/repeats"] },
      { href: "/quotes/numbers", label: "Numbers & order", icon: ChartNoAxesColumn, need: "editor", keywords: "quotes statistics likes shares priority rising falling unused" },
    ],
  },
  {
    title: "Announcements",
    icon: BellRing,
    under: "Content",
    links: [
      { href: "/notices", label: "Notices", icon: BellRing, need: "editor", keywords: "announcement banner strip holiday result urgent" },
      { href: "/circulars", label: "Circulars", icon: Megaphone, need: "editor", keywords: "job admission notice deadline bcs bank exam date" },
      { href: "/special-days", label: "Special days", icon: CalendarHeart, need: "editor", keywords: "victory day ekushey eid boishakh header quote" },
      { href: "/surveys", label: "Surveys", icon: Vote, need: "editor", keywords: "poll questionnaire feedback form results csv" },
    ],
  },
  {
    title: "Site pages",
    icon: LayoutTemplate,
    under: "Content",
    links: [
      { href: "/home", label: "Homepage", icon: House, need: "admin", keywords: "blocks landing" },
      { href: "/help", label: "Help centre", icon: LifeBuoy, need: "editor", keywords: "docs articles support" },
      { href: "/documents", label: "Documents", icon: FileText, need: "editor", keywords: "forms pdf downloads" },
      { href: "/media", label: "Media", icon: Images, need: "editor", keywords: "images uploads files r2" },
      { href: "/seo", label: "SEO", icon: SearchCheck, need: "editor", keywords: "meta search google" },
    ],
  },
  {
    title: "Community",
    icon: MessageSquare,
    under: "People",
    links: [
      { href: "/community", label: "Groups & posts", icon: Users, need: "editor", keywords: "community feed forum" },
      { href: "/comments", label: "Comments", icon: MessageSquare, need: "editor" },
      { href: "/reports", label: "Reports", icon: Flag, need: "editor", keywords: "flags abuse" },
      { href: "/moderation", label: "Content filter", icon: ShieldCheck, need: "editor", keywords: "words spam" },
      { href: "/trash", label: "Trash", icon: Trash2, need: "editor", keywords: "deleted restore bin" },
    ],
  },
  {
    title: "Members",
    icon: UserCog,
    under: "People",
    links: [
      { href: "/users", label: "Users", icon: UserCog, need: "admin", keywords: "roles ban accounts" },
      { href: "/roles", label: "Roles & capacities", icon: KeyRound, need: "owner", keywords: "permissions capabilities limits teacher writer tutor instructor member access" },
      { href: "/applications", label: "Applications", icon: UserRoundSearch, need: "admin", keywords: "work with us jobs volunteers cv hiring" },
      { href: "/openings", label: "Openings", icon: Briefcase, need: "admin", keywords: "work with us jobs roles volunteer hiring" },
    ],
  },
  {
    title: "Disha",
    icon: Bot,
    under: "People",
    links: [
      { href: "/disha", label: "Overview", icon: Bot, need: "editor", keywords: "disha assistant chatbot ai satisfaction sathi" },
      { href: "/disha/reports", label: "Wrong answers", icon: Flag, need: "editor", keywords: "disha reports feedback fix not helpful" },
      { href: "/disha/questions", label: "Questions asked", icon: MessageCircleQuestion, need: "editor", keywords: "disha topics unanswered" },
      { href: "/disha/knowledge", label: "Knowledge", icon: Library, need: "editor", keywords: "disha learned answers import csv duplicates" },
      { href: "/disha/test", label: "Test", icon: ListChecks, need: "editor", keywords: "disha try ask saved questions run compare" },
      { href: "/disha/insights", label: "Trends", icon: TrendingUp, need: "editor", keywords: "disha insights rising topics weekly" },
      { href: "/disha/behaviour", label: "Behaviour", icon: SlidersHorizontal, need: "owner", keywords: "disha greeting tone banned topics prompt version" },
      { href: "/disha/settings", label: "Settings", icon: Settings, need: "owner", keywords: "disha off emergency guests announcement pages" },
    ],
  },
  {
    title: "Sales",
    icon: Gem,
    under: "Business",
    links: [
      { href: "/purchases", label: "Purchases", icon: Receipt, need: "owner", keywords: "buy request payment bkash approve pack order" },
      { href: "/plans", label: "Plans & limits", icon: Gem, need: "owner", keywords: "premium pricing quota" },
      { href: "/packages", label: "Packages & courses", icon: Gift, need: "owner", keywords: "sell price course bundle hsc ssc admission job audience length" },
      { href: "/ads", label: "Ads", icon: Megaphone, need: "owner", keywords: "advertising adsense google ad manager banner sponsor campaign ads.txt" },
    ],
  },
  {
    title: "AI",
    icon: Sparkles,
    under: "Business",
    links: [
      { href: "/ai", label: "AI tasks", icon: Bot, need: "owner", keywords: "model provider gemini workers cloudflare which ai job backup quality check" },
      { href: "/ai/models", label: "Model test", icon: CheckCheck, need: "owner", keywords: "model marks pass fail quality teachers samples eval grade" },
      { href: "/ai/costs", label: "AI costs", icon: ChartNoAxesColumn, need: "owner", keywords: "cost spending month dollar alerts neurons" },
      { href: "/credits", label: "AI credits", icon: Coins, need: "owner", keywords: "ai quota gift ledger price margin" },
    ],
  },
  {
    title: "Platform",
    icon: Settings,
    under: "Business",
    links: [
      { href: "/settings", label: "Settings", icon: Settings, need: "owner", keywords: "config" },
      { href: "/site", label: "Site access", icon: Power, need: "owner", keywords: "turn off on close open switch maintenance database sleep site & database" },
      { href: "/usage", label: "Usage & billing", icon: ChartNoAxesColumn, need: "owner", keywords: "costs cloudflare neon ai" },
      { href: "/email", label: "E-mail", icon: Mail, need: "owner", keywords: "resend bounces suppression" },
      { href: "/launch", label: "Launch checklist", icon: Rocket, need: "owner", keywords: "launch ready go live checklist alerts budget load test" },
      { href: "/activity", label: "Activity log", icon: Activity, need: "owner", keywords: "audit staff" },
    ],
  },
];

const allowed = (need: Need, a: AdminAccess) => need === "teacher" || (need === "staff" && a.staff !== false) || (need === "editor" && a.content) || (need === "admin" && a.admin) || (need === "owner" && a.owner);

/** The groups this person may open (empty groups dropped). */
export function adminGroupsFor(a: AdminAccess): AdminGroup[] {
  return ADMIN_GROUPS.map((g) => ({ ...g, links: g.links.filter((l) => allowed(l.need, a)) })).filter((g) => g.links.length > 0);
}

/** Quick "create" shortcuts for the header. */
export function adminCreateFor(a: AdminAccess): { href: string; label: string }[] {
  return [
    { href: "/questions/new", label: "Question", need: "teacher" as Need },
    { href: "/questions/import", label: "Import questions (CSV)", need: "staff" as Need },
    { href: "/exams/new", label: "Exam", need: "teacher" as Need },
    { href: "/courses/new", label: "Course", need: "teacher" as Need },
    { href: "/exercises/new", label: "Exercise", need: "staff" as Need },
    { href: "/blog/new", label: "Blog post", need: "editor" as Need },
    { href: "/documents/new", label: "Document", need: "editor" as Need },
  ]
    .filter((c) => allowed(c.need, a))
    .map(({ href, label }) => ({ href, label }));
}

/** The link that best matches the current path (longest prefix), for the active state and the page label. */
export function activeAdminLink(groups: AdminGroup[], base: string, pathname: string): AdminLink | undefined {
  let best: AdminLink | undefined;
  for (const g of groups)
    for (const l of g.links) {
      for (const h of [l.href, ...(l.also ?? [])]) {
        const full = base + h;
        const hit = h === "" ? pathname === base : pathname === full || pathname.startsWith(`${full}/`);
        if (hit && (!best || h.length > best.href.length)) best = l;
      }
    }
  return best;
}

/** A page's area. */
export const adminGroupOf = (groups: AdminGroup[], link: AdminLink | undefined) => (link ? groups.find((g) => g.links.some((l) => l.href === link.href)) : undefined);

/** One icon tint per area, the same in the menu and on its pages' titles. */
export function adminTint(href: string): (typeof TINTS)[number] {
  const i = ADMIN_GROUPS.findIndex((g) => g.links.some((l) => l.href === href));
  return TINTS[(i < 0 ? 0 : i) % TINTS.length];
}
