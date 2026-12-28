"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

/*
 * Notes moves between our pages (for in-app "back" buttons and scroll restoring) and shows that a
 * tapped link is opening (see going()).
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

/*
 * "It's going": a tap on a link to another page dims that link at once, and if the page takes more
 * than a moment a thin moving line shows at the top. Never on back/forward (those are instant from
 * the cache) and never for the same page. Plain DOM, shared by every shell.
 */
let goingTimer: ReturnType<typeof setTimeout> | undefined;
let safety: ReturnType<typeof setTimeout> | undefined;
let goingLink: HTMLElement | null = null;
let doneTimer: ReturnType<typeof setTimeout> | undefined;

function going(a: HTMLElement) {
  stopGoing(false);
  goingLink = a;
  a.dataset.going = "";
  // A quick page (cache, prefetch) opens before the line would show: no flash for those.
  goingTimer = setTimeout(() => document.documentElement.classList.add("nd-going"), 120);
  safety = setTimeout(() => stopGoing(), 12_000);
}

/** The page arrived: if the line is showing, it runs to the end and fades (`finish`), else nothing. */
function stopGoing(finish = true) {
  clearTimeout(goingTimer);
  clearTimeout(safety);
  clearTimeout(doneTimer);
  const html = document.documentElement;
  const showing = html.classList.contains("nd-going");
  html.classList.remove("nd-going");
  if (finish && showing) {
    html.classList.add("nd-going-done");
    doneTimer = setTimeout(() => html.classList.remove("nd-going-done"), 480);
  } else html.classList.remove("nd-going-done");
  if (goingLink) delete goingLink.dataset.going;
  goingLink = null;
}

/** A link that opened something on this page after all (a study tool in Disha): no line at the top. */
export function stayHere() {
  stopGoing(false);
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
        const to = new URL(a.href, location.href);
        if (to.origin !== location.origin) return;
        const other = to.pathname !== location.pathname || to.search !== location.search;
        if (other && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !a.hasAttribute("download")) going(a);
        sessionStorage.setItem("nd.inapp", "1");
        // Where this page was scrolled to, for coming back to it (feeds load late, so the browser alone often misses).
        sessionStorage.setItem(`nd.y:${location.pathname}${location.search}`, String(Math.round(window.scrollY)));
      } catch {}
    };
    const onPop = () => {
      popped = true;
      stopGoing(false);
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  // Back into another shell (community ↔ profile): this bar is new, so restore on mount too.
  useEffect(() => {
    stopGoing();
    return restoreAfterPop();
  }, []);
  useEffect(() => {
    if (last.current === url) return;
    last.current = url;
    stopGoing();
    // Remembered for "back" buttons (a profile's top bar): there is a page of ours to go back to.
    try {
      sessionStorage.setItem("nd.inapp", "1");
    } catch {}
    return restoreAfterPop();
  }, [url]);
  return <div aria-hidden className="nd-going-bar" />;
}

export function NavProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
