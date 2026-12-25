"use client";

import { ArrowUp, ChevronDown, ListTree } from "@/components/icons";
import { useEffect, useState } from "react";

import type { DocHeading } from "@/lib/docs/types";
import { cn } from "@/lib/utils";

/** Which heading is being read: the last one above the top fifth of the screen. */
function useActive(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!ids.length) return;
    const onScroll = () => {
      const line = window.innerHeight * 0.2 + 64;
      let cur: string | null = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) cur = id;
      }
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids]);
  return active;
}

function Items({
  headings,
  active,
  onPick,
}: {
  headings: DocHeading[];
  active: string | null;
  onPick?: () => void;
}) {
  return (
    <ul className="flex flex-col text-sm">
      {headings.map((h) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            onClick={onPick}
            className={cn(
              "-ml-px block border-l-2 py-1 leading-snug transition",
              h.depth === 3 ? "pl-6" : "pl-3",
              active === h.id
                ? "border-foreground font-semibold text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** "On this page": a sticky outline with the current section marked (computers). */
export function DocToc({
  headings,
  labels,
}: {
  headings: DocHeading[];
  labels: { onThisPage: string; backToTop: string };
}) {
  const active = useActive(headings.map((h) => h.id));
  if (!headings.length) return null;
  return (
    <nav
      aria-label={labels.onThisPage}
      className="nd-scroll-thin sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto"
    >
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        <ListTree className="size-3.5" /> {labels.onThisPage}
      </p>
      <div className="border-l border-border">
        <Items headings={headings} active={active} />
      </div>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowUp className="size-3.5" /> {labels.backToTop}
      </button>
    </nav>
  );
}

/** The same outline folded under the title (phones and tablets). */
export function DocTocInline({
  headings,
  labels,
}: {
  headings: DocHeading[];
  labels: { onThisPage: string };
}) {
  const [open, setOpen] = useState(false);
  const active = useActive(headings.map((h) => h.id));
  if (headings.length < 2) return null;
  return (
    <div className="my-5 rounded-2xl bg-muted/60 xl:hidden print:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold"
      >
        <ListTree className="size-4" />{" "}
        <span className="flex-1 text-left">{labels.onThisPage}</span>
        <ChevronDown
          className={cn("size-4 transition", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="mx-4 mb-3 border-l border-border">
          <Items
            headings={headings}
            active={active}
            onPick={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

/** A thin bar at the top that fills as the page is read. */
export function ReadProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return (
    <div
      aria-hidden
      className="fixed inset-x-0 top-16 z-30 h-0.5 origin-left bg-foreground/70 print:hidden"
      style={{ transform: `scaleX(${p})` }}
    />
  );
}
