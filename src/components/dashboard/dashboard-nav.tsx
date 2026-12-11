"use client";

import {
  Award,
  Bell,
  Bookmark,
  ChartNoAxesColumn,
  ChevronDown,
  Gem,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  NotebookPen,
  Repeat,
  Settings,
  Trash2,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { TINTS } from "@/lib/content/tint";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

export type DashboardNavLabels = {
  overview: string;
  points: string;
  courses: string;
  results: string;
  certificates: string;
  saved: string;
  notifications: string;
  comments: string;
  notes: string;
  trash: string;
  plan: string;
  review: string;
};
export type DashboardGroupLabels = { learn: string; library: string; account: string; sections: string; settings: string; help: string; viewProfile: string };

type Item = { href: string; label: string; icon: LucideIcon };
type Group = { title?: string; items: Item[] };

/** The dashboard's pages, grouped by job (sidebar on laptops, a sheet on phones). */
function groupsFor(base: string, L: DashboardNavLabels, G: DashboardGroupLabels): Group[] {
  return [
    { items: [{ href: base, label: L.overview, icon: LayoutDashboard }] },
    {
      title: G.learn,
      items: [
        { href: `${base}/courses`, label: L.courses, icon: GraduationCap },
        { href: `${base}/results`, label: L.results, icon: ChartNoAxesColumn },
        { href: base.replace(/\/dashboard$/, "/study"), label: L.review, icon: Repeat },
        { href: `${base}/certificates`, label: L.certificates, icon: Award },
      ],
    },
    {
      title: G.library,
      items: [
        { href: `${base}/saved`, label: L.saved, icon: Bookmark },
        { href: `${base}/notes`, label: L.notes, icon: NotebookPen },
        { href: `${base}/comments`, label: L.comments, icon: MessageSquare },
      ],
    },
    {
      title: G.account,
      items: [
        { href: `${base}/points`, label: L.points, icon: Trophy },
        { href: `${base}/plan`, label: L.plan, icon: Gem },
        { href: `${base}/notifications`, label: L.notifications, icon: Bell },
        { href: `${base}/trash`, label: L.trash, icon: Trash2 },
      ],
    },
  ];
}

function useActive(base: string, groups: Group[]): Item | undefined {
  const pathname = usePathname() ?? "";
  let best: Item | undefined;
  for (const g of groups)
    for (const i of g.items) {
      const hit = i.href === base ? pathname === base : pathname === i.href || pathname.startsWith(`${i.href}/`);
      if (hit && (!best || i.href.length > best.href.length)) best = i;
    }
  return best;
}

function GroupList({ groups, active, onNavigate }: { groups: Group[]; active?: Item; onNavigate?: () => void }) {
  let n = 0;
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title && <p className="mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.title}</p>}
          <ul className="flex flex-col gap-0.5">
            {g.items.map((i) => {
              const on = i === active;
              const tint = TINTS[n++ % TINTS.length];
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={onNavigate}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-[15px] font-medium transition",
                      on ? "bg-foreground/[0.07] text-foreground" : "text-foreground/80 hover:bg-foreground/[0.05] hover:text-foreground",
                    )}
                  >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tint)}>
                      <i.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{i.label}</span>
                    {on && <span aria-hidden className="size-1.5 rounded-full bg-foreground" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

type User = { name: string; image: string | null; profileHref: string };

/** Laptops and up: a sticky sidebar with who you are, the grouped pages and settings/help. */
export function DashboardSidebar({ base, lang, labels, groups: G, user }: { base: string; lang: string; labels: DashboardNavLabels; groups: DashboardGroupLabels; user: User }) {
  const groups = groupsFor(base, labels, G);
  const active = useActive(base, groups);
  return (
    <aside aria-label={labels.overview} className="hidden lg:block print:hidden">
      <div className="nd-scroll-thin sticky top-[5.5rem] flex max-h-[calc(100dvh-6.5rem)] flex-col gap-4 overflow-y-auto rounded-3xl bg-card p-3 shadow-soft">
        <Link href={user.profileHref} className="flex items-center gap-3 rounded-2xl bg-muted/70 p-2.5 transition hover:bg-muted">
          <UserAvatar name={user.name} image={user.image} className="size-10 rounded-xl" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{user.name}</span>
            <span className="block text-xs text-muted-foreground">{G.viewProfile} →</span>
          </span>
        </Link>
        <nav aria-label={labels.overview}>
          <GroupList groups={groups} active={active} />
        </nav>
        <div className="mt-auto flex flex-col gap-0.5 border-t border-border pt-3 text-sm">
          <Link href={`/${lang}/account`} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground">
            <Settings className="size-4" /> {G.settings}
          </Link>
          <Link href={`/${lang}/help`} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground">
            <LifeBuoy className="size-4" /> {G.help}
          </Link>
        </div>
      </div>
    </aside>
  );
}

/**
 * Phones and tablets: a sticky bar under the header with the current page; it opens a sheet with
 * every dashboard page as grouped tiles, plus a short row of the most used pages to switch fast.
 */
export function DashboardMobileBar({ base, lang, labels, groups: G }: { base: string; lang: string; labels: DashboardNavLabels; groups: DashboardGroupLabels }) {
  const groups = groupsFor(base, labels, G);
  const active = useActive(base, groups);
  const [open, setOpen] = useState(false);
  const quick = [groups[0].items[0], groups[1].items[0], groups[1].items[1], groups[2].items[0]];
  const Icon = active?.icon ?? LayoutDashboard;
  return (
    <div className="sticky top-16 z-20 border-b border-border bg-background/90 backdrop-blur lg:hidden print:hidden">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="flex h-9 min-w-0 items-center gap-2 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background"
        >
          <Icon className="size-4 shrink-0" />
          <span className="truncate">{active?.label ?? labels.overview}</span>
          <ChevronDown className="size-4 shrink-0 opacity-70" />
        </button>
        <ul className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
          {quick
            .filter((q) => q !== active)
            .map((q) => (
              <li key={q.href} className="shrink-0">
                <Link href={q.href} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
                  <q.icon className="size-4" /> {q.label}
                </Link>
              </li>
            ))}
        </ul>
      </div>

      <Overlay open={open} onClose={() => setOpen(false)} side="bottom" title={G.sections} hideFrom="lg">
        <div className="flex flex-col gap-5 p-4">
          {/* The overview is one wide button; the groups below are four tiles a row. */}
          <Link
            href={groups[0].items[0].href}
            onClick={() => setOpen(false)}
            aria-current={groups[0].items[0] === active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition",
              groups[0].items[0] === active ? "bg-foreground text-background" : "bg-muted/70 hover:bg-muted",
            )}
          >
            <LayoutDashboard className="size-5" /> {labels.overview}
          </Link>
          {groups.slice(1).map((g, gi) => (
            <section key={gi}>
              {g.title && <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g.title}</p>}
              <div className="grid grid-cols-4 gap-2">
                {g.items.map((i) => {
                  const on = i === active;
                  return (
                    <Link
                      key={i.href}
                      href={i.href}
                      onClick={() => setOpen(false)}
                      aria-current={on ? "page" : undefined}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-2xl px-0.5 py-3 text-center text-[11px] font-semibold leading-tight transition",
                        on ? "bg-foreground text-background" : "bg-muted/70 hover:bg-muted",
                      )}
                    >
                      <i.icon className="size-5" />
                      {i.label}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
          <div className="grid grid-cols-2 gap-2 border-t border-border pt-4 text-sm font-semibold">
            <Link href={`/${lang}/account`} onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-2xl border border-border py-3">
              <Settings className="size-4" /> {G.settings}
            </Link>
            <Link href={`/${lang}/help`} onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-2xl border border-border py-3">
              <LifeBuoy className="size-4" /> {G.help}
            </Link>
          </div>
        </div>
      </Overlay>
    </div>
  );
}
