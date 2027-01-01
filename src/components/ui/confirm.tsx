"use client";

import { Trash2 } from "@/components/icons";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { cn } from "@/lib/utils";

export type ConfirmOptions = {
  title: ReactNode;
  /** Extra line under the title. Defaults to the Trash or "for good" sentence. */
  text?: ReactNode;
  /** "trash" (default): it can come back. "forever": it can't. */
  mode?: "trash" | "forever";
  /** How many items, for the default sentence. */
  count?: number;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Icon in the circle (default: a bin). For leave / unfollow pass e.g. <UserMinus />. */
  icon?: ReactNode;
};

/**
 * The one confirm popup, on the site and in the admin (ConfirmButton there).
 * `const [confirm, dialog] = useConfirm(locale)` → render {dialog} once, then
 * `if (await confirm({ title })) …`. Escape, the backdrop and Cancel all answer false.
 */
export function useConfirm(locale: Locale) {
  const T = DELETE_UI[locale];
  const heading = useId();
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const answer = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    answer.current?.(false);
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);

  const close = (ok: boolean) => {
    answer.current?.(ok);
    answer.current = null;
    setOpts(null);
  };

  const n = opts?.count && opts.count > 1 ? formatNumber(opts.count, locale) : null;
  const forever = opts?.mode === "forever";
  const text = opts?.text ?? (forever ? (n ? T.manyForever(n) : T.forever) : n ? T.manyToTrash(n) : T.toTrash);

  const dialog = (
    <Overlay open={!!opts} onClose={() => close(false)} side="center" closeLabel={T.cancel} labelledBy={heading} z={95} className="max-w-sm">
      <div className="flex flex-col items-center gap-3 px-6 pb-5 pt-6 text-center">
        <span className={cn("grid size-12 place-items-center rounded-full", forever ? "bg-danger/10 text-danger" : "bg-muted text-foreground")}>
          {opts?.icon ?? <Trash2 className="size-5" />}
        </span>
        <h2 id={heading} className="text-lg font-semibold leading-snug">{opts?.title}</h2>
        {text && <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>}
        <div className="mt-2 grid w-full grid-cols-2 gap-2">
          <button type="button" autoFocus onClick={() => close(false)} className="h-11 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-muted/70">
            {opts?.cancelLabel ?? T.cancel}
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            className={cn("h-11 rounded-full px-4 text-sm font-semibold", forever ? "bg-danger text-white hover:opacity-90" : "bg-foreground text-background hover:opacity-90")}
          >
            {opts?.confirmLabel ?? (forever ? T.deleteForever : T.delete)}
          </button>
        </div>
      </div>
    </Overlay>
  );

  return [confirm, dialog] as const;
}

/**
 * The same popup from anywhere, without a hook — for menus that close before the answer comes
 * (a card's ⋯). Mounts itself, answers, and goes away.
 */
export function confirmNow(o: ConfirmOptions, locale?: Locale): Promise<boolean> {
  if (typeof document === "undefined") return Promise.resolve(false);
  const lang: Locale = locale ?? (document.documentElement.lang === "en" ? "en" : "bn");
  return new Promise((resolve) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    function Box() {
      const [confirm, dialog] = useConfirm(lang);
      useEffect(() => {
        void confirm(o).then((ok) => {
          resolve(ok);
          window.setTimeout(() => {
            root.unmount();
            host.remove();
          }, 0);
        });
      }, [confirm]);
      return dialog;
    }
    root.render(<Box />);
  });
}

/** Selected ids for a list's select mode. */
export function useSelection() {
  const [on, setOn] = useState(false);
  const [ids, setIds] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setIds((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const setAll = (all: string[]) => setIds((s) => (all.every((id) => s.has(id)) ? new Set() : new Set(all)));
  const stop = () => (setOn(false), setIds(new Set()));
  return { on, start: () => setOn(true), /** Starts with one row already ticked (a long press on it). */ startWith: (id: string) => (setOn(true), setIds(new Set([id]))), stop, ids, has: (id: string) => ids.has(id), toggle, setAll, clear: () => setIds(new Set()) };
}

/** A round checkbox for one row in select mode. */
export function SelectBox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted"
    >
      <span className={cn("grid size-5 place-items-center rounded-md border-2 transition", checked ? "border-foreground bg-foreground text-background" : "border-muted-foreground/50")}>
        {checked && (
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
            <path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </button>
  );
}

/**
 * The bar shown in select mode: count, select all, and the actions (delete, restore…).
 * Sticks to the bottom of the screen (above the phone tab bar) so the buttons stay in reach.
 */
export function SelectBar({
  locale,
  count,
  total,
  onAll,
  onDone,
  children,
}: {
  locale: Locale;
  count: number;
  total: number;
  /** Leave out where "select all" shouldn't exist (notifications: pick them one by one). */
  onAll?: () => void;
  onDone: () => void;
  children: ReactNode;
}) {
  const T = DELETE_UI[locale];
  const all = count > 0 && count === total;
  return (
    <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-30 mx-auto md:bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] flex w-full max-w-xl flex-wrap items-center gap-1 rounded-3xl bg-foreground p-1.5 text-background shadow-float">
      <span className="px-3 text-sm font-semibold">{T.selected(formatNumber(count, locale))}</span>
      {onAll && (
        <button type="button" onClick={onAll} className="h-9 rounded-full px-3 text-sm font-medium opacity-80 hover:bg-background/10 hover:opacity-100">
          {all ? T.selectNone : T.selectAll}
        </button>
      )}
      <span className="ml-auto flex flex-wrap items-center gap-1">
        {children}
        <button type="button" onClick={onDone} className="h-9 rounded-full px-3 text-sm font-medium opacity-80 hover:bg-background/10 hover:opacity-100">
          {T.done}
        </button>
      </span>
    </div>
  );
}

export const selectBarBtn = "inline-flex h-9 items-center gap-1.5 rounded-full bg-background px-3.5 text-sm font-semibold text-foreground disabled:opacity-40";
