"use client";

import { useState, useTransition } from "react";

import { setAdReportLink } from "@/app/actions/ads";
import { btnGhost } from "@/components/admin/ui";

/** The advertiser's private report link: make, copy, replace or switch off. */
export function AdReportLink({ id, token: initial, base }: { id: string; token: string | null; base: string }) {
  const [token, setToken] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const url = token ? `${base}/${token}` : null;
  const run = (off: boolean) =>
    start(async () => {
      const r = await setAdReportLink(id, off);
      if (r?.ok) setToken(r.token ?? null);
    });
  return (
    <div className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Advertiser&apos;s report link</p>
        <p className="truncate text-xs text-muted-foreground">{url ?? "Off. Make a private link to share these numbers (read-only, no sign-in) with whoever runs this ad."}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {url ? (
          <>
            <button
              type="button"
              className={btnGhost}
              onClick={async () => {
                await navigator.clipboard.writeText(url).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
            <button type="button" disabled={pending} className={btnGhost} onClick={() => run(false)}>
              New link
            </button>
            <button type="button" disabled={pending} className={btnGhost} onClick={() => run(true)}>
              Turn off
            </button>
          </>
        ) : (
          <button type="button" disabled={pending} className={btnGhost} onClick={() => run(false)}>
            Make link
          </button>
        )}
      </div>
    </div>
  );
}
