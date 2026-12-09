"use client";

import { Copy, Eraser } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { toast } from "@/components/community/toast";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { countText } from "@/lib/tools/grades";

/** Live word / character / sentence counter (Bangla-aware). Text stays in the browser. */
export function WordCounter({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const [text, setText] = useState("");
  const slow = useDeferredValue(text);
  const c = useMemo(() => countText(slow), [slow]);
  const n = (v: number) => formatNumber(v, locale);
  const stats = [
    { label: t.wordsN, v: n(c.words), big: true },
    { label: t.chars, v: n(c.characters), big: true },
    { label: t.charsNoSpace, v: n(c.noSpaces) },
    { label: t.sentences, v: n(c.sentences) },
    { label: t.paragraphs, v: n(c.paragraphs) },
    { label: t.reading, v: t.minutes.replace("{n}", n(c.readingMinutes)) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-live="polite">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-card p-3 text-center shadow-soft">
            <dd className={s.big ? "font-display text-2xl font-bold tabular-nums" : "text-lg font-semibold tabular-nums"}>{s.v}</dd>
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
          </div>
        ))}
      </dl>
      <section className="rounded-3xl bg-card p-3 shadow-soft">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.typeHere}
          aria-label={t.typeHere}
          rows={14}
          className="w-full resize-y rounded-2xl bg-transparent p-3 text-[1.05rem] leading-relaxed outline-none"
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-border px-2 pt-3">
          <button
            type="button"
            disabled={!text}
            onClick={() => navigator.clipboard?.writeText(text).then(() => toast(t.copy + " ✓"))}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted disabled:opacity-40"
          >
            <Copy className="size-4" /> {t.copy}
          </button>
          <button type="button" disabled={!text} onClick={() => setText("")} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted disabled:opacity-40">
            <Eraser className="size-4" /> {t.clear}
          </button>
        </div>
      </section>
    </div>
  );
}
