"use client";

import { Flag, Link2 } from "lucide-react";

import { toast } from "@/components/community/toast";
import { openReport } from "@/components/report/report-dialog";

/** Share (native sheet, or copy the link) and Report buttons on a public profile. */
export function ProfileActions({ userId, name, labels, canReport, signedIn }: { userId: string; name: string; labels: { share: string; report: string; copied: string }; canReport: boolean; signedIn: boolean }) {
  const btn = "inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold shadow-soft transition hover:border-foreground/30";
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={btn}
        onClick={async () => {
          const url = window.location.href;
          if (navigator.share) {
            await navigator.share({ title: name, url }).catch(() => {});
            return;
          }
          await navigator.clipboard?.writeText(url);
          toast(labels.copied);
        }}
      >
        <Link2 className="size-4" /> {labels.share}
      </button>
      {canReport && (
        <button type="button" className={btn} onClick={() => openReport({ type: "user", id: userId, signedIn })}>
          <Flag className="size-4" /> {labels.report}
        </button>
      )}
    </div>
  );
}
