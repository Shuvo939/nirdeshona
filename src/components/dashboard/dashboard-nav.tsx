"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { ProfileIcon } from "@/components/icons/nd-icons";
import {
  ChevronRight,
  Award,
  Bookmark,
  ChartNoAxesColumn,
  ClipboardCheck,
  Gem,
  GraduationCap,
  Gauge,
  LayoutGrid,
  LifeBuoy,
  MessageSquare,
  NotebookPen,
  Repeat,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  type LucideIcon,
} from "@/components/icons";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { TINTS } from "@/lib/content/tint";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

export type DashboardNavLabels = {
  overview: string;
  profile?: string;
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
    { items: [{ href: base, label: L.overview, icon: Gauge }, ...(L.profile ? [{ href: `${base}/profile`, label: L.profile, icon: ProfileIcon }] : [])] },
    ...(make.length ? [{ title: G.create, items: make }] : []),
    {
      title: G.learn,
      items: [
        { href: `${base}/courses`, label: L.courses, icon: GraduationCap },
        { href: `${base}/results`, label: L.results, icon: ChartNoAxesColumn },
        { href: `${base}/review`, label: L.review, icon: Repeat },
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
        // Notification settings and Customise are tabs of Settings now (the bell holds the notifications).
      ],
    },
    // The bin is always last.
    { items: [{ href: `${base}/trash`, label: L.trash, icon: Trash2 }] },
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
 * Phones and tablets: a dashboard button at the far right of the header that opens every dashboard
 * page as a categorised menu (overview and profile first, the bin last, settings and help below).
 */
export function DashboardMobileBar({ base, lang, labels, groups: G, allLabel }: { base: string; lang: string; labels: DashboardNavLabels; groups: DashboardGroupLabels; allLabel: string }) {
  const me = useAccount().user;
  const groups = groupsFor(base, labels, G, !!me?.roles?.length, !!me && ["teacher", "editor", "admin", "super_admin"].includes(me.role));
  const active = useActive(base, groups);
  const [open, setOpen] = useState(false);
  let n = 0;
  return (
    <div className="lg:hidden print:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog" aria-label={allLabel} title={allLabel} className={cn(HEADER_BTN, open && "bg-foreground text-background")}>
        <LayoutGrid className={HEADER_ICON} />
      </button>

      <Overlay open={open} onClose={() => setOpen(false)} side="full" title={G.sections} hideFrom="lg" bodyClassName="bg-(--canvas)">
        <div className="mx-auto flex max-w-xl flex-col gap-3 px-3 pb-10 pt-3">
          {/* Who you are: the profile card (profile + overview), like the top of Facebook's menu. */}
          {me && (
            <section className="rounded-2xl bg-card p-2 shadow-soft">
              <Link href={`${base}/profile`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-foreground/[0.05]">
                <UserAvatar name={me.name} image={me.image} className="size-12 rounded-full" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold">{me.name}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">{labels.profile}</span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
              <Link
                href={base}
                onClick={() => setOpen(false)}
                aria-current={groups[0]?.items[0] === active ? "page" : undefined}
                className={cn("mt-1 flex items-center gap-3 rounded-xl border-t border-border p-2 pt-3 text-[15px] font-semibold transition hover:bg-foreground/[0.05]")}
              >
                <span className="grid size-9 place-items-center rounded-full tint-blue">
                  <Gauge className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">{labels.overview}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </section>
          )}

          {/* Like the main menu: each group one card, a small title, then its pages as two columns of
              icon tiles (no card per tile). The bin is in the last list. */}
          {groups.slice(1).filter((g) => !g.items.every((i) => i.href.endsWith("/trash"))).map((g, gi) => (
            <section key={gi} className="rounded-2xl bg-card p-2 shadow-soft">
              {g.title && <p className="mb-1 mt-1 px-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{g.title}</p>}
              <div className="grid grid-cols-2 gap-1">
                {g.items.map((i) => {
                  const on = i === active;
                  const tint = TINTS[n++ % TINTS.length];
                  return (
                    <Link
                      key={i.href}
                      href={i.href}
                      onClick={() => setOpen(false)}
                      aria-current={on ? "page" : undefined}
                      className={cn("flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[14px] font-semibold leading-snug transition", on ? "bg-foreground/[0.07]" : "hover:bg-foreground/[0.05]")}
                    >
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tint)}>
                        <i.icon className="size-[18px]" />
                      </span>
                      <span className="min-w-0">{i.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}

          {/* Settings, help and the bin (always last). */}
          <section className="flex flex-col rounded-2xl bg-card p-2 shadow-soft">
            {[
              { href: `/${lang}/account`, label: G.settings, icon: Settings },
              { href: `/${lang}/help`, label: G.help, icon: LifeBuoy },
              { href: `${base}/trash`, label: labels.trash, icon: Trash2 },
            ].map((r) => (
              <Link key={r.href} href={r.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-[15px] font-semibold transition hover:bg-foreground/[0.05]">
                <span className="grid size-9 place-items-center rounded-full bg-muted">
                  <r.icon className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">{r.label}</span>
                <ChevronRight className="size-4 text-muted-foreground/70" />
              </Link>
            ))}
          </section>
        </div>
      </Overlay>
    </div>
  );
}
