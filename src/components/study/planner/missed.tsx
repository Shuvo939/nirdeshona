"use client";

import { useState } from "react";

import { placeMissedAction } from "@/app/actions/study-planner";
import { toast } from "@/components/community/toast";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { plannerText } from "@/lib/i18n/planner";
import { rearrange, type Board, type Missed, type Placed } from "@/lib/study/plan-items";

import { at, card, dayLabel, digits, main, quiet } from "./parts";

/** What was left undone in the last days: new times for it, shown first, or just go on. No scolding. */
export function MissedCard({ lang, missed, board, today, minute, onSaved }: { lang: Locale; missed: Missed[]; board: Board; today: string; minute: number; onSaved: () => void }) {
  const T = plannerText(lang);
  const M = T.missed;
  const [places, setPlaces] = useState<Placed[] | null>(null);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(list: Placed[]) {
    setBusy(true);
    setError(null);
    const r = await placeMissedAction(list.map((p) => ({ ref: { kind: p.item.kind === "task" ? ("task" as const) : ("session" as const), id: p.item.id }, from: p.item.day, day: p.day, startMin: p.startMin }))).catch(() => ({ error: "failed" as string | undefined }));
    setBusy(false);
    if (r.error) return setError(T.errors[r.error] ?? T.errors.failed);
    if (list.length) toast(M.placed);
    setPlaces(null);
    onSaved();
  }
  const alert = error && (
    <p role="alert" className="text-sm text-danger">
      {error}
    </p>
  );

  return (
    <section className={card} data-missed>
      <h2 className="text-base font-semibold">{M.title.replace("{n}", digits(missed.length, lang))}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{M.text}</p>
      {!places && alert}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => (setOff(new Set()), setPlaces(rearrange(missed, board, today, minute)))} className={`${main} min-h-11`}>
          {M.place}
        </button>
        <button type="button" disabled={busy} onClick={() => void send([])} className={quiet}>
          {M.skip}
        </button>
      </div>
      <Overlay
        open={places !== null}
        onClose={() => setPlaces(null)}
        side="bottom"
        title={M.sheet}
        closeLabel={T.close}
        z={70}
        footer={
          places?.length ? (
            <div className="flex flex-col gap-2">
              {alert}
              <button type="button" disabled={busy || places.every((p) => off.has(p.item.key))} onClick={() => void send(places.filter((p) => !off.has(p.item.key)))} className={`${main} w-full`}>
                {M.accept}
              </button>
            </div>
          ) : undefined
        }
      >
        <div className="p-4 sm:p-5">
          <p className="text-sm text-muted-foreground">{places?.length ? M.sheetText : M.nowhere}</p>
          <ul className="mt-2 flex flex-col divide-y divide-border">
            {places?.map((p) => (
              <li key={p.item.key}>
                <label className="flex min-h-14 items-center gap-3 py-2">
                  <input
                    type="checkbox"
                    checked={!off.has(p.item.key)}
                    onChange={() => {
                      const next = new Set(off);
                      if (!next.delete(p.item.key)) next.add(p.item.key);
                      setOff(next);
                    }}
                    className="size-5 shrink-0 accent-[var(--foreground)]"
                  />
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block break-words font-semibold">{p.item.title}</span>
                    <span className="block text-muted-foreground">
                      {dayLabel(p.day, lang, { weekday: "long", day: "numeric", month: "long" })}, {at(p.startMin, lang)}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </Overlay>
    </section>
  );
}
