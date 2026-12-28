"use client";

import { X } from "@/components/icons";
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

/*
 * Every drawer, bottom sheet and modal goes through <Overlay>. It renders into document.body,
 * so a parent with `backdrop-filter`, `transform` or `filter` can never trap the fixed layer
 * (that is what broke the mobile menu and the course contents drawer).
 */

const noop = () => () => {};
let locks = 0;
// Open layers, the newest last: only that one answers Escape and keeps the focus.
const layers: object[] = [];

function useOverlayBehaviour(open: boolean, onClose: () => void, panel: React.RefObject<HTMLDivElement | null>) {
  // The latest onClose, read at key time. Parents pass a new function on every render; if it were
  // an effect dependency, each keystroke in a field inside the overlay would re-run this effect and
  // move focus back to the panel — closing the phone's keyboard after every letter.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const me = {};
    layers.push(me);
    const onKey = (e: KeyboardEvent) => {
      if (layers.at(-1) !== me) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    if (locks++ === 0) {
      const w = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (w > 0) document.body.style.paddingRight = `${w}px`;
    }
    // Focus the panel (not the first link) so screen readers start at the title.
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
    return () => {
      document.removeEventListener("keydown", onKey);
      layers.splice(layers.indexOf(me), 1);
      if (--locks === 0) {
        document.body.style.overflow = "";
        document.body.style.paddingRight = "";
      }
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open, panel]);
}

type Side = "left" | "right" | "bottom" | "center" | "full";

const PANEL: Record<Side, string> = {
  left: "inset-y-0 left-0 h-dvh w-[88%] max-w-sm animate-sheet-left pb-[env(safe-area-inset-bottom)]",
  right: "inset-y-0 right-0 h-dvh w-[88%] max-w-sm animate-sheet-right pb-[env(safe-area-inset-bottom)]",
  // From the bottom on phones and tablets; a centred window on computers.
  bottom: "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-3xl animate-sheet-up pb-[env(safe-area-inset-bottom)] lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2 lg:w-[34rem] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-3xl lg:animate-menu-in",
  center: "left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl animate-menu-in max-h-[88dvh]",
  // Full screen on phones; a large centred window from md up.
  full: "inset-0 h-dvh w-full animate-sheet-up pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:left-1/2 md:top-[4vh] md:h-[92dvh] md:w-[min(48rem,calc(100%-2rem))] md:-translate-x-1/2 md:rounded-3xl",
};

export function Overlay({
  open,
  onClose,
  side = "left",
  title,
  closeLabel = "Close",
  children,
  footer,
  className,
  bodyClassName,
  hideFrom,
  z = 60,
}: {
  open: boolean;
  onClose: () => void;
  side?: Side;
  title?: ReactNode;
  closeLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Hide the whole layer at this breakpoint and up (e.g. "lg" for phone-only drawers). */
  hideFrom?: "md" | "lg";
  z?: number;
}) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useOverlayBehaviour(open, onClose, panel);
  if (!mounted || !open) return null;

  return createPortal(
    <div className={cn("fixed inset-0", hideFrom === "lg" && "lg:hidden", hideFrom === "md" && "md:hidden")} style={{ zIndex: z }}>
      <button type="button" tabIndex={-1} aria-label={closeLabel} onClick={onClose} className="animate-fade-in absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? id : undefined}
        tabIndex={-1}
        className={cn("absolute flex flex-col overflow-hidden bg-card text-foreground shadow-float outline-none", PANEL[side], className)}
      >
        {side === "bottom" && <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-border lg:hidden" />}
        {title !== undefined && (
          <div className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-2">
            <h2 id={id} className="min-w-0 flex-1 truncate font-sans text-base font-semibold">
              {title}
            </h2>
            <button type="button" onClick={onClose} aria-label={closeLabel} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
              <X className="size-5" />
            </button>
          </div>
        )}
        <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", bodyClassName)}>{children}</div>
        {footer && <div className="shrink-0 border-t border-border p-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
