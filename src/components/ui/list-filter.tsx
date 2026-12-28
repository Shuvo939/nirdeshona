"use client";

import { ChevronDown } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

export type FilterOption = { href: string; label: string; count?: string; active?: boolean };
export type FilterTab = { key: string; label: string; value: string; options: FilterOption[]; more?: { label: string; options: FilterOption[] }; all?: FilterOption };
export type FilterChip = { key: string; href: string; label: string; count?: string; active: boolean; off?: boolean; live?: boolean };

/**
 * The filter on /exams and /courses: class, group and subject side by side in one card. A tap opens that tab's choices inside the
 * card itself; under it one sliding row of sorts. A choice shows at once and the list below fades until the new one is there.
 */
export function ListFilter({ tabs, groups, chipsLabel, children }: { tabs: FilterTab[]; groups: FilterChip[][]; chipsLabel: string; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<string | null>(null);
  const [last, setLast] = useState(tabs[0]?.key); // stays while the panel closes, so it doesn't empty on the way
  const [chosen, setChosen] = useState<{ key: string; label: string } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !card.current?.contains(e.target as Node) && setOpen(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const chips = groups.filter((g) => g.length);
  const on = chips.flat().filter((c) => c.active).map((c) => c.key).join();
  useEffect(() => {
    const el = row.current;
    const first = el?.querySelector<HTMLElement>("[aria-current]");
    if (el) el.scrollTo({ left: first ? first.offsetLeft - (el.clientWidth - first.offsetWidth) / 2 : 0, behavior: "smooth" });
  }, [on]);

  /** A plain tap changes the list in place; a new-tab tap stays an ordinary link. */
  const go = (key: string, o: { href: string; label: string }) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(null);
    setChosen({ key, label: o.label });
    start(() => router.push(o.href, { scroll: false }));
  };
  const picked = (key: string) => (pending && chosen?.key === key ? chosen.label : null);

  const shown = tabs.find((t) => t.key === last) ?? tabs[0];
  const option = (o: FilterOption) => {
    const now = picked(shown.key);
    const active = now ? now === o.label : o.active;
    return (
      <Link
        key={o.href + o.label}
        href={o.href}
        onClick={go(shown.key, o)}
        aria-current={active ? "true" : undefined}
        className={cn("inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition active:scale-[0.97]", active ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}
      >
        {o.label}
        {o.count && <span className="text-xs tabular-nums opacity-60">{o.count}</span>}
      </Link>
    );
  };

  return (
    <>
      <div className="flex flex-col gap-3" data-list-filter>
        {tabs.length > 0 && (
        <div ref={card} className="max-w-full overflow-hidden rounded-2xl bg-card shadow-soft">
          <div className={cn("grid gap-1.5 p-1.5", tabs.length === 3 ? "grid-cols-[1fr_1fr_1.35fr] sm:grid-cols-3" : tabs.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-expanded={open === t.key}
                aria-controls="list-filter-panel"
                onClick={() => {
                  setLast(t.key);
                  setOpen(open === t.key ? null : t.key);
                }}
                className={cn("flex min-w-0 items-center gap-1 relative rounded-xl px-2.5 py-2 text-left transition-colors duration-200 sm:px-4 [&+button]:before:absolute [&+button]:before:inset-y-3 [&+button]:before:-left-[0.2rem] [&+button]:before:w-px [&+button]:before:bg-border", open === t.key ? "bg-muted" : "hover:bg-muted/60")}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted-foreground">{t.label}</span>
                  <span className="block truncate text-sm font-semibold sm:text-base">{picked(t.key) ?? t.value}</span>
                </span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-300", open === t.key && "rotate-180")} />
              </button>
            ))}
          </div>
          <div id="list-filter-panel" inert={!open} className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
            <div className="min-h-0 overflow-hidden">
              {shown && (
                <div className="flex max-h-[50dvh] flex-col gap-3 overflow-y-auto border-t border-border p-3 sm:p-4">
                  <div className="flex flex-wrap gap-2">{shown.options.map(option)}</div>
                  {shown.more && (
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-semibold text-muted-foreground">{shown.more.label}</p>
                      <div className="flex flex-wrap gap-2">{shown.more.options.map(option)}</div>
                    </div>
                  )}
                  {shown.all && <div className="flex">{option(shown.all)}</div>}
                </div>
              )}
            </div>
          </div>
        </div>
        )}

        {chips.length > 0 && (
          <nav ref={row} aria-label={chipsLabel} className="no-scrollbar relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5">
            {chips.map((g, i) => (
              <span key={i} className="contents">
                {i > 0 && <span aria-hidden className="h-5 w-px shrink-0 bg-foreground/15" />}
                {g.map((c) => {
                  // The tapped one answers at once, before the list does.
                  const active = picked(c.key) ? !c.active : c.active;
                  return (
                    <Link
                      key={c.key}
                      href={c.href}
                      onClick={go(c.key, c)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition active:scale-[0.97]",
                        active ? "bg-foreground text-background" : "bg-card shadow-soft hover:bg-muted",
                        c.off && "opacity-45",
                      )}
                    >
                      {c.live && <span aria-hidden className="size-2 animate-pulse rounded-full bg-danger" />}
                      {c.label}
                      {c.count && <span className="text-xs tabular-nums opacity-60">{c.count}</span>}
                    </Link>
                  );
                })}
              </span>
            ))}
          </nav>
        )}
      </div>
      <div aria-busy={pending} className={cn("flex flex-col gap-5 transition-opacity duration-200", pending && "opacity-50")}>
        {children}
      </div>
    </>
  );
}
