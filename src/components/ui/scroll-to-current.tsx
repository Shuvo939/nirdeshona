"use client";

import { useEffect, useRef } from "react";

/** The nearest ancestor that scrolls that way (a drawer body, a sticky sidebar, a sliding row), never the page itself. */
function scroller(el: HTMLElement | null, across: boolean): HTMLElement | null {
  for (let p = el?.parentElement ?? null; p && p !== document.body; p = p.parentElement) {
    const css = getComputedStyle(p);
    const flow = across ? css.overflowX : css.overflowY;
    if ((flow === "auto" || flow === "scroll") && (across ? p.scrollWidth > p.clientWidth : p.scrollHeight > p.clientHeight)) return p;
  }
  return null;
}

/**
 * Put inside a list of places (a course's contents, the admin menu; `across` for a sliding row). When the list appears, its scroll box moves so the
 * current one (`aria-current="page"`) sits about a third of the way down, so nobody has to scroll to find
 * where they are. Only the list scrolls, never the page.
 */
export function ScrollToCurrent({ watch, across = false }: { across?: boolean; /** Scroll again when this changes (e.g. a chapter opened). */ watch?: unknown }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = mark.current?.parentElement;
    if (!root) return;
    // Waits for the list to have a size: a part that streams in is hidden for a moment first.
    const list = across ? root : (root.parentElement ?? root);
    const seen = new ResizeObserver(() => {
      if (!list.clientWidth) return;
      seen.disconnect();
      const target = root.querySelector<HTMLElement>('[aria-current="page"]');
      const box = scroller(target, across);
      if (!target || !box) return;
      const t = target.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      // Already fully in view: leave the list where it is.
      if (across) {
        if (t.left < b.left || t.right > b.right) box.scrollLeft += t.left - b.left - (box.clientWidth - t.width) / 2;
        return;
      }
      if (t.top >= b.top && t.bottom <= b.bottom) return;
      box.scrollTop += t.top - b.top - box.clientHeight / 3;
    });
    seen.observe(list);
    return () => seen.disconnect();
  }, [watch, across]);
  return <span ref={mark} hidden />;
}
