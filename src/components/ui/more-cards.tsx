"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { Locale } from "@/lib/i18n/config";

type Loaded = { id: string; card: React.ReactNode }[];
const STEP = 12;
// What was loaded for a list stays while the tab is open, so coming back from one lands at the same place.
const kept = new Map<string, { at: number; cards: Loaded }>();

/** The rest of a long list of cards: the next cards come when the end is near (a button does the same if that fails). */
export function MoreCards({ load: get, locale, ids, label, failed }: { /** A server action: these cards, drawn on the server. */ load: (p: { locale: Locale; ids: string[] }) => Promise<Loaded>; locale: Locale; ids: string[]; label: string; failed: string }) {
  const key = `${locale}:${ids.join()}`;
  const [state, setState] = useState(() => kept.get(key) ?? { at: 0, cards: [] as Loaded });
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const left = ids.length - state.at;

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setError(false);
    try {
      const cards = await get({ locale, ids: ids.slice(state.at, state.at + STEP) });
      if (!cards.length) throw new Error("no cards");
      const next = { at: state.at + STEP, cards: [...state.cards, ...cards] };
      if (kept.size > 20) kept.clear();
      kept.set(key, next);
      setState(next);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  }, [get, ids, key, locale, state]);

  useEffect(() => {
    const el = end.current;
    if (!el || left <= 0 || error) return;
    const seen = new IntersectionObserver((e) => e[0].isIntersecting && void load(), { rootMargin: "600px 0px" });
    seen.observe(el);
    return () => seen.disconnect();
  }, [left, error, load]);

  return (
    <>
      {state.cards.map((c) => (
        <div key={c.id} className="grid animate-[fade-in_0.25s_ease-out] motion-reduce:animate-none">
          {c.card}
        </div>
      ))}
      {left > 0 && (
        <div ref={end} className="col-span-full" data-more-cards>
          {error ? (
            <button type="button" onClick={() => void load()} className="mx-auto flex min-h-11 items-center rounded-full bg-card px-5 text-sm font-semibold shadow-soft hover:bg-muted">
              {failed}
            </button>
          ) : (
            <div role="status" aria-label={label} className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {Array.from({ length: Math.min(left, 3) }, (_, i) => (
                <Skeleton key={i} className="h-48 rounded-3xl" />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
