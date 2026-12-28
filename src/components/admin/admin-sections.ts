import {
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
  Cpu,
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
export type AdminGroup = { title: string; links: AdminLink[] };

/**
 * The admin area, grouped by job (one kind of work per group, none longer than six). The sidebar,
 * the phone drawer and the "Jump to" dialog all read this.
 */
export const ADMIN_GROUPS: AdminGroup[] = [
  {
    title: "Overview",
    links: [
      { href: "", label: "Dashboard", icon: Gauge, need: "teacher", keywords: "overview home stats" },
      { href: "/insights", label: "Insights", icon: Lightbulb, need: "editor", keywords: "analytics traffic" },
      { href: "/ict", label: "HSC ICT", icon: Cpu, need: "editor", keywords: "hsc ict এইচএসসি আইসিটি course labs code playground challenges students progress" },
    ],
  },
  {
    title: "Question bank",
    links: [
      { href: "/questions", label: "Question bank", icon: ListChecks, need: "teacher", keywords: "mcq import csv" },
      { href: "/questions/review", label: "Question review", icon: CheckCheck, need: "staff", keywords: "approve publish ai checked queue" },
      { href: "/questions/papers", label: "Past papers", icon: ScrollText, need: "editor", keywords: "board question import pdf scan bcs ssc hsc admission" },
      { href: "/questions/factory", label: "AI question factory", icon: Sparkles, need: "editor", keywords: "generate ai mcq create pilot" },
      { href: "/questions/starter", label: "Starter bank", icon: Layers, need: "editor", keywords: "coverage targets gaps fill bank ssc hsc batch" },
      { href: "/questions/duplicates", label: "Duplicate questions", icon: Copy, need: "staff", keywords: "same similar copies clean up" },
    ],
  },
  {
    title: "Exams & courses",
    links: [
      { href: "/syllabus", label: "Syllabus", icon: Network, need: "editor", keywords: "levels subjects chapters topics papers curriculum tree" },
      { href: "/exams", label: "Exams", icon: ClipboardList, need: "teacher", keywords: "quiz model test competition" },
      { href: "/exams/patterns", label: "Exam patterns", icon: LayoutTemplate, need: "staff", keywords: "bcs bank primary model test generator chapter blueprint" },
      { href: "/review", label: "Grading", icon: ClipboardCheck, need: "teacher", keywords: "teacher review grading written answers ai marks" },
      { href: "/exercises", label: "Exercises", icon: Puzzle, need: "staff", keywords: "practice" },
      { href: "/courses", label: "Courses", icon: GraduationCap, need: "teacher", keywords: "lessons modules certificate hsc ict এইচএসসি আইসিটি" },
    ],
  },
  {
    title: "Blog",
    links: [
      // Every article is a blog post (education, health, perspective and legal are blog categories now):
      // one list for all of them, with review as its first tab. The editor still lives at /articles/<id>.
      { href: "/blog", label: "Blog posts", icon: NotebookPen, need: "editor", keywords: "articles review submissions publish drafts" },
      { href: "/writers", label: "Writers", icon: PenLine, need: "editor", keywords: "applications authors" },
      { href: "/categories", label: "Categories", icon: FolderTree, need: "editor", keywords: "sections topics" },
    ],
  },
  {
    title: "Announcements",
    links: [
      { href: "/notices", label: "Notices", icon: BellRing, need: "editor", keywords: "announcement banner strip holiday result urgent" },
      { href: "/circulars", label: "Circulars", icon: Megaphone, need: "editor", keywords: "job admission notice deadline bcs bank exam date" },
      { href: "/special-days", label: "Special days", icon: CalendarHeart, need: "editor", keywords: "victory day ekushey eid boishakh header quote" },
      { href: "/surveys", label: "Surveys", icon: Vote, need: "editor", keywords: "poll questionnaire feedback form results csv" },
    ],
  },
  {
    title: "Library & site pages",
    links: [
      { href: "/home", label: "Homepage", icon: House, need: "admin", keywords: "blocks landing" },
      { href: "/help", label: "Help centre", icon: LifeBuoy, need: "editor", keywords: "docs articles support" },
      { href: "/documents", label: "Documents", icon: FileText, need: "editor", keywords: "forms pdf downloads" },
      { href: "/quotes", label: "Quotes", icon: Quote, need: "editor", keywords: "bani authors tags quote of the day csv import repeats sources বাণী" },
      { href: "/media", label: "Media", icon: Images, need: "editor", keywords: "images uploads files r2" },
      { href: "/seo", label: "SEO", icon: SearchCheck, need: "editor", keywords: "meta search google" },
    ],
  },
  {
    title: "Community",
    links: [
      { href: "/community", label: "Community", icon: Users, need: "editor", keywords: "groups feed forum" },
    ],
  },
  {
    title: "Disha",
    links: [
      { href: "/disha", label: "Disha overview", icon: Bot, need: "editor", keywords: "assistant chatbot ai satisfaction sathi" },
      { href: "/disha/reports", label: "Disha reports", icon: Flag, need: "editor", keywords: "wrong answer feedback fix not helpful" },
      { href: "/disha/questions", label: "Questions asked", icon: MessageCircleQuestion, need: "editor", keywords: "disha topics unanswered" },
      { href: "/disha/knowledge", label: "Knowledge", icon: Library, need: "editor", keywords: "disha learned answers import csv duplicates" },
    ],
  },
  {
    title: "Disha control",
    links: [
      { href: "/disha/test", label: "Test Disha", icon: ListChecks, need: "editor", keywords: "try ask saved questions run compare" },
      { href: "/disha/insights", label: "Disha insights", icon: TrendingUp, need: "editor", keywords: "disha trends rising topics weekly" },
      { href: "/disha/behaviour", label: "Disha behaviour", icon: SlidersHorizontal, need: "owner", keywords: "disha greeting tone banned topics prompt version" },
      { href: "/disha/settings", label: "Disha settings", icon: Settings, need: "owner", keywords: "disha off emergency guests announcement pages" },
    ],
  },
  {
    title: "Moderation & support",
    links: [
      { href: "/inbox", label: "Inbox", icon: Inbox, need: "editor", keywords: "contact messages" },
      { href: "/reports", label: "Reports", icon: Flag, need: "editor", keywords: "flags abuse" },
      { href: "/comments", label: "Comments", icon: MessageSquare, need: "editor" },
      { href: "/moderation", label: "Content filter", icon: ShieldCheck, need: "editor", keywords: "words spam" },
      { href: "/trash", label: "Trash", icon: Trash2, need: "editor", keywords: "deleted restore" },
    ],
  },
  {
    title: "People",
    links: [
      { href: "/users", label: "Users", icon: UserCog, need: "admin", keywords: "roles ban accounts" },
      { href: "/roles", label: "Roles & capacities", icon: KeyRound, need: "owner", keywords: "permissions capabilities limits teacher writer tutor instructor member access" },
      { href: "/applications", label: "Applications", icon: UserRoundSearch, need: "admin", keywords: "work with us jobs volunteers cv hiring" },
      { href: "/openings", label: "Openings", icon: Briefcase, need: "admin", keywords: "work with us jobs roles volunteer hiring" },
    ],
  },
  {
    title: "Business",
    links: [
      { href: "/plans", label: "Plans & limits", icon: Gem, need: "owner", keywords: "premium pricing quota" },
      { href: "/packages", label: "Packages & courses", icon: Gift, need: "owner", keywords: "sell price course bundle hsc ssc admission job audience length" },
      { href: "/purchases", label: "Purchases", icon: Receipt, need: "owner", keywords: "buy request payment bkash approve pack order" },
      { href: "/ads", label: "Ads", icon: Megaphone, need: "owner", keywords: "advertising adsense google ad manager banner sponsor campaign ads.txt" },
    ],
  },
  {
    title: "AI",
    links: [
      { href: "/ai", label: "AI tasks & costs", icon: Bot, need: "owner", keywords: "cost spending month dollar alerts model provider gemini workers cloudflare neurons which ai job backup quality check" },
      { href: "/credits", label: "AI credits", icon: Coins, need: "owner", keywords: "ai quota gift ledger price margin" },
    ],
  },
  {
    title: "Platform",
    links: [
      { href: "/settings", label: "Settings", icon: Settings, need: "owner", keywords: "config" },
      { href: "/usage", label: "Usage & billing", icon: ChartNoAxesColumn, need: "owner", keywords: "costs cloudflare neon ai" },
      { href: "/site", label: "Site access", icon: Power, need: "owner", keywords: "turn off on close open switch maintenance database sleep site & database" },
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

const ORDER = ADMIN_GROUPS.flatMap((g) => g.links.map((l) => l.href));

/** A stable icon tint per admin page (sidebar, drawer and page header agree). */
export function adminTint(href: string): (typeof TINTS)[number] {
  const i = ORDER.indexOf(href);
  return TINTS[(i < 0 ? 0 : i) % TINTS.length];
}
