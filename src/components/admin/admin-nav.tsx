"use client";

import { ArrowUpRight, ChevronDown, CornerDownLeft, Menu, Plus, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { activeAdminLink, adminCreateFor, adminGroupsFor, type AdminAccess, type AdminGroup } from "./admin-sections";

/** The grouped list of admin pages (desktop sidebar and phone drawer). */
function GroupList({ groups, base, onNavigate }: { groups: AdminGroup[]; base: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = activeAdminLink(groups, base, pathname);
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.title}</p>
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
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition",
                      on ? "bg-primary text-primary-foreground" : "text-foreground/75 hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <l.icon className={cn("size-4 shrink-0", on ? "" : "text-muted-foreground")} />
                    <span className="truncate">{l.label}</span>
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

/** Desktop: a sticky, grouped sidebar beside the page. */
export function AdminSidebar({ base, access }: { base: string; access: AdminAccess }) {
  const groups = adminGroupsFor(access);
  return (
    <nav aria-label="Admin sections" className="hidden w-60 shrink-0 lg:block">
      <div className="sticky top-[4.5rem] max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-3xl border border-border bg-card p-3 shadow-soft [scrollbar-width:thin]">
        <GroupList groups={groups} base={base} />
      </div>
    </nav>
  );
}

/**
 * The left half of the admin header: on phones a menu button (grouped drawer), the brand with an
 * "Admin" tag and the current page; then "Jump to" (Ctrl+K) and "New" shortcuts.
 */
export function AdminTopBar({ base, access, siteHref, brand }: { base: string; access: AdminAccess; siteHref: string; brand: React.ReactNode }) {
  const groups = useMemo(() => adminGroupsFor(access), [access]);
  const create = adminCreateFor(access);
  const pathname = usePathname();
  const current = activeAdminLink(groups, base, pathname);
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
      <button type="button" onClick={() => setDrawer(true)} aria-label="Admin menu" aria-expanded={drawer} className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground/80 lg:hidden">
        <Menu className="size-[19px]" />
      </button>
      <Link href={base} className="flex shrink-0 items-center gap-2" aria-label="Admin dashboard">
        {brand}
        <span className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground sm:text-[11px]">Admin</span>
      </Link>
      {current && (
        <span className="ml-1 hidden min-w-0 items-center gap-1.5 truncate border-l border-border pl-3 text-sm font-medium text-muted-foreground sm:flex lg:hidden">
          <current.icon className="size-4 shrink-0" /> <span className="truncate">{current.label}</span>
        </span>
      )}

      <button
        type="button"
        onClick={() => setJump(true)}
        className="ml-auto flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm text-muted-foreground transition hover:bg-muted lg:ml-6 lg:w-72"
        aria-label="Jump to an admin page"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden lg:inline">Jump to…</span>
        <kbd className="ml-auto hidden rounded-md border border-border px-1.5 py-0.5 font-sans text-[11px] lg:inline">Ctrl K</kbd>
      </button>
      {create.length > 0 && <CreateMenu base={base} items={create} />}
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
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex h-10 items-center gap-1 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
        <Plus className="size-4" /> <span className="hidden sm:inline">New</span> <ChevronDown className="hidden size-3.5 opacity-70 sm:block" />
      </button>
      {open && (
        <div role="menu" className="animate-menu-in absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl bg-card p-1.5 shadow-float">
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
    <Overlay open={open} onClose={onClose} side="center" className="sm:max-w-lg" bodyClassName="p-0">
      <div className="flex items-center gap-2 border-b border-border px-4">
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
