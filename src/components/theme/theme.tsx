"use client";

import { Check, Monitor, Moon, Sun } from "@/components/icons";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { cn } from "@/lib/utils";

import { THEME_KEY as KEY } from "./init-script";

const EVENT = "nd-theme-change";
export type ThemeChoice = "light" | "dark" | "system";

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}
function apply(choice: ThemeChoice) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}
function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onOs = () => {
    if (read() === "system") apply("system");
    cb();
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  mq.addEventListener("change", onOs);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
    mq.removeEventListener("change", onOs);
  };
}

export function useTheme() {
  const choice = useSyncExternalStore(subscribe, read, () => "system" as ThemeChoice);
  const set = (c: ThemeChoice) => {
    try {
      if (c === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, c);
    } catch {
      /* private mode */
    }
    apply(c);
    window.dispatchEvent(new Event(EVENT));
  };
  return { choice, set };
}

export type ThemeLabels = { theme: string; light: string; dark: string; system: string };

const OPTIONS = [
  { id: "light", icon: Sun },
  { id: "dark", icon: Moon },
  { id: "system", icon: Monitor },
] as const;

/** Header button (sun in light, moon in dark) with a Light / Dark / System menu. */
export function ThemeMenu({
  labels,
  className,
  up,
  end,
  buttonClassName,
}: {
  labels: ThemeLabels;
  className?: string;
  /** Open upwards and show the chosen option's icon (footer). */
  up?: boolean;
  /** Line the menu up with the button's right edge (a button at the right of the screen). */
  end?: boolean;
  buttonClassName?: string;
}) {
  const { choice, set } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={labels.theme}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(buttonClassName ?? HEADER_BTN, open && !up && "bg-foreground/[0.14] text-foreground")}
      >
        {up ? (
          (() => {
            const Ico = OPTIONS.find((o) => o.id === choice)?.icon ?? Sun;
            return <Ico className="size-[1.1rem]" />;
          })()
        ) : (
          <>
            <Sun className={cn(HEADER_ICON, "dark:hidden")} />
            <Moon className={cn(HEADER_ICON, "hidden dark:block")} />
          </>
        )}
      </button>
      {open && (
        <div role="menu" className={cn("animate-menu-in absolute z-50 w-48 overflow-hidden rounded-2xl border border-border bg-card p-1.5 shadow-float", up ? cn("bottom-full mb-2", end ? "right-0" : "left-0") : "right-0 top-full mt-2")}>
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="menuitemradio"
              aria-checked={choice === o.id}
              onClick={() => {
                set(o.id);
                setOpen(false);
              }}
              className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-muted", choice === o.id && "font-semibold text-primary")}
            >
              <o.icon className="size-4" />
              <span className="flex-1">{labels[o.id]}</span>
              {choice === o.id && <Check className="size-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Three-way segmented control for the phone drawer. */
export function ThemeSegmented({ labels }: { labels: ThemeLabels }) {
  const { choice, set } = useTheme();
  return (
    <div className="px-1">
      <p className="mb-2 px-3 text-xs font-semibold text-muted-foreground">{labels.theme}</p>
      <div role="radiogroup" aria-label={labels.theme} className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-muted/60 p-1">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={choice === o.id}
            onClick={() => set(o.id)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm transition",
              choice === o.id ? "bg-card font-semibold text-primary shadow-soft" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <o.icon className="size-4" />
            {labels[o.id]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Icon-only Light / Dark / System pill (mobile menu and footer, like web.nirdeshona.com). */
export function ThemePills({ labels, className }: { labels: ThemeLabels; className?: string }) {
  const { choice, set } = useTheme();
  return (
    <div role="radiogroup" aria-label={labels.theme} className={cn("inline-flex items-center gap-1 rounded-2xl border border-border bg-card p-1", className)}>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={choice === o.id}
          aria-label={labels[o.id]}
          title={labels[o.id]}
          onClick={() => set(o.id)}
          className={cn(
            "grid size-10 place-items-center rounded-xl transition",
            choice === o.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <o.icon className="size-[1.1rem]" />
        </button>
      ))}
    </div>
  );
}
