"use client";

import { X } from "@/components/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type Field = HTMLInputElement | HTMLSelectElement;
const fieldsOf = (form: HTMLFormElement) => ([...form.elements] as Field[]).filter((f) => f.name && f.type !== "hidden");

/**
 * Search and filters above an admin list. A choice works at once and typing after a short pause: only the
 * list changes, the page never reloads (what follows the bar fades until the new list is there, globals.css).
 * The address keeps the filters, so back, forward and a shared link work. A field with `data-clears="other"`
 * empties that field when it changes (a new subject has other chapters).
 */
export function FilterBar({ children, className, keep = [] }: { children: ReactNode; className?: string; /** Names in the address that "Clear" doesn't touch (a tab under the title). */ keep?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = () => {
    clearTimeout(timer.current);
    if (!form.current) return;
    const next = new URLSearchParams();
    for (const [k, v] of new FormData(form.current)) if (typeof v === "string" && v.trim()) next.append(k, v.trim());
    const to = next.toString();
    if (to === params.toString()) return;
    start(() => router.replace(to ? `${pathname}?${to}` : pathname, { scroll: false }));
  };
  const change = (e: React.FormEvent<HTMLFormElement>) => {
    const f = e.target as unknown as Field;
    if (!f.name) return;
    clearTimeout(timer.current);
    for (const name of f.dataset.clears?.split(" ") ?? []) {
      const other = form.current?.elements.namedItem(name);
      if (other && "value" in other) other.value = "";
    }
    if (f.tagName === "SELECT" || ["checkbox", "radio", "date"].includes(f.type)) go();
    else timer.current = setTimeout(go, 350);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // Back, forward or a tab changed the address: the fields follow it, but never the one being typed in.
  useEffect(() => {
    if (!form.current) return;
    for (const f of fieldsOf(form.current)) {
      if (f === document.activeElement) continue;
      const v = params.get(f.name);
      if (f instanceof HTMLSelectElement) f.value = v ?? f.options[0]?.value ?? "";
      else if (f.type === "checkbox") f.checked = v === f.value;
      else f.value = v ?? "";
    }
  }, [params]);

  const clear = () => {
    if (!form.current) return;
    for (const f of fieldsOf(form.current)) {
      if (f instanceof HTMLSelectElement) f.selectedIndex = 0;
      else if (f.type === "checkbox") f.checked = false;
      else f.value = "";
    }
    go();
  };
  const some = [...params.keys()].some((k) => !["page", "tab", "view", ...keep].includes(k));

  return (
    <form
      ref={form}
      method="get"
      role="search"
      data-filter-bar
      data-busy={pending || undefined}
      onChange={change}
      onSubmit={(e) => (e.preventDefault(), go())}
      className={cn("mb-4 grid grid-cols-2 items-center gap-2 rounded-2xl bg-card p-2 shadow-soft sm:flex sm:flex-wrap", className)}
    >
      {children}
      {some && (
        <button type="button" onClick={clear} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground max-sm:col-span-2">
          <X className="size-4" /> Clear
        </button>
      )}
      <button type="submit" tabIndex={-1} className="sr-only">
        Search
      </button>
    </form>
  );
}
