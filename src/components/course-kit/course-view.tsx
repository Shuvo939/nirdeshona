"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { MoveHorizontal, PanelLeft, PanelRight, ScanText, X } from "@/components/icons";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import type { Locale } from "@/lib/i18n/config";
import { COURSE_VIEW_KEY, SIDE_WIDTH, type CourseLook, type CourseSideName } from "@/lib/prefs/course-view";
import { cn } from "@/lib/utils";

/*
 * Computers: how a course page is laid out, by the learner. The look is on <html> (data-cl-*, --cl-*), put there
 * before the first paint by the head script (lib/prefs/course-view.ts); the rules are in globals.css ("Course view").
 */
const root = () => document.documentElement;
const listeners = new Set<() => void>();
const isOn = (k: string) => root().dataset[k] !== undefined;
const snapshot = () => ["clLeft", "clRight", "clWide", "clFocus"].map((k) => (isOn(k) ? 1 : 0)).join("");
const subscribe = (f: () => void) => (listeners.add(f), () => void listeners.delete(f));

function keep() {
  const s = root().style;
  const px = (n: string) => parseInt(s.getPropertyValue(n), 10) || undefined;
  const look: CourseLook = { left: px("--cl-l"), right: px("--cl-r"), noLeft: isOn("clLeft"), noRight: isOn("clRight"), wide: isOn("clWide") };
  try {
    localStorage.setItem(COURSE_VIEW_KEY, JSON.stringify(look));
  } catch {
    /* private mode: this visit only */
  }
  listeners.forEach((f) => f());
}
function flip(k: "clLeft" | "clRight" | "clWide" | "clFocus", on = !isOn(k)) {
  if (on) root().dataset[k] = "";
  else delete root().dataset[k];
  keep();
}

const varOf = { left: "--cl-l", right: "--cl-r" } as const;
function setWidth(side: CourseSideName, px: number) {
  const { min, max } = SIDE_WIDTH[side];
  root().style.setProperty(varOf[side], `${Math.round(Math.min(max, Math.max(min, px)))}px`);
}
const widthNow = (side: CourseSideName) => parseInt(root().style.getPropertyValue(varOf[side]), 10) || SIDE_WIDTH[side].rest;

/** The line between a side column and the page: drag it, or use the arrow keys; two clicks put it back. */
function Grip({ side, label }: { side: CourseSideName; label: string }) {
  const [now, setNow] = useState(() => widthNow(side));
  const put = (px: number) => (setWidth(side, px), setNow(widthNow(side)));
  const reset = () => (root().style.removeProperty(varOf[side]), setNow(widthNow(side)), keep());
  const { min, max } = SIDE_WIDTH[side];
  return (
    <div
      data-grip={side}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      title={label}
      tabIndex={0}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={now}
      onDoubleClick={reset}
      onKeyDown={(e) => {
        const d = e.key === "ArrowLeft" ? -16 : e.key === "ArrowRight" ? 16 : 0;
        if (!d) return;
        e.preventDefault();
        put(now + (side === "left" ? d : -d));
        keep();
      }}
      onPointerDown={(e) => {
        if (e.button) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        root().dataset.clDrag = "";
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) put(side === "left" ? e.clientX : root().clientWidth - e.clientX);
      }}
      onLostPointerCapture={() => {
        delete root().dataset.clDrag;
        keep();
      }}
      className="group fixed bottom-0 top-(--header-h) z-20 hidden w-3 cursor-col-resize touch-none outline-none print:hidden"
    >
      <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-foreground opacity-0 transition group-hover:opacity-40 group-focus-visible:opacity-70 group-active:opacity-70" />
    </div>
  );
}

/** The buttons in the header: the lesson list, the page's full width, the right column, only the page. */
export function CourseView({ locale }: { locale: Locale }) {
  const T = COURSE_PANELS[locale].view;
  const now = useSyncExternalStore(subscribe, snapshot, () => null);
  // Reading only is for this page alone; Escape ends it.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOn("clFocus") && !document.querySelector('[role="dialog"]')) flip("clFocus", false);
    };
    window.addEventListener("keydown", on);
    return () => {
      window.removeEventListener("keydown", on);
      delete root().dataset.clFocus;
    };
  }, []);
  const [left, right, wide, focus] = [...(now ?? "0000")].map((x) => x === "1");
  const btn = (label: string, pressed: boolean, Icon: typeof PanelLeft, onClick: () => void, className?: string) => (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick} className={cn("grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground", className)}>
      <Icon className="size-5" />
    </button>
  );
  return (
    <>
      <div data-course-view role="group" aria-label={T.title} className="hidden shrink-0 items-center gap-0.5 lg:flex print:hidden">
        {btn(left ? T.showLeft : T.hideLeft, !left, PanelLeft, () => flip("clLeft"))}
        {btn(right ? T.showRight : T.hideRight, !right, PanelRight, () => flip("clRight"), "max-xl:hidden [body:not(:has([data-side-right]>aside))_&]:hidden")}
        {btn(wide ? T.normal : T.wide, wide, MoveHorizontal, () => flip("clWide"))}
        {btn(T.focus, focus, ScanText, () => flip("clFocus"))}
      </div>
      {now !== null &&
        createPortal(
          <>
            <Grip side="left" label={T.gripLeft} />
            <Grip side="right" label={T.gripRight} />
            {focus && (
              <button type="button" onClick={() => flip("clFocus", false)} className="fixed right-4 top-4 z-40 hidden h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold hover:bg-muted lg:inline-flex print:hidden">
                <X className="size-4" /> {T.endFocus}
              </button>
            )}
          </>,
          document.body,
        )}
    </>
  );
}
