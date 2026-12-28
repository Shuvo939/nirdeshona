"use client";

import { ArrowUpRight, ChevronDown, CornerDownLeft, Menu, Plus, Search, X } from "@/components/icons";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, Suspense, use, useEffect, useMemo, useRef, useState } from "react";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import Link from "@/components/ui/link";
import { ScrollToCurrent } from "@/components/ui/scroll-to-current";
import { Overlay } from "@/components/ui/sheet";
import type { Waiting } from "@/lib/admin/waiting";
import { cn } from "@/lib/utils";

import { activeAdminLink, adminCreateFor, adminGroupOf, adminGroupsFor, adminTint, type AdminAccess, type AdminGroup } from "./admin-sections";
import { useCountVisits } from "./often-used";
import { VoiceButton } from "@/components/ui/voice-button";

type Counts = Promise<Waiting>;

/** How much waits on a page (or in a whole area, while it is folded). */
function Count({ of, hrefs }: { of: Counts; hrefs: string[] }) {
  const w = use(of);
  const n = hrefs.reduce((a, h) => a + (w[h] ?? 0), 0);
  if (!n) return null;
  return (
    <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-foreground px-1.5 text-[11px] font-bold tabular-nums text-background">
      {n > 99 ? "99+" : n}
      <span className="sr-only"> waiting</span>
    </span>
  );
}

/**
 * The admin menu (sidebar on computers, drawer on phones): one row per area. An area with several pages
 * opens under its row, one at a time; the open page's area is open from the start, and the list scrolls
 * to the open page by itself.
 */
function GroupList({ groups, base, waiting, onNavigate }: { groups: AdminGroup[]; base: string; waiting: Counts; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = activeAdminLink(groups, base, pathname);
  const here = adminGroupOf(groups, active)?.title ?? null;
  const [open, setOpen] = useState<string | null>(here);
  const [last, setLast] = useState(here);
  if (last !== here) {
    setLast(here);
    setOpen(here);
  }
  const row = "flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left text-[15px] font-medium transition";
  const badge = (hrefs: string[]) => (
    <Suspense fallback={null}>
      <Count of={waiting} hrefs={hrefs} />
    </Suspense>
  );
  return (
    <div className="flex flex-col gap-0.5">
      <ScrollToCurrent watch={pathname} />
      {groups.map((g, i) => {
        const single = g.links.length === 1 ? g.links[0]! : null;
        const isHere = g.title === here;
        const shown = open === g.title;
        const icon = (
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", adminTint(g.links[0]!.href))}>
            <g.icon className="size-4" />
          </span>
        );
        return (
          <Fragment key={g.title}>
            {g.under && g.under !== groups[i - 1]?.under && <p className="mb-1 mt-3 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.under}</p>}
            {single ? (
              <Link
                href={base + single.href}
                onClick={onNavigate}
                aria-current={single === active ? "page" : undefined}
                className={cn(row, single === active ? "bg-foreground/[0.07] text-foreground" : "text-foreground/80 hover:bg-foreground/[0.05] hover:text-foreground")}
              >
                {icon}
                <span className="min-w-0 flex-1 truncate">{single.label}</span>
                {badge([single.href])}
              </Link>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => setOpen(shown ? null : g.title)}
                  aria-expanded={shown}
                  className={cn(row, isHere && !shown ? "bg-foreground/[0.07] text-foreground" : isHere ? "text-foreground" : "text-foreground/80 hover:bg-foreground/[0.05] hover:text-foreground")}
                >
                  {icon}
                  <span className={cn("min-w-0 flex-1 truncate", isHere && "font-semibold")}>{g.title}</span>
                  {!shown && badge(g.links.map((l) => l.href))}
                  <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", shown && "rotate-180")} />
                </button>
                <div inert={!shown} className={cn("grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none", shown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                  <ul className="ml-[1.6rem] min-h-0 overflow-hidden border-l border-border pl-3">
                    {g.links.map((l) => {
                      const on = l === active;
                      return (
                        <li key={l.href} className="py-px first:pt-1 last:pb-1.5">
                          <Link
                            href={base + l.href}
                            onClick={onNavigate}
                            aria-current={on ? "page" : undefined}
                            className={cn(
                              "flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-medium transition max-lg:min-h-10",
                              on ? "bg-foreground/[0.07] font-semibold text-foreground" : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
                            )}
                          >
                            <span className="min-w-0 flex-1 truncate">{l.label}</span>
                            {badge([l.href])}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

/** Computers: inside the full-height sidebar (ui/side-shell.tsx). */
export function AdminSidebar({ base, access, waiting }: { base: string; access: AdminAccess; waiting: Counts }) {
  useCountVisits(base, access);
  const groups = useMemo(() => adminGroupsFor(access), [access]);
  return (
    <nav aria-label="Admin sections">
      <GroupList groups={groups} base={base} waiting={waiting} />
    </nav>
  );
}

/**
 * The left half of the admin header: on phones a menu button (grouped drawer), the app icon with an
 * "Admin" tag; then "Jump to" (Ctrl+K) and "New" shortcuts.
 */
export function AdminTopBar({ base, access, siteHref, brand, waiting }: { base: string; access: AdminAccess; siteHref: string; brand: React.ReactNode; waiting: Counts }) {
  const groups = useMemo(() => adminGroupsFor(access), [access]);
  const create = adminCreateFor(access);
  const [drawer, setDrawer] = useState(false);
  const [jump, setJump] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setJump(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
      {/* Same look as the main site's dashboard header: round grey buttons, the logo, a hairline and the name. */}
      <button type="button" onClick={() => setDrawer(true)} aria-label="Admin menu" aria-expanded={drawer} className={cn(HEADER_BTN, "lg:hidden")}>
        <Menu className={HEADER_ICON} />
      </button>
      <Link href={base} className="flex shrink-0 items-center rounded-xl transition active:scale-95" aria-label="Admin dashboard">
        {brand}
      </Link>
      <Link href={base} className="flex h-7 shrink-0 translate-y-[2px] items-center whitespace-nowrap border-l border-border pl-2.5 max-[399px]:hidden text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground lg:text-[15px]">
        Admin
      </Link>

      <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-6">
        {create.length > 0 && <CreateMenu base={base} items={create} />}
        {/* Phones: a round search button; computers: the "Jump to…" field with its shortcut. */}
        <button
          type="button"
          onClick={() => setJump(true)}
          className={cn(HEADER_BTN, "lg:flex lg:h-10 lg:w-72 lg:items-center lg:gap-2 lg:rounded-full lg:px-3.5 lg:text-sm lg:text-muted-foreground")}
          aria-label="Jump to an admin page"
        >
          <Search className={cn(HEADER_ICON, "lg:size-4 lg:shrink-0")} />
          <span className="hidden lg:inline">Jump to…</span>
          <kbd className="ml-auto hidden rounded-md border border-border px-1.5 py-0.5 font-sans text-[11px] lg:inline">Ctrl K</kbd>
        </button>
      </div>
      <Link href={siteHref} className="hidden h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-foreground/75 transition hover:bg-muted hover:text-foreground xl:flex">
        View site <ArrowUpRight className="size-3.5" />
      </Link>

      <Overlay open={drawer} onClose={() => setDrawer(false)} side="left" title="Admin" hideFrom="lg" footer={<Link href={siteHref} onClick={() => setDrawer(false)} className="flex items-center justify-center gap-1.5 rounded-xl bg-muted py-2.5 text-sm font-semibold">View site <ArrowUpRight className="size-3.5" /></Link>}>
        <div className="p-3">
          <GroupList groups={groups} base={base} waiting={waiting} onNavigate={() => setDrawer(false)} />
        </div>
      </Overlay>
      <JumpDialog open={jump} onClose={() => setJump(false)} groups={groups} create={create} base={base} />
    </div>
  );
}

function CreateMenu({ base, items }: { base: string; items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [last, setLast] = useState(pathname);
  if (last !== pathname) {
    setLast(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="New" className={cn(HEADER_BTN, open && "bg-foreground text-background", "lg:flex lg:w-auto lg:gap-1 lg:px-3.5 lg:text-sm lg:font-semibold")}>
        <Plus className={cn(HEADER_ICON, "lg:size-4")} /> <span className="hidden lg:inline">New</span> <ChevronDown className="hidden size-3.5 opacity-70 lg:block" />
      </button>
      {open && (
        <div role="menu" className="animate-menu-in absolute right-0 top-full z-50 mt-4 w-60 lg:mt-5 overflow-hidden rounded-2xl bg-card p-1.5 shadow-float">
          {items.map((i) => (
            <Link key={i.href} role="menuitem" href={base + i.href} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted">
              <Plus className="size-3.5 text-muted-foreground" /> {i.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** Ctrl+K: type to find any admin page or shortcut, Enter to open. */
function JumpDialog({ open, onClose, groups, create, base }: { open: boolean; onClose: () => void; groups: AdminGroup[]; create: { href: string; label: string }[]; base: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  // The overlay focuses its panel on the next frame; take focus back for typing.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => input.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);
  const all = useMemo(
    () => [
      ...groups.flatMap((g) => g.links.map((l) => ({ href: base + l.href, label: l.label, group: g.title, icon: l.icon, hay: `${l.label} ${g.title} ${l.keywords ?? ""}`.toLowerCase() }))),
      ...create.map((c) => ({ href: base + c.href, label: `New ${c.label.toLowerCase()}`, group: "Create", icon: Plus, hay: `new create add ${c.label}`.toLowerCase() })),
    ],
    [groups, create, base],
  );
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? all.filter((a) => words.every((w) => a.hay.includes(w))) : all;
  const go = (href: string) => {
    onClose();
    setQ("");
    router.push(href);
  };
  return (
        // Full screen on phones (like the main site's search); a centred window from md up.
    <Overlay open={open} onClose={onClose} side="full" className="md:h-auto md:max-h-[80dvh] md:w-[min(36rem,calc(100%-2rem))]" bodyClassName="p-0">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-card px-4 pt-[env(safe-area-inset-top)]">
        <Search className="size-4 text-muted-foreground" />
        <input
          ref={input}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, hits.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            }
            if (e.key === "Enter" && hits[sel]) go(hits[sel].href);
          }}
          placeholder="Jump to… (questions, users, settings)"
          aria-label="Jump to an admin page"
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <VoiceButton label="Search by voice" onText={(t) => (setQ(t), setSel(0))} />
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted md:hidden">
          <X className="size-5" />
        </button>
      </div>
      <ul className="max-h-[60dvh] overflow-y-auto p-2">
        {hits.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches “{q}”.</li>}
        {hits.map((h, i) => (
          <li key={h.href + h.label}>
            <button
              type="button"
              onMouseEnter={() => setSel(i)}
              onClick={() => go(h.href)}
              className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm", i === sel ? "bg-muted" : "")}
            >
              <h.icon className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 font-medium">{h.label}</span>
              <span className="text-xs text-muted-foreground">{h.group}</span>
              {i === sel && <CornerDownLeft className="size-3.5 text-muted-foreground" />}
            </button>
          </li>
        ))}
      </ul>
    </Overlay>
  );
}
