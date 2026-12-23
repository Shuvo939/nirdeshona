"use client";

/*
 * A tiny status message at the bottom of the screen ("Link copied"). No provider needed:
 * one element is created on first use and reused; screen readers hear it through role=status.
 */
let el: HTMLDivElement | null = null;
let timer: number | undefined;

export function toast(message: string, ms = 2400) {
  if (typeof document === "undefined") return;
  if (!el) {
    el = document.createElement("div");
    el.setAttribute("role", "status");
    el.className =
      "pointer-events-none fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 z-[120] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl bg-foreground px-5 py-2.5 text-center text-sm font-medium leading-snug text-background shadow-float transition-opacity duration-200 opacity-0 sm:bottom-6 sm:max-w-md";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.opacity = "1";
  window.clearTimeout(timer);
  timer = window.setTimeout(() => el && (el.style.opacity = "0"), ms);
}
