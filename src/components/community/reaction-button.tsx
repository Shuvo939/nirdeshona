"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { REACTION_TEXT, REACTIONS, type Reaction } from "@/lib/community/reaction-kinds";
import { cn } from "@/lib/utils";

import { ReactionIcon } from "./reaction-icon";

/**
 * The Like button with its row of reactions, for posts and quotes: a tap likes or takes the reaction back; hover with a
 * mouse, a long press on touch or arrow up on a keyboard opens the row.
 */
export function ReactionButton({
  mine,
  names,
  label,
  onChoose,
  className,
  wrapClassName,
  children,
}: {
  mine: Reaction | null;
  names: Record<Reaction, string>;
  /** What the row is called, for screen readers. */
  label: string;
  onChoose: (r: Reaction | null) => void;
  className?: string;
  wrapClassName?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const hover = useRef<number | null>(null);
  const press = useRef<number | null>(null);
  const longPressed = useRef(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(r: Reaction | null) {
    setOpen(false);
    onChoose(r);
  }
  function soon(e: React.PointerEvent, v: boolean, ms: number) {
    if (e.pointerType !== "mouse") return;
    if (hover.current) window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setOpen(v), ms);
  }
  function endPress() {
    if (press.current) window.clearTimeout(press.current);
  }

  return (
    <div ref={wrap} className={cn("relative", wrapClassName)} onPointerEnter={(e) => soon(e, true, 350)} onPointerLeave={(e) => soon(e, false, 300)}>
      {open && (
        <div role="menu" aria-label={label} className="animate-menu-in absolute bottom-full left-0 z-30 mb-2 flex gap-0.5 rounded-full border border-border bg-card p-1.5 shadow-float">
          {REACTIONS.map((r) => (
            <button
              key={r}
              type="button"
              role="menuitem"
              title={names[r]}
              aria-label={names[r]}
              onClick={() => choose(mine === r ? null : r)}
              className={cn("grid size-10 place-items-center rounded-full transition duration-150 hover:-translate-y-1 hover:scale-125 focus-visible:-translate-y-1 focus-visible:scale-125 sm:size-11", mine === r && "bg-muted")}
            >
              <ReactionIcon type={r} size={34} />
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        aria-pressed={!!mine}
        aria-haspopup="menu"
        aria-label={names[mine ?? "like"]}
        title={names[mine ?? "like"]}
        onClick={() => {
          if (longPressed.current) {
            longPressed.current = false;
            return;
          }
          choose(mine ? null : "like");
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        onTouchStart={() => {
          longPressed.current = false;
          press.current = window.setTimeout(() => {
            longPressed.current = true;
            setOpen(true);
          }, 400);
        }}
        onTouchEnd={endPress}
        onTouchMove={endPress}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(className, "select-none [-webkit-touch-callout:none]", mine && REACTION_TEXT[mine])}
      >
        {children}
      </button>
    </div>
  );
}
