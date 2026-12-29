"use client";

import { useState } from "react";

import { Coins } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";

/** Going on costs credits: the price is on the button, and nothing is taken until it is pressed. */
export function DishaOffer({ locale, offer, onYes }: { locale: Locale; offer: { credits: number; left: number; first: boolean }; onYes: (always: boolean) => void }) {
  const T = dishaText(locale).offer;
  const n = (v: number) => formatNumber(v, locale);
  const [always, setAlways] = useState(false);
  const upTo = Math.max(5, offer.credits);
  return (
    <div className="mt-2 rounded-2xl border border-border bg-background p-3.5" data-disha-offer={offer.credits}>
      {offer.first && <p className="mb-3 text-sm text-muted-foreground">{T.explain}</p>}
      <button type="button" onClick={() => onYes(always)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl bg-primary px-4 py-2 text-left text-sm font-semibold text-primary-foreground transition hover:opacity-90">
        {T.go}
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs tabular-nums">
          <Coins className="size-3.5" /> {T.cost.replace("{n}", n(offer.credits))}
        </span>
      </button>
      <label className="mt-1.5 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
        <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} className="size-4 shrink-0 accent-foreground" />
        {T.always.replace("{n}", n(upTo))}
      </label>
      <p className="text-xs text-muted-foreground">{T.left.replace("{n}", n(offer.left))}</p>
    </div>
  );
}
