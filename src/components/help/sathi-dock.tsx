"use client";

import { Loader2, X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

// The chat (and its Markdown renderer) loads the first time Sathi is opened, not with every page.
const SupportChat = dynamic(() => import("./support-chat").then((m) => m.SupportChat), {
  ssr: false,
  loading: () => (
    <div className="grid flex-1 place-items-center text-muted-foreground" aria-busy="true">
      <Loader2 className="size-6 animate-spin" />
    </div>
  ),
});

type A = Dict["help"]["agent"];

/** Open Sathi's popup from anywhere (chat list, a docs page button): `openSathi("optional question")`. */
export function openSathi(question?: string) {
  window.dispatchEvent(new CustomEvent("nd:sathi", { detail: { question } }));
}

const POS = "nd.sathi.pos";
const HIDDEN = "nd.sathi.hidden";
// The same size and edge as the chat heads (components/messages/chat-dock.tsx), so the two line up.
const SIZE = 56;
const GAP = 12;
const MARGIN = 12;

type Pos = { x: number; y: number };

/**
 * In the help centre and the docs only (elsewhere Sathi is a chat in the chat dock):
 * Sathi as a Messenger-style chat head: a round bubble you can drag anywhere (it settles on the
 * nearest side), tap to open the chat window, drag onto the X to close. Desktop: a window bottom-right;
 * phones: a full-screen sheet. The bubble appears only once Sathi was opened in this tab (from the chat
 * list, the help centre's "ask Sathi" or a docs button), unless Customise says "every page". Hidden on /help/ask (the full
 * page) and during an exam.
 */
export function SathiDock({ locale, labels: L }: { locale: Locale; labels: A }) {
  const pathname = usePathname() ?? "";
  // Customise → Sathi bubble: only once opened (default, stored as "help"), waiting on every page, or off.
  // Like the chat bubbles, nothing floats over the page until the reader opens Sathi.
  // No setting any more: Sathi behaves like any chat — it appears once opened (from the chat list or "ask Sathi").
  const mode: string = "help";
  const home = mode === "everywhere";
  // Elsewhere Sathi is a chat in the chat dock (components/messages/chat-dock.tsx).
  // The help centre, the docs and the full messages page (where the chat dock is off).
  const inHelp = pathname.startsWith(`/${locale}/help`) || pathname.startsWith(`/${locale}/docs`) || pathname.startsWith(`/${locale}/messages`);
  const off = !inHelp || /\/exams\/attempt\/|\/learn\/[^/]+\/quiz\/|\/admin(\/|$)|\/embed\//.test(pathname);
  const [open, setOpen] = useState(false);
  // A question to send once (from openSathi("…")); `ask` changes only for a new one, so minimising and
  // opening again never sends anything by itself.
  const [ask, setAsk] = useState<{ q?: string; n: number }>({ n: 0 });
  const [mounted, setMounted] = useState(false); // the chat stays mounted once opened (minimise only hides it)
  const [heads, setHeads] = useState(0); // chat heads on screen: the bubble sits above them
  const router = useRouter();
  const pushed = useRef(false); // our history entry is on top (so "back" closes the chat first)
  const goTo = useRef<string | null>(null); // a link tapped inside the chat: followed once the chat is closed
  const [summoned, setSummoned] = useState(false); // opened at least once in this tab (shows the bubble everywhere)
  const [hidden, setHidden] = useState(true); // closed by the reader for this tab
  const [pos, setPos] = useState<Pos | null>(null);
  const [drag, setDrag] = useState<{ dx: number; dy: number; moved: boolean; overClose: boolean } | null>(null);
  const bubble = useRef<HTMLButtonElement>(null);

  // Restore position and the "closed" choice (this tab only).
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(POS) ?? "null") as Pos | null;
      const h = sessionStorage.getItem(HIDDEN) === "1";
      const s = sessionStorage.getItem("nd.sathi.summoned") === "1";
      queueMicrotask(() => {
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) setPos(clamp(p));
        setHidden(h);
        setSummoned(s);
      });
    } catch {
      queueMicrotask(() => setHidden(false));
    }
  }, []);

  // Open requests from anywhere.
  useEffect(() => {
    const on = (e: Event) => {
      const path = window.location.pathname;
      if (!path.startsWith(`/${locale}/help`) && !path.startsWith(`/${locale}/docs`)) return;
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      if (q) setAsk((a) => ({ q, n: a.n + 1 }));
      setOpen(true);
      setHidden(false);
      setSummoned(true);
      try {
        sessionStorage.removeItem(HIDDEN);
        sessionStorage.setItem("nd.sathi.summoned", "1");
      } catch {}
    };
    window.addEventListener("nd:sathi", on);
    return () => window.removeEventListener("nd:sathi", on);
  }, [locale]);

  useEffect(() => {
    if (open) queueMicrotask(() => setMounted(true));
  }, [open]);

  // Chat heads on screen (published by ChatDock).
  useEffect(() => {
    const read = () => setHeads(Number(document.documentElement.dataset.heads ?? 0) || 0);
    read();
    window.addEventListener("nd:heads", read);
    return () => window.removeEventListener("nd:heads", read);
  }, []);

  // "Back" while the chat is open closes it (back to the bubble or the chat list) instead of leaving
  // the page: opening adds one history entry, and going back removes it.
  useEffect(() => {
    if (!open) return;
    if (!pushed.current) {
      window.history.pushState({ ...window.history.state, ndSathi: 1 }, "");
      pushed.current = true;
    }
    // Tells the chat list (ChatDock) that this "back" was Sathi's, not one of its own steps.
    document.documentElement.dataset.sathi = "open";
    const onPop = () => {
      pushed.current = false;
      setTimeout(() => delete document.documentElement.dataset.sathi, 0);
      setOpen(false);
      const to = goTo.current;
      goTo.current = null;
      if (to) router.push(to);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open, router]);

  /** Close the chat window (the bubble stays): through history when we added an entry. */
  const minimise = useCallback(() => {
    if (pushed.current) window.history.back();
    else {
      setOpen(false);
      delete document.documentElement.dataset.sathi;
    }
  }, []);

  // Another page (a link elsewhere on the page, or the browser): the chat folds back into its bubble.
  useEffect(() => {
    queueMicrotask(() => setOpen(false));
    pushed.current = false;
    delete document.documentElement.dataset.sathi;
  }, [pathname]);

  // Links inside the chat: close it first, then go (so "back" on the next page returns here).
  const onLinkClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
    if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const url = new URL(a.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    e.preventDefault();
    const to = `${url.pathname}${url.search}${url.hash}`;
    if (pushed.current) {
      goTo.current = to;
      window.history.back();
    } else {
      setOpen(false);
      router.push(to);
    }
  };

  // Keep the bubble on screen when the window is resized or the phone rotates.
  useEffect(() => {
    const on = () => setPos((p) => (p ? clamp(p) : p));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // Esc closes the window (back to the bubble).
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && minimise();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open, minimise]);

  const close = useCallback(() => {
    minimise();
    setHidden(true);
    try {
      sessionStorage.setItem(HIDDEN, "1");
    } catch {}
  }, [minimise]);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = bubble.current?.getBoundingClientRect();
    if (!r) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, overClose: false });
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const next = { x: e.clientX - drag.dx, y: e.clientY - drag.dy };
    const cur = pos ?? defaultPos(heads);
    const moved = drag.moved || Math.hypot(next.x - cur.x, next.y - cur.y) > 6;
    if (!moved) return;
    setPos(next);
    setDrag({ ...drag, moved, overClose: nearClose(e.clientX, e.clientY) });
  };
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) {
      if (open) minimise();
      else setOpen(true);
      return;
    }
    if (nearClose(e.clientX, e.clientY)) {
      setPos(null);
      close();
      return;
    }
    // Settle on the nearer side, like a chat head.
    const p = pos ?? defaultPos(heads);
    const settled = clamp({ x: p.x + SIZE / 2 < window.innerWidth / 2 ? MARGIN : window.innerWidth - SIZE - MARGIN, y: p.y });
    setPos(settled);
    try {
      localStorage.setItem(POS, JSON.stringify(settled));
    } catch {}
  };

  if (off) return null;
  const showBubble = open || (mode !== "off" && !hidden && (home || summoned));
  const p = pos ?? defaultPosSafe(heads);

  return (
    <>
      {mounted && (
        <div
          role="dialog"
          aria-label={L.name}
          hidden={!open}
          onClickCapture={onLinkClick}
          className={cn(
            "fixed z-[65] flex overflow-hidden bg-card shadow-float print:hidden",
            !open && "hidden",
            // phones: a full sheet; larger screens: a window above the bubble's corner
            "inset-0 sm:inset-auto sm:bottom-24 sm:right-5 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-3xl sm:border sm:border-border",
          )}
        >
          <SupportChat key={ask.n} locale={locale} labels={L} initial={ask.q} variant="popup" onMinimize={minimise} onClose={close} />
        </div>
      )}

      {drag?.moved && (
        <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-8 z-[61] flex flex-col items-center gap-2">
          <span className={cn("grid size-14 place-items-center rounded-full border-2 bg-background/90 shadow-float transition", drag.overClose ? "scale-125 border-danger text-danger" : "border-border text-muted-foreground")}>
            <X className="size-6" />
          </span>
          <span className="rounded-full bg-background/90 px-3 py-1 text-xs font-medium shadow-soft">{L.dropToClose}</span>
        </div>
      )}

      {showBubble && !(open && isPhone()) && (
        <button
          ref={bubble}
          type="button"
          aria-label={open ? L.minimize : L.open}
          title={L.open}
          aria-expanded={open}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDrag(null)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (open) minimise();
              else setOpen(true);
            }
          }}
          style={{ left: p.x, top: p.y, width: SIZE, height: SIZE, touchAction: "none" }}
          className={cn(
            // Under open chat windows and sheets (z 45+), like any other chat head.
            "fixed z-[44] grid select-none place-items-center rounded-full bg-primary text-xl font-bold text-primary-foreground shadow-float ring-2 ring-card print:hidden",
            drag?.moved ? "scale-110 cursor-grabbing" : "cursor-pointer transition-[left,top,transform] duration-200",
          )}
        >
          {L.name.slice(0, 1)}
          <span aria-hidden className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-background bg-success" />
        </button>
      )}
    </>
  );
}

function isPhone() {
  return typeof window !== "undefined" && window.innerWidth < 640;
}

/**
 * Bottom-right on the same edge as the chat heads (right 12px phones / 20px laptops, above the phone
 * tab bar), and above any chat heads already there, so the bubbles form one neat column.
 */
function defaultPos(heads = 0): Pos {
  const w = typeof window === "undefined" ? 400 : window.innerWidth;
  const h = typeof window === "undefined" ? 800 : window.innerHeight;
  const phone = w < 768;
  const right = phone ? 12 : 20;
  const bottom = phone ? 76 : 24; // 4.75rem tab bar gap / 1.5rem, as the heads
  return { x: w - SIZE - right, y: h - bottom - SIZE - heads * (SIZE + GAP) };
}
function defaultPosSafe(heads = 0): Pos {
  return clamp(defaultPos(heads));
}

function clamp(p: Pos): Pos {
  if (typeof window === "undefined") return p;
  return {
    x: Math.min(window.innerWidth - SIZE - MARGIN, Math.max(MARGIN, p.x)),
    y: Math.min(window.innerHeight - SIZE - MARGIN, Math.max(MARGIN + 56, p.y)),
  };
}

function nearClose(x: number, y: number) {
  return Math.hypot(x - window.innerWidth / 2, y - (window.innerHeight - 60)) < 70;
}
