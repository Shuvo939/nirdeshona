"use client";

import { useEffect } from "react";

/*
 * The page stays still while something lies over it. On <html>, not <body>: globals.css gives both an
 * `overflow-x: clip` on phones, and then the browser no longer takes body's overflow for the page, so
 * `body { overflow: hidden }` stopped nothing. Counted, so one layer closing doesn't free the page under another.
 */
let locks = 0;

export function lockScroll(): () => void {
  if (locks++ === 0) {
    const el = document.documentElement;
    const bar = window.innerWidth - el.clientWidth;
    el.classList.add("nd-still");
    if (bar > 0) document.body.style.paddingRight = `${bar}px`;
  }
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--locks === 0) {
      document.documentElement.classList.remove("nd-still");
      document.body.style.paddingRight = "";
    }
  };
}

export function useScrollLock(on: boolean) {
  useEffect(() => (on ? lockScroll() : undefined), [on]);
}
