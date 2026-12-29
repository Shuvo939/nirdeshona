"use client";

import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";

/** An empty chat: how to ask, the reader's weak chapters, a few questions. Nothing has to be chosen first: Disha understands. */
export function DishaStart({ locale, weak, starters, cost, onWeak, onAsk }: { locale: Locale; weak: string[]; /** Null while they load. */ starters: string[] | null; cost?: number; onWeak: (question: string) => void; onAsk: (question: string) => void }) {
  const T = dishaText(locale);
  const head = "text-xs font-semibold text-muted-foreground";
  const chip = "min-h-11 rounded-2xl border border-border bg-background px-3.5 py-2 text-left text-sm font-medium transition hover:bg-muted";
  return (
    <li className="flex flex-col gap-4" data-disha-start>
      <p className="text-sm leading-relaxed text-muted-foreground">{T.start.how}</p>
      {weak.length > 0 && (
        <div>
          <p className={head}>{T.start.weak}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {weak.map((c) => (
              <button key={c} type="button" onClick={() => onWeak(T.start.weakAsk.replace("{c}", c))} className={chip}>
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className={head}>{T.start.more}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {starters
            ? starters.map((s) => (
                <button key={s} type="button" onClick={() => onAsk(s)} className={chip}>
                  {s}
                </button>
              ))
            : [36, 28, 44].map((w) => <span key={w} aria-hidden className="h-11 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" style={{ width: `${w / 4}rem` }} />)}
        </div>
      </div>
      {!!cost && <p className="text-xs text-muted-foreground">{T.start.cost.replace("{n}", formatNumber(cost, locale))}</p>}
    </li>
  );
}
