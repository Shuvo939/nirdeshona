"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "@/components/icons";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import Link from "@/components/ui/link";


/**
 * A titled row of cards that slides sideways: swipe on phones, arrow buttons and the wheel on
 * desktop, and a "View all" link. Children should be fixed-width items (see `railItem`).
 */
export function Rail({
  title,
  all,
  labels,
  children,
  className,
}: {
  title: ReactNode;
  all?: { href: string; label: string };
  labels: { prev: string; next: string };
  children: ReactNode;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    measure();
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const go = (dir: 1 | -1) => {
    const el = box.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  const arrow = "grid size-9 place-items-center rounded-full border border-border bg-card text-foreground shadow-soft transition hover:bg-muted disabled:pointer-events-none disabled:opacity-35";
  const scrollable = !(edge.start && edge.end);

  return (
    <section className={className}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="min-w-0 font-display text-[1.45rem] leading-tight text-brand-deep sm:text-2xl">{title}</h2>
        <div className="flex shrink-0 items-center gap-1.5">
          {scrollable && (
            <span className="hidden items-center gap-1.5 sm:flex">
              <button type="button" className={arrow} onClick={() => go(-1)} disabled={edge.start} aria-label={labels.prev}>
                <ChevronLeft className="size-4" />
              </button>
              <button type="button" className={arrow} onClick={() => go(1)} disabled={edge.end} aria-label={labels.next}>
                <ChevronRight className="size-4" />
              </button>
            </span>
          )}
          {all && (
            <Link href={all.href} className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold shadow-soft transition hover:bg-muted">
              {all.label} <ArrowRight className="size-3.5" />
            </Link>
          )}
        </div>
      </div>
      <div
        ref={box}
        onScroll={measure}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-0.5 sm:mx-0 sm:scroll-px-0 sm:px-0"
      >
        {children}
      </div>
    </section>
  );
}

