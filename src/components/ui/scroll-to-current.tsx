"use client";

import { useEffect, useRef } from "react";

/** The nearest ancestor that scrolls vertically (a drawer body or a sticky sidebar), never the page itself. */
function scroller(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement ?? null; p && p !== document.body; p = p.parentElement) {
    const y = getComputedStyle(p).overflowY;
    if ((y === "auto" || y === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

/**
 * Put inside a lesson list (contents drawer, course sidebar). When the list appears, its scroll box moves so the
 * current lesson (`aria-current="page"`) sits about a third of the way down, so nobody has to scroll to find
 * where they are. Only the list scrolls, never the page.
 */
export function ScrollToCurrent({ watch }: { /** Scroll again when this changes (e.g. a chapter opened). */ watch?: unknown }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = mark.current?.parentElement;
    if (!root) return;
    const frame = requestAnimationFrame(() => {
      const target = root.querySelector<HTMLElement>('[aria-current="page"]');
      const box = scroller(target);
      if (!target || !box) return;
      const t = target.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      // Already fully in view: leave the list where it is.
      if (t.top >= b.top && t.bottom <= b.bottom) return;
      box.scrollTop += t.top - b.top - box.clientHeight / 3;
    });
    return () => cancelAnimationFrame(frame);
  }, [watch]);
  return <span ref={mark} hidden />;
}
