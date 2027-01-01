"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { BookOpen, Pause, Play } from "@/components/icons";
import { useListen } from "@/components/quotes/use-listen";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { inSentences } from "@/lib/course-kit/sentences";
import { cn } from "@/lib/utils";

const T = {
  bn: { listen: "পড়ে শোনাও", stop: "থামাও", speed: "গতি", from: "যেকোনো sentence-এ চাপ দিলে সেখান থেকে পড়বে।" },
  en: { listen: "Read aloud", stop: "Stop", speed: "Speed", from: "Tap any sentence to hear it from there." },
};
const SPEEDS = [0.7, 0.85, 1] as const;

/**
 * A passage of a lesson. The device's own voice reads it sentence by sentence, marking the one it is at, at the speed chosen;
 * a tap starts it from there. A device without an English voice gets the passage alone.
 */
export function PassageCard({ title, paras, note, locale }: { title: string; paras: string[]; note?: string; locale: Locale }) {
  const t = T[locale];
  const voice = useListen("en");
  const lines = useMemo(() => paras.map(inSentences), [paras]);
  const flat = useMemo(() => lines.flat(), [lines]);
  /** The number of each paragraph's first sentence. */
  const starts = useMemo(() => lines.map((_, k) => lines.slice(0, k).reduce((sum, p) => sum + p.length, 0)), [lines]);
  const [place, setAt] = useState<number | null>(null);
  // Something else read aloud (a word's card) ends this reading too.
  const at = voice.speaking ? place : null;
  const [speed, setSpeed] = useState<number>(0.85);
  const now = useRef<HTMLSpanElement>(null);

  const read = (i: number, rate = speed) => {
    if (i >= flat.length) return setAt(null);
    setAt(i);
    voice.speak(flat[i].trim(), { rate, then: () => read(i + 1, rate) });
  };
  const stop = () => {
    voice.stop();
    setAt(null);
  };
  useEffect(() => {
    if (at !== null) now.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [at]);

  return (
    <section className="not-prose rounded-3xl border border-border p-4 sm:p-5">
      <h3 className="flex items-start gap-2 font-bold" lang="en">
        <BookOpen className="mt-0.5 size-5 shrink-0" /> {title}
      </h3>
      {voice.can && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => (at === null ? read(0) : stop())} className={cn("inline-flex h-10 items-center gap-2 rounded-2xl px-4 text-sm font-semibold transition active:scale-95", at === null ? "bg-muted" : "bg-foreground text-background")}>
            {at === null ? <Play className="size-4" /> : <Pause className="size-4" />} {at === null ? t.listen : t.stop}
          </button>
          <div role="radiogroup" aria-label={t.speed} className="flex gap-1 rounded-2xl bg-muted p-1">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={speed === s}
                onClick={() => {
                  setSpeed(s);
                  if (at !== null) read(at, s);
                }}
                className={cn("h-8 rounded-xl px-2.5 text-[13px] font-semibold transition", speed === s ? "bg-card shadow-soft dark:bg-white/15" : "text-muted-foreground")}
              >
                {formatNumber(s, locale)}×
              </button>
            ))}
          </div>
          <p className="w-full text-[13px] text-muted-foreground">{t.from}</p>
        </div>
      )}
      <div lang="en" className="mt-3 flex flex-col gap-3 text-[16px] leading-[1.75]">
        {lines.map((p, k) => (
          <p key={k} className="whitespace-pre-line">
            {p.map((s, j) => {
              const i = starts[k] + j;
              const on = at === i;
              return (
                <span key={i} ref={on ? now : undefined} aria-current={on || undefined} onClick={voice.can ? () => (window.getSelection()?.toString() ? undefined : read(i)) : undefined} className={cn("scroll-my-40 rounded-md transition-colors", voice.can && "cursor-pointer", on && "bg-amber-200/70 dark:bg-amber-400/25")}>
                  {s}
                </span>
              );
            })}
          </p>
        ))}
      </div>
      {note && <p className="mt-3 text-[13px] text-muted-foreground">{note}</p>}
    </section>
  );
}
