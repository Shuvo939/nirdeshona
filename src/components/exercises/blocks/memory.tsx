"use client";

import { Sparkles } from "@/components/icons";
import { useEffect, useState } from "react";

import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";

/** Classic pairs game: turn two cards; matching pairs stay open. */
export function MemoryBlock({ view, onComplete, labels, locale }: BlockProps<"memory">) {
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const pairs = view.cards.length / 2;
  const byId = new Map(view.cards.map((c) => [c.id, c]));

  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open.map((id) => byId.get(id)!);
    const t = setTimeout(
      () => {
        if (a.pair === b.pair) {
          const next = new Set(found).add(a.pair);
          setFound(next);
          if (next.size === pairs) onComplete({ moves: moves });
        }
        setOpen([]);
      },
      a.pair === b.pair ? 350 : 900,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const turn = (id: string) => {
    if (open.length === 2 || open.includes(id)) return;
    if (open.length === 1) setMoves((m) => m + 1);
    setOpen([...open, id]);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {formatNumber(moves, locale)} {labels.moves}
        </span>
        {found.size === pairs && (
          <span className="inline-flex items-center gap-1 font-semibold text-success">
            <Sparkles className="size-4" /> {labels.allPairs}
          </span>
        )}
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {view.cards.map((c) => {
          const up = open.includes(c.id) || found.has(c.pair);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => turn(c.id)}
              disabled={found.has(c.pair)}
              aria-label={up ? c.text : "?"}
              className={cn(
                "grid aspect-[4/3] place-items-center rounded-2xl border-2 p-2 text-center text-sm font-semibold leading-snug transition sm:text-base",
                found.has(c.pair) ? "border-success bg-success-soft" : up ? "border-primary bg-card" : "border-transparent bg-primary text-primary-foreground hover:bg-brand-deep",
              )}
            >
              {up ? c.text : <span className="text-2xl opacity-70">?</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
