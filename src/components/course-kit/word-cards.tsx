"use client";

import { useState } from "react";

import { ChevronDown, Languages, Volume2 } from "@/components/icons";
import { useListen } from "@/components/quotes/use-listen";
import type { Locale } from "@/lib/i18n/config";
import type { Word } from "@/lib/ict/types";

const T = {
  bn: { title: "এই পাঠের শব্দ", listen: "শোনো", syn: "একই অর্থ", ant: "উল্টো অর্থ", all: "সব খোলো", none: "সব বন্ধ করো" },
  en: { title: "Words of this lesson", listen: "listen", syn: "Same meaning", ant: "Opposite", all: "Open all", none: "Close all" },
};

/** Words of a lesson: the word, its sound and meaning at a glance; its relatives and a sentence when opened. */
export function WordCards({ title, items, locale }: { title?: string; items: Word[]; locale: Locale }) {
  const t = T[locale];
  const voice = useListen("en");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const all = items.every((w) => open[w.w]);
  return (
    <section className="not-prose">
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <h3 className="flex items-center gap-2 font-bold">
          <Languages className="size-5" /> {title ?? t.title}
        </h3>
        <button type="button" onClick={() => setOpen(all ? {} : Object.fromEntries(items.map((w) => [w.w, true])))} className="h-9 shrink-0 rounded-full bg-muted px-3.5 text-[13px] font-semibold">
          {all ? t.none : t.all}
        </button>
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
        {items.map((w) => (
          <li key={w.w}>
            <div className="flex items-center gap-2 pr-3">
              <button type="button" aria-expanded={!!open[w.w]} onClick={() => setOpen((o) => ({ ...o, [w.w]: !o[w.w] }))} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <b lang="en" className="text-[17px]">{w.w}</b>
                    <span className="text-[13px] text-muted-foreground">{w.pos}, {w.say}</span>
                  </span>
                  <span className="mt-0.5 block text-[15px] leading-snug">{w.bn}</span>
                </span>
                <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition ${open[w.w] ? "rotate-180" : ""}`} />
              </button>
              {voice.can && (
                <button type="button" onClick={() => voice.speak(w.w)} aria-label={`${w.w}: ${t.listen}`} className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95">
                  <Volume2 className="size-4" />
                </button>
              )}
            </div>
            {open[w.w] && (
              <div className="px-4 pb-4 text-[15px] leading-relaxed">
                {w.syn && <p><span className="text-muted-foreground">{t.syn}:</span> <span lang="en" className="font-semibold">{w.syn}</span></p>}
                {w.ant && <p><span className="text-muted-foreground">{t.ant}:</span> <span lang="en" className="font-semibold">{w.ant}</span></p>}
                <p lang="en" className="mt-1 rounded-2xl bg-muted/60 px-3 py-2">{w.eg}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
