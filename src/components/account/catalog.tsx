import {
  Award,
  Bell,
  Bookmark,
  BookMarked,
  BookOpenText,
  Calculator,
  ChartNoAxesColumn,
  ClipboardCheck,
  FileUser,
  Gem,
  GraduationCap,
  Keyboard,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  MessageCircleQuestion,
  Newspaper,
  NotebookPen,
  PenLine,
  Repeat,
  School,
  Shuffle,
  Sigma,
  Timer,
  Trophy,
  UserRoundSearch,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { ShortcutKey, TabKey } from "@/lib/prefs/defs";

/*
 * Where each customisable tab and shortcut goes, and its icon (labels: dict.custom.items).
 * Shared by the server (member home, dashboard) and the browser (tab bar, dashboard header).
 */

export type Dest = { to: string; icon: LucideIcon; match?: (p: string) => boolean };

const starts = (...xs: string[]) => (p: string) => xs.some((x) => p === x || p.startsWith(`${x}/`));

export const TAB_DEST: Record<TabKey, Dest> = {
  // The study hub gathers exams, courses, practice, revision and the study tools.
  study: { to: "/study", icon: School, match: starts("/study", "/exams", "/courses", "/documents", "/syllabus") },
  blog: { to: "/blog", icon: Newspaper, match: starts("/blog") },
  exams: { to: "/exams", icon: ClipboardCheck, match: (p) => p.startsWith("/exams") && !p.startsWith("/exams/practice") },
  review: { to: "/dashboard/review", icon: Repeat, match: starts("/dashboard/review", "/study") },
  feed: { to: "/community", icon: Users, match: (p) => p === "/community" || (p.startsWith("/community/") && !p.startsWith("/community/questions")) },
  courses: { to: "/courses", icon: GraduationCap, match: starts("/courses", "/dashboard/courses") },
  practice: { to: "/exams/practice", icon: Shuffle, match: starts("/exams/practice") },
  results: { to: "/dashboard/results", icon: ChartNoAxesColumn, match: starts("/dashboard/results") },
  saved: { to: "/dashboard/saved", icon: Bookmark, match: starts("/dashboard/saved") },
  notes: { to: "/dashboard/notes", icon: NotebookPen, match: starts("/dashboard/notes") },
  leaderboard: { to: "/leaderboard", icon: Trophy, match: starts("/leaderboard") },
  qa: { to: "/community/questions", icon: MessageCircleQuestion, match: starts("/community/questions") },
  tutors: { to: "/tutors", icon: UserRoundSearch, match: starts("/tutors", "/tuition") },
  tools: { to: "/tools", icon: Wrench, match: starts("/tools") },
  dashboard: { to: "/dashboard", icon: LayoutDashboard, match: (p) => p === "/dashboard" },
};

export const SHORTCUT_DEST: Record<ShortcutKey, Dest> = {
  exams: { to: "/exams", icon: ClipboardCheck },
  practice: { to: "/exams/practice", icon: Shuffle },
  review: { to: "/dashboard/review", icon: Repeat },
  join: { to: "/exams/join", icon: ListChecks },
  courses: { to: "/courses", icon: GraduationCap },
  myCourses: { to: "/dashboard/courses", icon: School },
  results: { to: "/dashboard/results", icon: ChartNoAxesColumn },
  certificates: { to: "/dashboard/certificates", icon: Award },
  saved: { to: "/dashboard/saved", icon: Bookmark },
  savedQ: { to: "/dashboard/saved?tab=questions", icon: BookMarked },
  notes: { to: "/dashboard/notes", icon: NotebookPen },
  points: { to: "/dashboard/points", icon: Trophy },
  leaderboard: { to: "/leaderboard", icon: Trophy },
  feed: { to: "/community", icon: Newspaper },
  qa: { to: "/community/questions", icon: MessageCircleQuestion },
  groups: { to: "/community/groups", icon: Users },
  tutors: { to: "/tutors", icon: UserRoundSearch },
  tuition: { to: "/tuition", icon: School },
  write: { to: "/write", icon: PenLine },
  circulars: { to: "/circulars", icon: Newspaper },
  gpa: { to: "/tools/gpa-calculator", icon: Calculator },
  cgpa: { to: "/tools/cgpa-calculator", icon: Sigma },
  stopwatch: { to: "/tools/stopwatch-timer", icon: Timer },
  typing: { to: "/tools/typing-practice", icon: Keyboard },
  cv: { to: "/tools/cv-maker", icon: FileUser },
  help: { to: "/help", icon: LifeBuoy },
  notifications: { to: "/dashboard/notifications", icon: Bell },
  plan: { to: "/dashboard/plan", icon: Gem },
};
