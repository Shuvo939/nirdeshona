"use client";

import {
  Award,
  Bell,
  Bookmark,
  ChartNoAxesColumn,
  ClipboardCheck,
  Gem,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  MessageSquare,
  NotebookPen,
  Repeat,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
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
  studio?: string;
  work?: string;
  customize?: string;
};
export type DashboardGroupLabels = { create?: string; learn: string; library: string; account: string; sections: string; settings: string; help: string; viewProfile: string };

type Item = { href: string; label: string; icon: LucideIcon };
type Group = { title?: string; items: Item[] };

/** The dashboard's pages, grouped by job (sidebar on laptops, a sheet on phones). */
function groupsFor(base: string, L: DashboardNavLabels, G: DashboardGroupLabels, creator = false, staff = false): Group[] {
  const make = [
    // Staff: the everyday queues; people who make things (teachers, writers, tutors): Studio.
    ...(staff && L.work ? [{ href: `${base}/work`, label: L.work, icon: ClipboardCheck }] : []),
    ...(creator && L.studio ? [{ href: `${base}/studio`, label: L.studio, icon: Sparkles }] : []),
  ];
  return [
    { items: [{ href: base, label: L.overview, icon: LayoutDashboard }] },
    ...(make.length ? [{ title: G.create, items: make }] : []),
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
        ...(L.customize ? [{ href: `${base}/customize`, label: L.customize, icon: SlidersHorizontal }] : []),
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
  const me = useAccount().user;
  const groups = groupsFor(base, labels, G, !!me?.roles?.length, !!me && ["teacher", "editor", "admin", "super_admin"].includes(me.role));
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
 * Phones and tablets: the dashboard header's second row — every page as a chip you can swipe
 * through (the current one scrolled into view), and a button that opens them all as tiles.
 */
export function DashboardMobileBar({ base, lang, labels, groups: G, allLabel }: { base: string; lang: string; labels: DashboardNavLabels; groups: DashboardGroupLabels; allLabel: string }) {
  const me = useAccount().user;
  const groups = groupsFor(base, labels, G, !!me?.roles?.length, !!me && ["teacher", "editor", "admin", "super_admin"].includes(me.role));
  const active = useActive(base, groups);
  const [open, setOpen] = useState(false);
  const row = useRef<HTMLUListElement>(null);
  const all = groups.flatMap((g) => g.items);
  const settingsOn = (usePathname() ?? "").startsWith(`/${lang}/account`);

  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-current="page"]');
    el?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  const chip = (on: boolean) =>
    cn(
      "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-semibold transition active:scale-[0.97]",
      on ? "bg-foreground text-background" : "text-foreground/75 hover:bg-muted hover:text-foreground",
    );
  return (
    <div className="lg:hidden print:hidden">
      <div className="mx-auto flex max-w-5xl items-center gap-1 pb-2 pl-2 pr-3">
        <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog" aria-label={allLabel} className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground">
          <LayoutGrid className="size-[18px]" />
        </button>
        <ul ref={row} className="flex min-w-0 flex-1 snap-x gap-0.5 overflow-x-auto scroll-px-2 [mask-image:linear-gradient(90deg,transparent,#000_10px,#000_calc(100%-16px),transparent)] [scrollbar-width:none]">
          {all.map((q) => {
            const on = q === active && !settingsOn;
            return (
              <li key={q.href} className="shrink-0 snap-start first:pl-1.5">
                <Link href={q.href} aria-current={on ? "page" : undefined} className={chip(on)}>
                  <q.icon className="size-4" /> {q.label}
                </Link>
              </li>
            );
          })}
          <li className="shrink-0 pr-2">
            <Link href={`/${lang}/account`} aria-current={settingsOn ? "page" : undefined} className={chip(settingsOn)}>
              <Settings className="size-4" /> {G.settings}
            </Link>
          </li>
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
