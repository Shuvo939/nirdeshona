import {
  Award,
  Bookmark,
  BookOpenText,
  ChartNoAxesColumn,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  Repeat,
  Shuffle,
  Trophy,
  Wrench,
  type LucideIcon,
} from "@/components/icons";

import { CommunityIcon } from "@/components/icons/nd-icons";
import type { ShortcutKey, TabKey } from "@/lib/prefs/defs";

/*
 * Where each customisable tab and shortcut goes, and its icon (labels: dict.custom.items).
 * Shared by the server (member home, dashboard) and the browser (tab bar, dashboard header).
 */

export type Dest = { to: string; icon: LucideIcon; match?: (p: string) => boolean };

const starts = (...xs: string[]) => (p: string) => xs.some((x) => p === x || p.startsWith(`${x}/`));

export const TAB_DEST: Record<TabKey, Dest> = {
  // The study hub gathers exams, courses, practice, revision and the study tools.
  study: { to: "/study", icon: BookOpenText, match: starts("/study", "/exams", "/courses", "/documents", "/syllabus", "/circulars", "/dashboard/results", "/dashboard/courses", "/dashboard/review", "/dashboard/saved", "/dashboard/notes", "/dashboard/certificates") },
  exams: { to: "/exams", icon: ClipboardCheck, match: starts("/exams") },
  review: { to: "/dashboard/review", icon: Repeat, match: starts("/dashboard/review", "/study") },
  // One place for people: the groups and the Nirdeshona blog (its pages keep their /blog addresses).
  feed: { to: "/community", icon: CommunityIcon, match: starts("/community", "/blog", "/leaderboard") },
  courses: { to: "/courses", icon: GraduationCap, match: starts("/courses", "/dashboard/courses") },
  practice: { to: "/exams/practice", icon: Shuffle, match: starts("/exams/practice") },
  results: { to: "/dashboard/results", icon: ChartNoAxesColumn, match: starts("/dashboard/results") },
  saved: { to: "/dashboard/saved", icon: Bookmark, match: starts("/dashboard/saved") },
  notes: { to: "/dashboard/notes", icon: NotebookPen, match: starts("/dashboard/notes") },
  leaderboard: { to: "/leaderboard", icon: Trophy, match: starts("/leaderboard") },
  tools: { to: "/tools", icon: Wrench, match: starts("/tools") },
  dashboard: { to: "/dashboard", icon: LayoutDashboard, match: (p) => p === "/dashboard" },
};

export const SHORTCUT_DEST: Record<ShortcutKey, Dest> = {
  exams: { to: "/exams", icon: ClipboardCheck },
  practice: { to: "/exams/practice", icon: Shuffle },
  review: { to: "/dashboard/review", icon: Repeat },
  join: { to: "/exams/join", icon: ListChecks },
  courses: { to: "/courses", icon: GraduationCap },
  results: { to: "/dashboard/results", icon: ChartNoAxesColumn },
  certificates: { to: "/dashboard/certificates", icon: Award },
  saved: { to: "/dashboard/saved", icon: Bookmark },
  notes: { to: "/dashboard/notes", icon: NotebookPen },
  leaderboard: { to: "/leaderboard", icon: Trophy },
};
