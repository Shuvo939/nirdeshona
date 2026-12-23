"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { feedHistory, feedPrefs, type StoredPrefs } from "@/lib/blog/history";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

export type FeedSettingsLabels = Dict["blog"]["feed"]["settings"];
type Sort = "foryou" | "latest" | "popular";

/** Segmented choice (a row of pills, one on). */
function Choice<T extends string | number>({ value, options, onPick }: { value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="grid gap-1 rounded-2xl bg-muted p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, label]) => (
        <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onPick(v)} className={cn("h-10 rounded-xl px-2 text-sm font-semibold transition", v === value ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground")}>
          {label}
        </button>
      ))}
    </div>
  );
}

/**
 * The ⚙ in the feed's corner: a full-screen sheet to tune the "for you" feed — what to show first,
 * new vs popular, people vs articles, how much each refresh reshuffles, topics more/fewer, muted
 * writers, skipping read posts, and a fresh start. Saved in this browser; the feed reloads on Done.
 */
export function FeedSettings({ L, locale, sort, sorts, topics, onDone }: { L: FeedSettingsLabels; locale: Locale; sort: Sort; sorts: [Sort, string][]; topics: { slug: string; name: string }[]; onDone: (sort: Sort) => void }) {
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<StoredPrefs>({});
  const [s, setS] = useState<Sort>(sort);
  const [confirm, dialog] = useConfirm(locale);
  const up = (x: Partial<StoredPrefs>) => setP((v) => ({ ...v, ...x }));
  const toggleTopic = (slug: string, side: "more" | "fewer") => {
    const other = side === "more" ? "fewer" : "more";
    const has = (p[side] ?? []).includes(slug);
    up({ [side]: has ? (p[side] ?? []).filter((x) => x !== slug) : [...(p[side] ?? []), slug], [other]: (p[other] ?? []).filter((x) => x !== slug) });
  };
  const close = () => {
    feedPrefs.set(p);
    setOpen(false);
    onDone(s);
  };
  const h3 = "text-[15px] font-bold";
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setP(feedPrefs.get());
          setS(sort);
          setOpen(true);
        }}
        aria-label={L.open}
        title={L.open}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-foreground/10 active:scale-95"
      >
        <SlidersHorizontal className="size-[18px]" />
      </button>
      <Overlay open={open} onClose={close} side="full" title={L.title} closeLabel={L.done} z={85}>
        <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-24 pt-2">
          <p className="text-sm text-muted-foreground">{L.lead}</p>
          <section className="flex flex-col gap-2">
            <h3 className={h3}>{L.sort}</h3>
            <Choice value={s} options={sorts} onPick={setS} />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className={h3}>{L.timing}</h3>
            <Choice value={p.timing ?? "balanced"} options={[["new", L.timingNew], ["balanced", L.timingBalanced], ["popular", L.timingPopular]]} onPick={(v) => up({ timing: v })} />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className={h3}>{L.people}</h3>
            <Choice value={p.people ?? 1} options={[[0.4, L.peopleLow], [1, L.peopleMid], [1.8, L.peopleHigh]]} onPick={(v) => up({ people: v })} />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className={h3}>{L.variety}</h3>
            <Choice value={p.variety ?? "normal"} options={[["low", L.varietyLow], ["normal", L.varietyNormal], ["high", L.varietyHigh]]} onPick={(v) => up({ variety: v })} />
          </section>
          <label className="flex items-start justify-between gap-4 rounded-2xl bg-muted/60 p-4">
            <span>
              <span className="block text-[15px] font-semibold">{L.skipRead}</span>
              <span className="block text-sm text-muted-foreground">{L.skipReadText}</span>
            </span>
            <input type="checkbox" checked={!!p.skipRead} onChange={(e) => up({ skipRead: e.target.checked })} className="mt-1 size-5 shrink-0 accent-foreground" />
          </label>
          <section className="flex flex-col gap-2">
            <h3 className={h3}>{L.topics}</h3>
            <p className="text-sm text-muted-foreground">{topics.length ? L.topicsText : L.noTopics}</p>
            <ul className="flex flex-col divide-y divide-border">
              {topics.map((t) => {
                const more = (p.more ?? []).includes(t.slug);
                const fewer = (p.fewer ?? []).includes(t.slug);
                const pill = (on: boolean) => cn("h-8 rounded-full px-3 text-sm font-semibold transition", on ? "bg-foreground text-background" : "bg-muted text-foreground/80 hover:bg-foreground/10");
                return (
                  <li key={t.slug} className="flex items-center gap-2 py-2.5">
                    <span className="min-w-0 flex-1 truncate text-[15px]">{t.name}</span>
                    <button type="button" aria-pressed={more} onClick={() => toggleTopic(t.slug, "more")} className={pill(more)}>
                      {L.more}
                    </button>
                    <button type="button" aria-pressed={fewer} onClick={() => toggleTopic(t.slug, "fewer")} className={pill(fewer)}>
                      {L.fewer}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          {(p.muted ?? []).length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className={h3}>{L.muted}</h3>
              <ul className="flex flex-col divide-y divide-border">
                {(p.muted ?? []).map((id) => (
                  <li key={id} className="flex items-center gap-2 py-2.5">
                    <span className="min-w-0 flex-1 truncate text-[15px]">{p.names?.[id] ?? id}</span>
                    <button type="button" onClick={() => up({ muted: (p.muted ?? []).filter((x) => x !== id) })} className="h-8 rounded-full bg-muted px-3 text-sm font-semibold hover:bg-foreground/10">
                      {L.unmute}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <button
            type="button"
            onClick={async () => {
              if (!(await confirm({ title: L.resetTitle, text: L.resetText, confirmLabel: L.resetYes, icon: <RotateCcw className="size-5" /> }))) return;
              feedHistory.reset();
            }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-danger-soft px-5 text-sm font-semibold text-danger"
          >
            <RotateCcw className="size-4" /> {L.reset}
          </button>
          <button type="button" onClick={close} className="h-12 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground">
            {L.done}
          </button>
        </div>
      </Overlay>
      {dialog}
    </>
  );
}

/** Mute a writer from a post's menu (kept with the other feed settings). */
export function muteWriter(id: string, name: string) {
  const p = feedPrefs.get();
  if ((p.muted ?? []).includes(id)) return;
  feedPrefs.set({ ...p, muted: [...(p.muted ?? []), id], names: { ...(p.names ?? {}), [id]: name } });
}
