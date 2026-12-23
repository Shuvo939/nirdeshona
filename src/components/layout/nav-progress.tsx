"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

/*
 * No loading bar any more (it flashed badly on back navigation). This only notes that the
 * visitor has moved between our pages, so in-app "back" buttons know there is somewhere to go.
 */
// Shared by every shell's copy of this component: set on back/forward, used once by the page that opens.
let popped = false;

function restoreAfterPop() {
  if (!popped) return;
  popped = false;
  let y = 0;
  try {
    y = Number(sessionStorage.getItem(`nd.y:${location.pathname}${location.search}`) ?? 0);
  } catch {}
  if (!y) return;
  // Back/forward: return to the saved spot, again a few times while the list below fills in.
  const timers = [0, 120, 350, 700, 1200].map((ms) => setTimeout(() => window.scrollY < y - 4 && window.scrollTo(0, y), ms));
  const stop = () => timers.forEach(clearTimeout);
  window.addEventListener("touchstart", stop, { once: true });
  window.addEventListener("wheel", stop, { once: true });
  return () => {
    stop();
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("wheel", stop);
  };
}

function Bar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const url = `${pathname}?${search}`;
  const last = useRef(url);
  // A click on one of our links (any shell) also counts: the next page may sit in another layout.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a");
      if (!a || a.target === "_blank") return;
      try {
        if (new URL(a.href, location.href).origin !== location.origin) return;
        sessionStorage.setItem("nd.inapp", "1");
        // Where this page was scrolled to, for coming back to it (feeds load late, so the browser alone often misses).
        sessionStorage.setItem(`nd.y:${location.pathname}${location.search}`, String(Math.round(window.scrollY)));
      } catch {}
    };
    const onPop = () => {
      popped = true;
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  // Back into another shell (community ↔ profile): this bar is new, so restore on mount too.
  useEffect(() => restoreAfterPop(), []);
  useEffect(() => {
    if (last.current === url) return;
    last.current = url;
    // Remembered for "back" buttons (a profile's top bar): there is a page of ours to go back to.
    try {
      sessionStorage.setItem("nd.inapp", "1");
    } catch {}
    return restoreAfterPop();
  }, [url]);
  return null;
}

export function NavProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
