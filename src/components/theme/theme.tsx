"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

const KEY = "nd-theme";
const EVENT = "nd-theme-change";

/**
 * Inline script for <head>: sets `dark` on <html> before first paint, so a dark-mode
 * reader never sees a white flash. Stored choice wins; otherwise the OS preference.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${KEY}");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}
const isDark = () => document.documentElement.classList.contains("dark");

export function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const toggle = () => {
    const next = !isDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {
      /* private mode */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { dark, toggle };
}

export function ThemeToggle({ className, labels }: { className?: string; labels: { dark: string; light: string } }) {
  const { dark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? labels.light : labels.dark}
      title={dark ? labels.light : labels.dark}
      className={cn("grid size-10 place-items-center rounded-full text-foreground/75 transition hover:bg-muted hover:text-primary", className)}
    >
      {dark ? <Sun className="size-[1.15rem]" /> : <Moon className="size-[1.15rem]" />}
    </button>
  );
}

/** Labelled switch for the phone drawer. */
export function ThemeSwitch({ label }: { label: string }) {
  const { dark, toggle } = useTheme();
  return (
    <button type="button" role="switch" aria-checked={dark} onClick={toggle} className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-base font-medium hover:bg-muted">
      <span className="flex items-center gap-3">
        {dark ? <Moon className="size-5 text-primary" /> : <Sun className="size-5 text-accent" />}
        {label}
      </span>
      <span className={cn("relative h-6 w-11 rounded-full transition", dark ? "bg-primary" : "bg-border")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", dark ? "left-[1.375rem]" : "left-0.5")} />
      </span>
    </button>
  );
}
