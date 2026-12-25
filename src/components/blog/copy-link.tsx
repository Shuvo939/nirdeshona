"use client";

import { Share2 } from "@/components/icons";

import { toast } from "@/components/community/toast";

/** Share (phones) or copy the link (computers). */
export function CopyLink({ url, label, copied, className }: { url: string; label: string; copied: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const full = new URL(url, window.location.href).toString();
        if (navigator.share) return void navigator.share({ url: full }).catch(() => {});
        await navigator.clipboard?.writeText(full);
        toast(copied);
      }}
    >
      <Share2 className="size-4" /> {label}
    </button>
  );
}
