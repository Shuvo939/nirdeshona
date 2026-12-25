"use client";

import { ChevronDown, ChevronRight, Lock } from "@/components/icons";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { Overlay } from "@/components/ui/sheet";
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

/**
 * Phones and tablets: the docs' contents behind a list button at the far right of the header (like the
 * dashboard's menu). A full-screen sheet on the grey canvas: each section a card with its coloured
 * icon, its pages as rows, the open page marked; team sections under their own label.
 */
export function DocsMobileMenu({ nav, labels }: { nav: NavSection[]; labels: Labels }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "";
  const visible = useVisible(nav);
  const close = () => setOpen(false);
  return (
    <div className="lg:hidden print:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={labels.menu}
        title={labels.menu}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(HEADER_BTN, open && "bg-foreground text-background")}
      >
        <ListIcon className={HEADER_ICON} />
      </button>
      <Overlay open={open} onClose={close} side="full" title={labels.title} closeLabel={labels.close} hideFrom="lg" bodyClassName="bg-(--canvas)">
        <div className="mx-auto flex max-w-xl flex-col gap-3 px-3 pb-10 pt-3">
          {visible.map((s, i) => {
            const I = SECTION_ICON[s.icon];
            const firstTeam = s.team && !visible[i - 1]?.team;
            const here = s.pages.some((p) => p.href === pathname);
            return (
              <div key={s.id} className="flex flex-col gap-2">
                {firstTeam && (
                  <p className="mt-2 flex items-center gap-1.5 px-1 text-[12px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Lock className="size-3.5" /> {labels.teamOnly}
                  </p>
                )}
                <section className="rounded-2xl bg-card p-2 shadow-soft">
                  <h3 className="flex items-center gap-3 px-2 py-1.5">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", I.tint)}>
                      <I.icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1 text-[16px] font-bold">{s.title}</span>
                    {here && <span className="size-2 rounded-full bg-foreground" aria-hidden />}
                  </h3>
                  <ul className="mt-1 flex flex-col">
                    {s.pages.map((p) => {
                      const active = pathname === p.href;
                      return (
                        <li key={p.href}>
                          <Link
                            href={p.href}
                            onClick={close}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex items-center gap-2 rounded-xl px-3 py-2.5 text-[15px] leading-snug transition",
                              active ? "bg-foreground/[0.07] font-semibold text-foreground" : "text-foreground/80 hover:bg-foreground/[0.04] hover:text-foreground",
                            )}
                          >
                            <span className="min-w-0 flex-1">{p.title}</span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            );
          })}
        </div>
      </Overlay>
    </div>
  );
}

/** The list icon Shuvo chose: three dots, three bars. */
function ListIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <circle cx="4" cy="6" r="1.9" />
      <circle cx="4" cy="12" r="1.9" />
      <circle cx="4" cy="18" r="1.9" />
      <rect x="8" y="4.3" width="14" height="3.4" rx="1.7" />
      <rect x="8" y="10.3" width="14" height="3.4" rx="1.7" />
      <rect x="8" y="16.3" width="14" height="3.4" rx="1.7" />
    </svg>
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
