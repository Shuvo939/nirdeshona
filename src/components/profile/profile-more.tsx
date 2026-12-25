"use client";

import { Flag, Link2, MoreHorizontal } from "@/components/icons";
import { useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Popover } from "@/components/ui/popover";
import { openReport } from "@/components/report/report-dialog";

/** The ⋯ beside Follow and Message: share the profile, report it. */
export function ProfileMore({ userId, name, labels, canReport, signedIn, plain }: { plain?: boolean; userId: string; name: string; labels: { more: string; share: string; report: string; copied: string }; canReport: boolean; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  // Drawn into <body> so the sticky tab row below never covers it.
  const btn = useRef<HTMLButtonElement>(null);
  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium hover:bg-muted";
  return (
    <div className="relative">
      <button ref={btn} type="button" aria-label={labels.more} aria-expanded={open} onClick={() => setOpen((v) => !v)} className={plain ? "grid size-10 place-items-center rounded-full transition hover:bg-muted active:scale-95" : "grid size-11 place-items-center rounded-full border border-foreground/70 bg-card transition hover:bg-muted"}>
        <MoreHorizontal className="size-5" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} width={224} label={labels.more} className="animate-menu-in p-1.5">
        <div role="menu">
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
      </Popover>
    </div>
  );
}
