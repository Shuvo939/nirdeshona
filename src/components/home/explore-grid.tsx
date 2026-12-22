import {
  Bookmark,
  BookOpenText,
  ChartNoAxesColumn,
  ClipboardCheck,
  FolderOpen,
  GraduationCap,
  LifeBuoy,
  Megaphone,
  MessageCircleQuestion,
  Newspaper,
  NotebookPen,
  Repeat,
  School,
  Shuffle,
  Trophy,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { CommunityIcon, TutorIcon } from "@/components/icons/nd-icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

type Item = { to: string; icon: LucideIcon; label: string; tint: string };

/**
 * Every section of the site, one tap each, the same for everyone (nothing to customise): the first
 * row is always on screen, the rest open with "All sections". Members' home and the menu use it, so
 * a section is easy to reach without changing the bottom bar or shortcuts.
 */
export function ExploreGrid({ locale, t, className }: { locale: Locale; t: Dict; className?: string }) {
  const I = t.custom.items;
  const items: Item[] = [
    { to: "/study", icon: School, label: I.study, tint: "tint-blue" },
    { to: "/exams", icon: ClipboardCheck, label: I.exams, tint: "tint-violet" },
    { to: "/courses", icon: GraduationCap, label: I.courses, tint: "tint-green" },
    { to: "/community", icon: CommunityIcon, label: I.feed, tint: "tint-rose" },
    { to: "/tuition", icon: TutorIcon, label: I.tutors, tint: "tint-teal" },
    { to: "/blog", icon: Newspaper, label: I.blog, tint: "tint-amber" },
    { to: "/exams/practice", icon: Shuffle, label: I.practice, tint: "tint-violet" },
    { to: "/dashboard/review", icon: Repeat, label: I.review, tint: "tint-blue" },
    { to: "/community/questions", icon: MessageCircleQuestion, label: I.qa, tint: "tint-violet" },
    { to: "/community/groups", icon: UsersRound, label: I.groups, tint: "tint-blue" },
    { to: "/tuition", icon: NotebookPen, label: I.tuition, tint: "tint-teal" },
    { to: "/documents", icon: FolderOpen, label: t.study.hub.documents, tint: "tint-amber" },
    { to: "/circulars", icon: Megaphone, label: I.circulars, tint: "tint-rose" },
    { to: "/tools", icon: Wrench, label: I.tools, tint: "tint-green" },
    { to: "/leaderboard", icon: Trophy, label: I.leaderboard, tint: "tint-amber" },
    { to: "/dashboard/results", icon: ChartNoAxesColumn, label: I.results, tint: "tint-blue" },
    { to: "/dashboard/saved", icon: Bookmark, label: I.saved, tint: "tint-rose" },
    { to: "/dashboard/notes", icon: BookOpenText, label: I.notes, tint: "tint-green" },
    { to: "/help", icon: LifeBuoy, label: I.help, tint: "tint-teal" },
  ];
  const tile = (it: Item) => (
    <li key={it.to}>
      <Link href={href(locale, it.to)} className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center transition hover:bg-muted">
        <span className={cn("grid size-12 place-items-center rounded-2xl transition group-hover:scale-105", it.tint)}>
          <it.icon className="size-[22px]" />
        </span>
        <span className="line-clamp-2 text-[12.5px] font-semibold leading-tight">{it.label}</span>
      </Link>
    </li>
  );
  const grid = "grid grid-cols-4 gap-1 sm:grid-cols-6";
  return (
    <section className={cn("rounded-3xl bg-card p-3 shadow-soft sm:p-4", className)} aria-labelledby="explore-title">
      <h2 id="explore-title" className="px-2 pt-1 text-base font-semibold">
        {t.me.explore}
      </h2>
      <ul className={cn(grid, "mt-2")}>{items.slice(0, 8).map(tile)}</ul>
      <details className="group">
        <summary className="mx-auto mt-1 flex w-fit cursor-pointer list-none items-center gap-1 rounded-full px-4 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">{t.me.exploreMore}</span>
          <span className="hidden group-open:inline">{t.me.exploreLess}</span>
        </summary>
        <ul className={cn(grid, "mt-1")}>{items.slice(8).map(tile)}</ul>
      </details>
    </section>
  );
}
