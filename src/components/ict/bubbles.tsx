"use client";

import { useEffect, useRef, useState } from "react";

import { NotesIcon, TutorIcon } from "@/components/ict/course-icons";
import { X } from "@/components/icons";
import { cn } from "@/lib/utils";

import { openCourseNotes } from "./course-notes-sheet";

/*
 * Floating bubbles for the course (like chat heads): the AI tutor and the course notes can be kept on
 * screen as small round buttons that stay on every course page. Tap a bubble to open its panel; drag
 * it up or down the edge; tap the small × to put it away. Kept per browser in localStorage.
 */

export type BubbleKind = "tutor" | "notes";
const KEY = "nd.ict.bubbles";
const EVENT = "nd:ict-bubbles";
type State = { on: BubbleKind[]; y: number };

function read(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "") as State;
    if (Array.isArray(s.on)) return { on: s.on.filter((k) => k === "tutor" || k === "notes"), y: typeof s.y === "number" ? s.y : 0.62 };
  } catch {}
  return { on: [], y: 0.62 };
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

/** The bubbles themselves, mounted once in the course shell. */
export function CourseBubbles({ labels }: { labels: { tutor: string; notes: string; close: string } }) {
  const [s, setS] = useState<State>({ on: [], y: 0.62 });
  const drag = useRef<{ startY: number; startTop: number; moved: boolean } | null>(null);

  useEffect(() => {
    const sync = () => setS(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!s.on.length) return null;
  const open = (k: BubbleKind) => (k === "tutor" ? window.dispatchEvent(new CustomEvent("nd:ict-tutor", { detail: {} })) : openCourseNotes());
  const remove = (k: BubbleKind) => write({ ...s, on: s.on.filter((x) => x !== k) });

  return (
    <div
      className="fixed right-2 z-[45] flex flex-col gap-2.5 print:hidden"
      style={{ top: `clamp(5rem, ${s.y * 100}dvh, calc(100dvh - 9rem))` }}
      onPointerDown={(e) => {
        drag.current = { startY: e.clientY, startTop: s.y * window.innerHeight, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || e.buttons !== 1) return;
        const dy = e.clientY - d.startY;
        if (Math.abs(dy) > 6) d.moved = true;
        if (d.moved) setS((x) => ({ ...x, y: Math.min(0.85, Math.max(0.12, (d.startTop + dy) / window.innerHeight)) }));
      }}
      onPointerUp={() => {
        if (drag.current?.moved) write(s);
        setTimeout(() => (drag.current = null), 0);
      }}
    >
      {s.on.map((k) => {
        const Icon = k === "tutor" ? TutorIcon : NotesIcon;
        const label = k === "tutor" ? labels.tutor : labels.notes;
        return (
          <div key={k} className="relative">
            <button
              type="button"
              aria-label={label}
              title={label}
              onClick={() => {
                if (!drag.current?.moved) open(k);
              }}
              className={cn("grid size-14 touch-none place-items-center rounded-full shadow-[0_6px_20px_rgb(0_0_0/0.18)] ring-4 ring-background transition active:scale-95", k === "tutor" ? "bg-foreground text-background" : "bg-card text-foreground")}
            >
              <Icon className="size-7" />
            </button>
            <button
              type="button"
              aria-label={`${labels.close}: ${label}`}
              onClick={() => remove(k)}
              className="absolute -left-1 -top-1 grid size-6 place-items-center rounded-full bg-card text-muted-foreground shadow-soft ring-1 ring-border"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
