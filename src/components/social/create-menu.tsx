"use client";

import { MessageCircleQuestion, PenLine, Plus, UsersRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; desc: string; kind: "write" | "ask" | "group" };
const ICON = { write: PenLine, ask: MessageCircleQuestion, group: UsersRound };
const TINT = { write: "tint-rose", ask: "tint-blue", group: "tint-green" };

/** "+" in the community header: write a post, ask a question, post in a group. */
export function CreateMenu({ label, items }: { label: string; items: Item[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-expanded={open}
        title={label}
        className={cn("grid size-10 place-items-center rounded-full bg-foreground/[0.07] text-foreground transition hover:bg-foreground/[0.12] active:scale-95", open && "bg-foreground text-background hover:bg-foreground")}
      >
        <Plus className="size-5" strokeWidth={2.4} />
      </button>
      {open && (
        <div role="menu" className="animate-fade-in absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-2 shadow-hover">
          <p className="px-2.5 pb-1 pt-1.5 text-sm font-bold">{label}</p>
          {items.map((it) => {
            const Ico = ICON[it.kind];
            return (
              <Link key={it.kind} role="menuitem" href={it.href} onClick={() => setOpen(false)} className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-foreground/[0.05]">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", TINT[it.kind])}>
                  <Ico className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold">{it.label}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">{it.desc}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
