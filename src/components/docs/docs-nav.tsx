"use client";

import { ChevronDown, Lock, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { roleAtLeast, type Role } from "@/lib/auth/roles";
import type { NavSection } from "@/lib/docs";
import { cn } from "@/lib/utils";

import { SECTION_ICON } from "./icons";

type Labels = { menu: string; close: string; teamOnly: string; title: string };

/** Sections the reader may open: public ones, and team ones their role allows. */
function useVisible(nav: NavSection[]) {
  const { user } = useAccount();
  const role = (user?.role ?? null) as Role | null;
  return nav.filter((s) => !s.team || (role && roleAtLeast(role, s.min)));
}

function Tree({
  nav,
  labels,
  onNavigate,
}: {
  nav: NavSection[];
  labels: Labels;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? "";
  const visible = useVisible(nav);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  return (
    <nav aria-label={labels.title} className="flex flex-col gap-1 text-[15px]">
      {visible.map((s, i) => {
        const I = SECTION_ICON[s.icon];
        const open = !closed[s.id];
        const firstTeam = s.team && !visible[i - 1]?.team;
        return (
          <div
            key={s.id}
            className={cn(firstTeam && "mt-3 border-t border-border pt-3")}
          >
            {firstTeam && (
              <p className="mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Lock className="size-3" /> {labels.teamOnly}
              </p>
            )}
            <button
              type="button"
              onClick={() => setClosed((c) => ({ ...c, [s.id]: open }))}
              aria-expanded={open}
              className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left font-semibold transition hover:bg-muted"
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-lg",
                  I.tint,
                )}
              >
                <I.icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1 truncate">{s.title}</span>
              <ChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition",
                  !open && "-rotate-90",
                )}
              />
            </button>
            {open && (
              <ul className="mb-1 ml-[1.35rem] mt-0.5 border-l border-border pl-2">
                {s.pages.map((p) => {
                  const active = pathname === p.href;
                  return (
                    <li key={p.href}>
                      <Link
                        href={p.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "-ml-[9px] block border-l-2 py-1.5 pl-3 pr-2 text-sm leading-snug transition",
                          active
                            ? "border-foreground font-semibold text-foreground"
                            : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                        )}
                      >
                        {p.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

/** The docs' left column on computers. */
export function DocsSidebar({
  nav,
  labels,
}: {
  nav: NavSection[];
  labels: Labels;
}) {
  return (
    <aside className="nd-scroll-thin sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto py-6 pr-3 lg:block print:hidden">
      <Tree nav={nav} labels={labels} />
    </aside>
  );
}

/** Phones and tablets: the same tree in a sheet from the left. */
export function DocsMobileMenu({
  nav,
  labels,
}: {
  nav: NavSection[];
  labels: Labels;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    queueMicrotask(() => setOpen(false));
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={labels.menu}
        aria-expanded={open}
        className="grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-muted lg:hidden"
      >
        <Menu className="size-5" />
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={labels.menu}
          >
            <button
              type="button"
              aria-label={labels.close}
              className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
              onClick={() => setOpen(false)}
            />
            <div className="nd-scroll-thin absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-background p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-bold">{labels.title}</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={labels.close}
                  className="grid size-9 place-items-center rounded-full hover:bg-muted"
                >
                  <X className="size-5" />
                </button>
              </div>
              <Tree
                nav={nav}
                labels={labels}
                onNavigate={() => setOpen(false)}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** Renders its children only for readers whose role may see team docs. */
export function TeamOnly({
  min = "editor",
  children,
}: {
  min?: Role;
  children: React.ReactNode;
}) {
  const { user } = useAccount();
  return user && roleAtLeast(user.role as Role, min) ? <>{children}</> : null;
}
