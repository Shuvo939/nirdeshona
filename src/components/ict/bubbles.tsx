"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { NotesIcon, TutorIcon } from "@/components/ict/course-icons";
import { X } from "@/components/icons";
import { cn } from "@/lib/utils";

import { useCourseTalk } from "./talk";

/*
 * Floating bubbles for the course, like chat heads: the AI tutor and the course notes can be kept on
 * screen as round buttons on every course page. They start at the bottom right, just above the phone's
 * bottom bar. Drag one anywhere — on release it settles at the nearer side edge. Drag it onto the
 * close spot that appears at the bottom centre to put it away. Tap to open its panel.
 * Kept per browser in localStorage.
 */

export type BubbleKind = "tutor" | "notes";
const KEY = "nd.ict.bubbles";
const EVENT = "nd:ict-bubbles";
/** Where a bubble rests: side edge and height as a share of the screen (null = default spot). */
type Spot = { side: "left" | "right"; y: number };
type State = { on: BubbleKind[]; at: Partial<Record<BubbleKind, Spot>> };

const SIZE = 56;
const EDGE = 12;

function read(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "") as Partial<State>;
    const on = Array.isArray(s.on) ? s.on.filter((k): k is BubbleKind => k === "tutor" || k === "notes") : [];
    return { on, at: s.at && typeof s.at === "object" ? s.at : {} };
  } catch {
    return { on: [], at: {} };
  }
}
function write(s: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** Keep a panel on screen as a bubble (called from the panel's own "keep as bubble" button). */
export function pinBubble(kind: BubbleKind) {
  const s = read();
  if (!s.on.includes(kind)) write({ ...s, on: [...s.on, kind] });
}

/**
 * The band bubbles may use: below the top header and above the phone's bottom bar (both measured, so
 * safe areas and bar heights are respected). Bubbles never sit on either bar.
 */
function band() {
  const head = document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0;
  const bars = [...document.querySelectorAll("[data-bottom-bar]")].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0 && r.top < window.innerHeight);
  const foot = bars.length ? Math.min(...bars.map((r) => r.top)) : window.innerHeight;
  return { top: Math.max(0, head) + EDGE, bottom: foot - EDGE, w: window.innerWidth, h: window.innerHeight };
}

type Drag = { kind: BubbleKind; dx: number; dy: number; x: number; y: number; startX: number; startY: number; moved: boolean };

/** The bubbles themselves, mounted once in the course shell. */
export function CourseBubbles({ labels }: { labels: { tutor: string; notes: string; close: string } }) {
  const [s, setS] = useState<State>({ on: [], at: {} });
  const [view, setView] = useState({ top: 0, bottom: 0, w: 0, h: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const moved = useRef(false);
  const talk = useCourseTalk();

  useEffect(() => {
    const sync = () => setS(read());
    const size = () => setView(band());
    sync();
    size();
    // Bars can mount after the bubbles (lesson bar, tab bar): measure again once the page has settled.
    const later = setTimeout(size, 400);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("resize", size);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("resize", size);
      clearTimeout(later);
    };
  }, []);

  if (!s.on.length || !view.w) return null;

  const place = (k: BubbleKind, i: number) => {
    const spot = s.at[k];
    const top = clampY(spot ? spot.y * view.h : view.bottom - SIZE - i * (SIZE + 12));
    const left = spot?.side === "left" ? EDGE : view.w - SIZE - EDGE;
    return { left, top };
  };
  const clampY = (y: number) => Math.min(view.bottom - SIZE, Math.max(view.top, y));
  // The close spot: bottom centre, just above the bottom bar, shown while a bubble is dragged.
  const closeX = view.w / 2;
  const closeY = view.bottom - 36;
  const overClose = (d: Drag) => Math.hypot(d.x + SIZE / 2 - closeX, d.y + SIZE / 2 - closeY) < 64;

  const open = (k: BubbleKind) => (k === "tutor" ? window.dispatchEvent(new CustomEvent("nd:ict-tutor", { detail: {} })) : talk.open("notes"));

  const down = (k: BubbleKind, i: number) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = place(k, i);
    e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = false;
    setDrag({ kind: k, dx: e.clientX - p.left, dy: e.clientY - p.top, x: p.left, y: p.top, startX: e.clientX, startY: e.clientY, moved: false });
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const far = drag.moved || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8;
    if (far) moved.current = true;
    setDrag({ ...drag, moved: far, x: Math.min(view.w - SIZE, Math.max(0, e.clientX - drag.dx)), y: clampY(e.clientY - drag.dy) });
  };
  const up = () => {
    if (!drag) return;
    if (drag.moved) {
      if (overClose(drag)) write({ on: s.on.filter((x) => x !== drag.kind), at: s.at });
      else write({ ...s, at: { ...s.at, [drag.kind]: { side: drag.x + SIZE / 2 < view.w / 2 ? "left" : "right", y: drag.y / view.h } } });
    }
    setDrag(null);
  };

  const showClose = drag?.moved;
  const hot = drag && showClose && overClose(drag);

  return (
    <div data-course-bubbles className="print:hidden">
      {showClose && (
        <div
          aria-hidden
          className={cn("pointer-events-none fixed z-[46] grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 transition-all duration-150", hot ? "scale-125 border-danger bg-danger text-background" : "border-white/70 bg-foreground/60 text-white backdrop-blur")}
          style={{ left: closeX, top: closeY }}
        >
          <X className="size-7" strokeWidth={2.6} />
        </div>
      )}
      {s.on.map((k, i) => {
        const Icon = k === "tutor" ? TutorIcon : NotesIcon;
        const label = k === "tutor" ? labels.tutor : labels.notes;
        const dragging = drag?.kind === k && drag.moved;
        const p = dragging ? { left: drag.x, top: drag.y } : place(k, i);
        return (
          <button
            key={k}
            type="button"
            aria-label={label}
            title={label}
            onPointerDown={down(k, i)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => setDrag(null)}
            onClick={() => {
              if (!moved.current) open(k);
            }}
            style={{ left: p.left, top: p.top, width: SIZE, height: SIZE }}
            className={cn(
              "fixed z-[45] grid touch-none select-none place-items-center rounded-full shadow-[0_6px_20px_rgb(0_0_0/0.2)] ring-4 ring-background",
              dragging ? "scale-105 cursor-grabbing" : "cursor-pointer transition-[left,top] duration-300 ease-out active:scale-95",
              k === "tutor" ? "bg-foreground text-background" : "bg-card text-foreground",
            )}
          >
            <Icon className="pointer-events-none size-7" />
          </button>
        );
      })}
    </div>
  );
}
