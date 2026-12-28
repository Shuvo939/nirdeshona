import type { ReactNode } from "react";

import { Search } from "@/components/icons";
import { VoiceButton } from "@/components/ui/voice-button";
import { cn } from "@/lib/utils";

/* The fields inside a <FilterBar>: grey boxes of one height on its white card. */
export const filterField = "h-10 w-full rounded-xl border border-transparent bg-muted px-3 text-sm outline-none transition focus:border-primary focus:bg-background sm:w-auto";

export function FilterSearch({ value, placeholder, label, name = "q" }: { value?: string; placeholder: string; label?: string; name?: string }) {
  return (
    <span className="relative col-span-2 block sm:min-w-56 sm:flex-1">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input name={name} type="text" enterKeyHint="search" autoComplete="off" defaultValue={value} placeholder={placeholder} aria-label={label ?? placeholder} className={cn(filterField, "pl-9 pr-11 sm:w-full")} />
      <VoiceButton label="Search by voice" className="absolute right-0.5 top-1/2 -translate-y-1/2" />
    </span>
  );
}

export function FilterSelect({ name, value, label, children, clears, className, disabled }: { name: string; value?: string | null; label: string; children: ReactNode; /** Fields that lose their value when this one changes. */ clears?: string; className?: string; disabled?: boolean }) {
  return (
    <select name={name} defaultValue={value ?? undefined} aria-label={label} title={label} data-clears={clears} disabled={disabled} className={cn(filterField, "min-w-0 cursor-pointer font-medium sm:max-w-52", className)}>
      {children}
    </select>
  );
}

export function FilterCheck({ name, on, children }: { name: string; on: boolean; children: ReactNode }) {
  return (
    <label className={cn(filterField, "inline-flex cursor-pointer items-center gap-2 whitespace-nowrap font-medium")}>
      <input type="checkbox" name={name} value="1" defaultChecked={on} className="size-4 accent-[var(--primary)]" /> {children}
    </label>
  );
}
