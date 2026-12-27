"use client";

import { ArrowUpRight, CheckCircle2, ChevronDown, ChevronRight, CornerDownLeft, Menu, Plus, Search, X } from "@/components/icons";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { activeAdminLink, adminCreateFor, adminGroupsFor, adminTint, type AdminAccess, type AdminGroup } from "./admin-sections";
import { useCountVisits } from "./often-used";
import { VoiceButton } from "@/components/ui/voice-button";

const CLOSED_KEY = "nd.adminNav.closed";

/** Groups the person folded away (kept on this device); the group of the open page always shows. */
function useClosedGroups() {
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CLOSED_KEY) ?? "[]");
      if (Array.isArray(v)) queueMicrotask(() => setClosed(v.filter((x) => typeof x === "string")));
    } catch {}
  }, []);
  const toggle = (title: string) =>
    setClosed((c) => {
      const next = c.includes(title) ? c.filter((t) => t !== title) : [...c, title];
      try {
        localStorage.setItem(CLOSED_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  return { closed, toggle };
}

/** The grouped list of admin pages (desktop sidebar and phone drawer). A group's title folds it. */
function GroupList({ groups, base, onNavigate }: { groups: AdminGroup[]; base: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = activeAdminLink(groups, base, pathname);
  const { closed, toggle } = useClosedGroups();
  return (
    <div className="flex flex-col gap-3">
      {groups.map((g) => {
        const here = !!active && g.links.includes(active);
        const open = here || !closed.includes(g.title);
        return (
          <div key={g.title}>
            <button
              type="button"
              onClick={() => !here && toggle(g.title)}
              aria-expanded={open}
              className={cn(
                "mb-1 flex w-full items-center gap-1 rounded-lg px-2 py-0.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition",
                !here && "hover:text-foreground",
              )}
            >
              <span className="min-w-0 flex-1 truncate">{g.title}</span>
              {!here && <ChevronDown aria-hidden className={cn("size-3.5 shrink-0 transition-transform", !open && "-rotate-90")} />}
            </button>
            {open && (
              <ul className="flex flex-col gap-0.5">
                {g.links.map((l) => {
                  const on = l === active;
                  return (
                    <li key={l.href}>
                      <Link
                        href={base + l.href}
                        onClick={onNavigate}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm font-medium transition",
                          on ? "bg-foreground/[0.07] text-foreground" : "text-foreground/80 hover:bg-foreground/[0.05] hover:text-foreground",
                        )}
                      >
                        <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", adminTint(l.href))}>
                          <l.icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{l.label}</span>
                        {on && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-foreground" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Desktop: a sticky, grouped sidebar beside the page. */
export function AdminSidebar({ base, access }: { base: string; access: AdminAccess }) {
  useCountVisits(base, access);
  const groups = adminGroupsFor(access);
  return (
    <nav aria-label="Admin sections" className="hidden w-60 shrink-0 lg:block">
      <div className="sticky top-[5.5rem] max-h-[calc(100dvh-6.5rem)] overflow-y-auto rounded-3xl bg-card p-3 shadow-soft [scrollbar-width:thin]">
        <GroupList groups={groups} base={base} />
      </div>
    </nav>
  );
}

export function AdminSubBar({ base, access, todo }: { base: string; access: AdminAccess; todo: { key: string; label: string; href: string; n: number }[] }) {
  const groups = useMemo(() => adminGroupsFor(access), [access]);
  const pathname = usePathname();
  const current = activeAdminLink(groups, base, pathname);
  const group = current && groups.find((g) => g.links.includes(current));
  return (
    <div className="border-t border-border/70">
      <div className="mx-auto flex h-11 max-w-[90rem] items-center gap-3 px-3 sm:px-4">
        <nav aria-label="Breadcrumb" className="flex min-w-0 shrink-0 items-center gap-1 text-sm">
          <Link href={base} className="hidden text-muted-foreground hover:text-foreground sm:inline">
            Admin
          </Link>
          {group && (
            <>
              <ChevronRight className="hidden size-3.5 text-muted-foreground/60 sm:block" />
              <span className="hidden text-muted-foreground md:inline">{group.title}</span>
              <ChevronRight className="hidden size-3.5 text-muted-foreground/60 md:block" />
            </>
          )}
          {current && (
            <span className="flex min-w-0 items-center gap-1.5 font-semibold" aria-current="page">
              <current.icon className="size-4 shrink-0 text-muted-foreground" />
              <span className="max-w-[9rem] truncate sm:max-w-none">{current.label}</span>
            </span>
          )}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {todo.length === 0 ? (
            <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-success" /> Nothing waiting
            </span>
          ) : (
            <>
              <span className="hidden shrink-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground xl:inline">Waiting</span>
              {todo.map((t) => (
                <Link
                  key={t.key}
                  href={base + t.href}
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-2.5 py-1 text-xs font-medium transition hover:bg-muted"
                >
                  <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold leading-5 text-white">{t.n > 99 ? "99+" : t.n}</span>
                  {t.label}
                </Link>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The left half of the admin header: on phones a menu button (grouped drawer), the app icon with an
 * "Admin" tag; then "Jump to" (Ctrl+K) and "New" shortcuts.
 */
export function AdminTopBar({ base, access, siteHref, brand }: { base: string; access: AdminAccess; siteHref: string; brand: React.ReactNode }) {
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
          <GroupList groups={groups} base={base} onNavigate={() => setDrawer(false)} />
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
