"use client";

import { Flag, Link2 } from "@/components/icons";

import { toast } from "@/components/community/toast";
import { openReport } from "@/components/report/report-dialog";

/** Share (native sheet, or copy the link) and Report buttons on a public profile. */
export function ProfileActions({ userId, name, labels, canReport, signedIn }: { userId: string; name: string; labels: { share: string; report: string; copied: string }; canReport: boolean; signedIn: boolean }) {
  // Phones: icon-only round buttons beside Follow and Message (the label stays for screen readers).
  const btn = "inline-flex size-10 items-center justify-center gap-2 rounded-full border border-border bg-card text-sm font-semibold shadow-soft transition sm:w-auto sm:px-4";
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={btn}
        aria-label={labels.share}
        title={labels.share}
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
        <Link2 className="size-4" /> <span className="sr-only sm:not-sr-only">{labels.share}</span>
      </button>
      {canReport && (
        <button type="button" className={btn} aria-label={labels.report} title={labels.report} onClick={() => openReport({ type: "user", id: userId, signedIn })}>
          <Flag className="size-4" /> <span className="sr-only sm:not-sr-only">{labels.report}</span>
        </button>
      )}
    </div>
  );
}
