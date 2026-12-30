"use client";

import { Download, Eye, Loader2, Palette, Pencil, type FileDown } from "@/components/icons";

export type MakeView = "write" | "design" | "page";

/** Phones: a studio's own bar at the bottom, in the place of the site's: write, design, look at the page, save. */
export function MakeBar({ view, setView, onSave, tabs, label }: { view: MakeView; setView: (v: MakeView) => void; onSave: () => void; tabs: { write: string; design: string; page: string; save: string }; label: string }) {
  return (
    <>
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:h-16 lg:hidden" />
      <nav data-studio-bar aria-label={label} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        {([["write", Pencil], ["design", Palette], ["page", Eye]] as const).map(([v, Icon]) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => (setView(v), window.scrollTo({ top: 0 }))} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground aria-pressed:bg-foreground/[0.07] aria-pressed:text-foreground">
            <Icon className="size-5" /> {tabs[v]}
          </button>
        ))}
        <button type="button" onClick={onSave} className="flex h-15 flex-col items-center justify-center gap-0.5 bg-primary text-xs font-semibold text-primary-foreground">
          <Download className="size-5" /> {tabs.save}
        </button>
      </nav>
    </>
  );
}

/** Computers: writing and design are two sides of one panel. */
export function MakeTabs({ view, setView, tabs }: { view: MakeView; setView: (v: MakeView) => void; tabs: { write: string; design: string } }) {
  return (
    <div role="tablist" className="hidden shrink-0 gap-1 border-b border-border p-2 lg:flex">
      {(["write", "design"] as const).map((v) => (
        <button key={v} type="button" role="tab" aria-selected={v === "write" ? view !== "design" : view === "design"} onClick={() => setView(v)} className="h-9 flex-1 rounded-xl text-sm font-semibold text-muted-foreground transition hover:bg-muted aria-selected:bg-foreground aria-selected:text-background">
          {tabs[v]}
        </button>
      ))}
    </div>
  );
}

/** One way of taking the work home, in the window that asks how. */
export function SaveRow({ icon: Icon, name, text, onClick, busy }: { icon: typeof FileDown; name: string; text: string; onClick: () => void; busy?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className="flex items-center gap-3 rounded-2xl border border-border p-4 text-left hover:bg-muted disabled:opacity-60">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted">{busy ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}</span>
      <span>
        <span className="block font-semibold">{name}</span>
        <span className="block text-sm leading-snug text-muted-foreground">{text}</span>
      </span>
    </button>
  );
}

/** Bangla or English, for the paper (not for the page round it). */
export function PaperLang({ label, lang, onChange }: { label: string; lang: "bn" | "en"; onChange: (l: "bn" | "en") => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="mr-auto text-sm font-medium text-muted-foreground lg:text-xs">{label}</span>
      <span className="flex rounded-xl border border-border bg-card p-0.5">
        {(["bn", "en"] as const).map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => onChange(l)} className="h-10 rounded-[0.6rem] px-3.5 text-sm font-semibold text-muted-foreground transition aria-pressed:bg-foreground aria-pressed:text-background lg:h-8">
            {l === "bn" ? "বাংলা" : "English"}
          </button>
        ))}
      </span>
    </div>
  );
}
