"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

function position(anchor: HTMLElement | null, panel: HTMLElement | null, width: number, above: boolean) {
  const a = anchor?.getBoundingClientRect();
  if (!a) return null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(width, vw - 16);
  const left = Math.max(8, Math.min(a.left + a.width / 2 - w / 2, vw - w - 8));
  const h = panel?.offsetHeight ?? 0;
  // Below the button, above it when there's no room below; `above`: the other way round.
  const below = a.bottom + 6;
  const over = a.top - 6 - h;
  const top = h && over > 8 && (above || below + h > vh - 8) ? over : below;
  return { top, left, w };
}

/**
 * A small panel under (or above) a button: rendered into <body> at fixed coordinates and kept
 * fully on screen (8px from every edge), so it is never cut off at the side of a phone. Closes on
 * a tap anywhere else, Escape, scrolling the page away, or resizing.
 */
export function Popover({
  open,
  onClose,
  anchor,
  width = 288,
  above = false,
  className,
  children,
  label,
}: {
  open: boolean;
  onClose: () => void;
  anchor: React.RefObject<HTMLElement | null>;
  width?: number;
  /** Rather above the button: for one near the foot of a chat, where a writing box covers what is below. */
  above?: boolean;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ top: number; left: number; w: number } | null>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });


  useLayoutEffect(() => {
    if (!open) return;
    const go = () => setAt(position(anchor.current, panel.current, width, above));
    go();
    const raf = requestAnimationFrame(go); // again once the panel has its height
    return () => cancelAnimationFrame(raf);
  }, [open, anchor, width, above]);

  useEffect(() => {
    if (!open) return;
    const inside = (t: EventTarget | null) => t instanceof Node && (panel.current?.contains(t) || anchor.current?.contains(t));
    const onDown = (e: PointerEvent) => !inside(e.target) && close.current();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && panel.current?.contains(e.target)) return;
      const r = anchor.current?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight) close.current();
      else setAt(position(anchor.current, panel.current, width, above));
    };
    const onResize = () => close.current();
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, anchor, width, above]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={panel}
      role="dialog"
      aria-label={label}
      style={{ top: at?.top ?? -9999, left: at?.left ?? 0, width: at?.w ?? width }}
      className={cn("fixed z-[80] rounded-2xl bg-card p-3 text-left text-[13px] leading-relaxed text-foreground shadow-float ring-1 ring-border", className)}
    >
      {children}
    </div>,
    document.body,
  );
}
