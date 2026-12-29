"use client";

import { ArrowUpRight } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";

import { DishaFace } from "./disha-face";

const MOST = 4;

/** An empty chat: a short greeting and at most four things to ask, the reader's weak chapters first. */
export function DishaStart({ locale, name, hello, course, weak, starters, onWeak, onAsk }: { locale: Locale; name: string | null; /** The owner's own greeting. */ hello?: string | null; course: boolean; weak: string[]; /** Null while they load. */ starters: string[] | null; onWeak: (question: string) => void; onAsk: (question: string) => void }) {
  const T = dishaText(locale).start;
  const mine = weak.slice(0, 2);
  const row = "flex min-h-12 w-full items-center gap-3 rounded-2xl border border-border px-4 py-2.5 text-left text-[15px] leading-snug transition hover:bg-muted";
  return (
    <li data-disha-start className="animate-menu-in">
      <div className="flex flex-col items-center text-center">
        <DishaFace className="size-12" dot={false} />
        <p className="mt-4 text-balance text-[1.45rem] font-bold leading-tight @2xl:text-[1.75rem]">{name ? T.hiName.replace("{name}", name) : T.hi}</p>
        <p className="mt-2 max-w-md text-pretty text-[15px] leading-relaxed text-muted-foreground">{hello ?? (course ? T.howCourse : T.how)}</p>
      </div>
      <ul className="mt-6 grid gap-2 @2xl:grid-cols-2 [&>li:last-child:nth-child(odd)]:@2xl:col-span-2">
        {mine.map((c) => (
          <li key={c}>
            <button type="button" onClick={() => onWeak(T.weakAsk.replace("{c}", c))} className={row}>
              <span className="min-w-0 flex-1">{T.weak.replace("{c}", c)}</span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
        {starters
          ? starters.slice(0, MOST - mine.length).map((s) => (
              <li key={s}>
                <button type="button" onClick={() => onAsk(s)} className={row}>
                  <span className="min-w-0 flex-1">{s}</span>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))
          : Array.from({ length: MOST }, (_, i) => <li key={i} aria-hidden className="h-12 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />)}
      </ul>
    </li>
  );
}
