"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { NotesIcon, TutorIcon } from "@/components/ict/course-icons";
import { X } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { useCourseTalk } from "./talk";

/*
 * Floating bubbles for the course, like chat heads: the AI tutor and the course notes can be kept on
 * screen as round buttons on every course page. The first one kept sits lowest, at the bottom right just
 * above the phone's bottom bar; the next goes above it. Drag one anywhere — on release it settles at the
 * nearer side edge. Drop one on another and they become a group with a count: tapping it shows both and
 * turns it into a close button. Drag a bubble or the group onto the close spot at the bottom centre to put
 * it away. Heights are kept from the bottom of the screen, so the bubbles stay still while the phone's
 * address bar slides in and out. Kept per browser in localStorage.
 */

export type BubbleKind = "tutor" | "notes";
const KEY = "nd.ict.bubbles";
const EVENT = "nd:ict-bubbles";
/** Where a bubble rests: side edge and pixels above the bottom bar. */
type Spot = { side: "left" | "right"; up: number };
/** `on` is in the order they were kept. `group` set = they sit together, there. */
type State = { on: BubbleKind[]; at: Partial<Record<BubbleKind, Spot>>; group?: Spot };
const isSpot = (v: unknown): v is Spot => !!v && typeof v === "object" && typeof (v as Spot).up === "number";

const SIZE = 56;
const EDGE = 12;
const GAP = 12;

function read(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "") as Partial<State>;
    const on = Array.isArray(s.on) ? [...new Set(s.on.filter((k): k is BubbleKind => k === "tutor" || k === "notes"))] : [];
    const at: State["at"] = {};
    for (const k of on) if (isSpot(s.at?.[k])) at[k] = s.at[k];
    return { on, at, group: on.length > 1 && isSpot(s.group) ? s.group : undefined };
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
  if (s.on.includes(kind)) return;
  const at = { ...s.at };
  delete at[kind];
  write({ ...s, on: [...s.on, kind], at });
}

/** Screen size and the two bars bubbles never sit on: the header's lower edge and the bottom bar's height. */
function band() {
  const head = document.querySelector("[data-site-header]")?.getBoundingClientRect().bottom ?? 0;
  const bars = [...document.querySelectorAll("[data-bottom-bar]")].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0 && r.top < window.innerHeight);
  const foot = bars.length ? Math.max(...bars.map((r) => window.innerHeight - r.top)) : 0;
  return { head: Math.max(0, head), foot, w: window.innerWidth, h: window.innerHeight };
}

type Id = BubbleKind | "group";
/** x from the left, up = above the bottom bar's resting line. */
type Drag = { id: Id; dx: number; dy: number; x: number; up: number; startX: number; startY: number; moved: boolean };

/** The bubbles themselves, mounted once in the course shell. */
export function CourseBubbles({ labels, locale }: { labels: { tutor: string; notes: string; close: string; group: string; apart: string }; locale: Locale }) {
  const [s, setS] = useState<State>({ on: [], at: {} });
  const [view, setView] = useState({ head: 0, foot: 0, w: 0, h: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [open, setOpen] = useState(false);
  const moved = useRef(false);
  const talk = useCourseTalk();
  const path = usePathname();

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
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  if (!s.on.length || !view.w) return null;

  const base = view.foot + EDGE;
  const clampUp = (up: number) => Math.max(0, Math.min(view.h - view.head - EDGE - SIZE - base, up));
  const grouped = !!s.group && s.on.length > 1;
  const place = (id: Id) => {
    // Bubbles nobody moved stack up in the order they were kept.
    const spot = id === "group" ? s.group : s.at[id];
    const up = clampUp(spot ? spot.up : s.on.filter((k) => !s.at[k]).indexOf(id as BubbleKind) * (SIZE + GAP));
    return { x: spot?.side === "left" ? EDGE : view.w - SIZE - EDGE, up };
  };
  const other = (id: Id) => (id === "group" ? null : (s.on.find((k) => k !== id) ?? null));
  // The close spot: bottom centre, just above the bottom bar, shown while a bubble is dragged.
  const overClose = (d: Drag) => Math.hypot(d.x + SIZE / 2 - view.w / 2, d.up + SIZE / 2 - 36) < 64;
  /** The bubble under the dragged one, if they overlap enough to join. */
  const overOther = (d: Drag) => {
    const o = other(d.id);
    if (!o) return null;
    const p = place(o);
    return Math.hypot(d.x - p.x, d.up - p.up) < SIZE * 0.75 ? o : null;
  };

  const show = (k: BubbleKind) => {
    setOpen(false);
    if (k === "tutor") window.dispatchEvent(new CustomEvent("nd:ict-tutor", { detail: {} }));
    else talk.open("notes");
  };

  const down = (id: Id) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = place(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = false;
    setDrag({ id, dx: e.clientX - p.x, dy: view.h - base - e.clientY - p.up, x: p.x, up: p.up, startX: e.clientX, startY: e.clientY, moved: false });
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const far = drag.moved || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8;
    if (far) {
      moved.current = true;
      setOpen(false);
    }
    setDrag({ ...drag, moved: far, x: Math.min(view.w - SIZE, Math.max(0, e.clientX - drag.dx)), up: clampUp(view.h - base - e.clientY - drag.dy) });
  };
  const up = () => {
    if (!drag) return;
    if (drag.moved) {
      const spot: Spot = { side: drag.x + SIZE / 2 < view.w / 2 ? "left" : "right", up: drag.up };
      const join = overOther(drag);
      if (overClose(drag)) write(drag.id === "group" ? { on: [], at: {} } : { ...s, on: s.on.filter((x) => x !== drag.id), at: { ...s.at, [drag.id]: undefined } });
      else if (drag.id === "group") write({ ...s, group: spot });
      else if (join) write({ on: s.on, at: {}, group: { side: place(join).x === EDGE ? "left" : "right", up: place(join).up } });
      else {
        // The other one keeps the place it has, whatever was moved.
        const o = other(drag.id);
        const stay = o && !s.at[o] ? { [o]: { side: "right" as const, up: place(o).up } } : {};
        write({ ...s, at: { ...s.at, ...stay, [drag.id]: spot } });
      }
    }
    setDrag(null);
  };
  const apart = () => {
    setOpen(false);
    write({ on: s.on, at: {} });
  };

  const showClose = drag?.moved;
  const hot = drag && showClose && overClose(drag);
  const joining = drag && showClose && !hot ? overOther(drag) : null;
  const icon = (k: BubbleKind) => (k === "tutor" ? TutorIcon : NotesIcon);
  const face = (k: BubbleKind) => (k === "tutor" ? "bg-foreground text-background" : "bg-card text-foreground");
  const bubble = "fixed z-[45] grid touch-none select-none place-items-center rounded-full shadow-[0_6px_20px_rgb(0_0_0/0.2)] ring-4 ring-background";
  const at = (id: Id) => {
    const d = drag?.id === id && drag.moved;
    const p = d ? { x: drag.x, up: drag.up } : place(id);
    return { d, style: { left: p.x, bottom: base + p.up, width: SIZE, height: SIZE } };
  };
  const g = grouped ? at("group") : null;
  const gp = grouped ? place("group") : null;
  // The list opens where there is room: above the group, or below it near the top of the screen.
  const above = gp ? gp.up < (view.h - view.head - view.foot) / 2 : true;

  return (
    <div data-course-bubbles className="print:hidden">
      {showClose && (
        <div
          aria-hidden
          className={cn("pointer-events-none fixed left-1/2 z-[46] grid size-16 -translate-x-1/2 place-items-center rounded-full border-2 transition-all duration-150", hot ? "scale-125 border-danger bg-danger text-background" : "border-white/70 bg-foreground/60 text-white backdrop-blur")}
          style={{ bottom: base + 4 }}
        >
          <X className="size-7" strokeWidth={2.6} />
        </div>
      )}
      {g && gp ? (
        <>
          {open && (
            <>
              <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-[44] cursor-default bg-foreground/10" onClick={() => setOpen(false)} />
              <div
                role="dialog"
                aria-label={labels.group}
                className="animate-pop-in fixed z-[45] w-56 overflow-hidden rounded-3xl bg-card p-1.5 shadow-float ring-1 ring-border"
                style={{ [gp.x === EDGE ? "left" : "right"]: EDGE, ...(above ? { bottom: base + gp.up + SIZE + GAP } : { top: view.h - base - gp.up + GAP }) }}
              >
                <ul>
                  {s.on.map((k) => {
                    const Icon = icon(k);
                    return (
                      <li key={k} className="flex items-center rounded-2xl hover:bg-muted">
                        <button type="button" onClick={() => show(k)} className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2 text-left text-sm font-semibold">
                          <span className={cn("grid size-10 shrink-0 place-items-center rounded-full ring-1 ring-border", face(k))}>
                            <Icon className="size-5" />
                          </span>
                          <span className="truncate">{labels[k]}</span>
                        </button>
                        <button type="button" onClick={() => (setOpen(false), write({ on: s.on.filter((x) => x !== k), at: Object.fromEntries(s.on.filter((x) => x !== k).map((x) => [x, s.group])) }))} aria-label={`${labels.close}: ${labels[k]}`} className="mr-1 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground">
                          <X className="size-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" onClick={apart} className="mt-1 h-10 w-full rounded-2xl text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
                  {labels.apart}
                </button>
              </div>
            </>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? labels.close : `${labels.group} (${formatNumber(s.on.length, locale)})`}
            onPointerDown={down("group")}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => setDrag(null)}
            onClick={() => !moved.current && setOpen((o) => !o)}
            style={g.style}
            className={cn(bubble, "bg-card text-foreground", g.d ? "scale-105 cursor-grabbing" : "cursor-pointer active:scale-95")}
          >
            {open ? (
              <X className="size-6" />
            ) : (
              <>
                {s.on.slice(0, 2).map((k, i) => {
                  const Icon = icon(k);
                  return (
                    <span key={k} className={cn("pointer-events-none absolute grid size-9 place-items-center rounded-full shadow-sm ring-2 ring-card", face(k), i ? "left-1 top-1" : "bottom-1 right-1 z-[1]")}>
                      <Icon className="size-[18px]" />
                    </span>
                  );
                })}
                <span className="pointer-events-none absolute -right-1.5 -top-1.5 z-[2] grid h-6 min-w-6 place-items-center rounded-full bg-go px-1.5 text-xs font-bold text-white ring-2 ring-card">{formatNumber(s.on.length, locale)}</span>
              </>
            )}
          </button>
        </>
      ) : (
        s.on.map((k) => {
          const Icon = icon(k);
          const { d, style } = at(k);
          return (
            <button
              key={k}
              type="button"
              aria-label={labels[k]}
              title={labels[k]}
              onPointerDown={down(k)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => setDrag(null)}
              onClick={() => !moved.current && show(k)}
              style={style}
              className={cn(bubble, d ? "z-[46] scale-105 cursor-grabbing" : "cursor-pointer active:scale-95", joining === k && "scale-110 ring-go", face(k))}
            >
              <Icon className="pointer-events-none size-7" />
            </button>
          );
        })
      )}
    </div>
  );
}
