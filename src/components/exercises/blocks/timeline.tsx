"use client";

import { Check } from "@/components/icons";

import type { BlockProps } from "../types";
import { Plain } from "../ui";

/** A vertical timeline to read; "done reading" counts it as finished. */
export function TimelineBlock({ view, onComplete, result, labels }: BlockProps<"timeline">) {
  return (
    <div className="flex flex-col gap-4">
      {view.prompt && (
        <p className="font-semibold leading-relaxed">
          <Plain text={view.prompt} />
        </p>
      )}
      <ol className="relative ml-2 border-l-2 border-border">
        {view.events.map((e, i) => (
          <li key={i} className="relative pb-5 pl-6 last:pb-0">
            <span className="absolute -left-[7px] top-1.5 size-3 rounded-full border-2 border-background bg-foreground" aria-hidden />
            <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold tabular-nums">{e.date}</span>
            <p className="mt-1 font-semibold">{e.title}</p>
            {e.text && (
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                <Plain text={e.text} />
              </p>
            )}
          </li>
        ))}
      </ol>
      {!result && (
        <button
          type="button"
          onClick={() => onComplete({ seen: true })}
          className="inline-flex h-10 items-center gap-1.5 self-start rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted"
        >
          <Check className="size-4" /> {labels.timelineDone}
        </button>
      )}
    </div>
  );
}
