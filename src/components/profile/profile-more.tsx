"use client";

import { Flag, Link2, MoreHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { openReport } from "@/components/report/report-dialog";

/** The ⋯ beside Follow and Message: share the profile, report it. */
export function ProfileMore({ userId, name, labels, canReport, signedIn, plain }: { plain?: boolean; userId: string; name: string; labels: { more: string; share: string; report: string; copied: string }; canReport: boolean; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium hover:bg-muted";
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={labels.more} aria-expanded={open} onClick={() => setOpen((v) => !v)} className={plain ? "grid size-10 place-items-center rounded-full transition hover:bg-muted active:scale-95" : "grid size-11 place-items-center rounded-full border border-foreground/70 bg-card transition hover:bg-muted"}>
        <MoreHorizontal className="size-5" />
      </button>
      {open && (
        <div role="menu" className="animate-menu-in absolute right-0 top-12 z-30 w-52 rounded-2xl border border-border bg-card p-1.5 shadow-float">
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={async () => {
              setOpen(false);
              const url = window.location.href;
              if (navigator.share) return void navigator.share({ title: name, url }).catch(() => {});
              await navigator.clipboard?.writeText(url);
              toast(labels.copied);
            }}
          >
            <Link2 className="size-4" /> {labels.share}
          </button>
          {canReport && (
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => {
                setOpen(false);
                openReport({ type: "user", id: userId, signedIn });
              }}
            >
              <Flag className="size-4" /> {labels.report}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
