"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

/*
 * Thin top bar while a page is loading: starts on any same-origin link click,
 * finishes when the URL changes. No router internals needed.
 */
function Bar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const url = `${pathname}?${search}`;
  const last = useRef(url);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const to = new URL(a.href, location.href);
      if (to.origin !== location.origin || (to.pathname === location.pathname && to.search === location.search)) return;
      setWidth(12);
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(() => setWidth((w) => (w < 85 ? w + (90 - w) * 0.12 : w)), 200);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (last.current === url) return;
    last.current = url;
    if (timer.current) clearInterval(timer.current);
    const t1 = setTimeout(() => setWidth(100), 0);
    const t2 = setTimeout(() => setWidth(0), 350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [url]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[3px]">
      <div
        className="h-full bg-gradient-to-r from-primary via-primary to-accent shadow-[0_0_8px_var(--primary)]"
        style={{ width: `${width}%`, opacity: width === 0 ? 0 : 1, transition: width === 0 ? "opacity 200ms" : "width 200ms ease-out" }}
      />
    </div>
  );
}

export function NavProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
