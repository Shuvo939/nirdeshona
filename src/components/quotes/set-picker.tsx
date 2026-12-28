"use client";

import { useEffect, useState } from "react";

import { newCollection, putInCollection } from "@/app/actions/quotes";
import { toast } from "@/components/community/toast";
import { Check, FolderPlus, Globe, Loader2, Lock } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import type { QuoteLabels } from "./quote-item";
import { loadSets, setsChanged, type SetRow } from "./sets-data";

/** Which of the reader's collections a quote is in: tick, untick, or make a new one. */
export function SetPicker({ quoteId, locale, labels: L, onSaved }: { quoteId: string; locale: Locale; labels: QuoteLabels; onSaved: () => void }) {
  const [sets, setSets] = useState<SetRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    loadSets(quoteId).then((d) => alive && (d ? setSets(d) : setFailed(true)));
    return () => {
      alive = false;
    };
  }, [quoteId]);
  const say = (e: { error: string; message?: string }) => toast(e.message ?? (e.error === "full" ? L.sets.full : L.sets.failed));

  async function flip(s: SetRow) {
    const on = !s.has;
    const put = (v: boolean) => setSets((all) => all!.map((x) => (x.id === s.id ? { ...x, has: v, n: x.n + (v ? 1 : -1) } : x)));
    put(on);
    const r = await putInCollection(s.id, quoteId, on).catch(() => ({ error: "network" }));
    if ("error" in r && r.error) {
      put(!on);
      return say({ error: r.error });
    }
    if (on) onSaved();
    setsChanged();
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const v = name.trim();
    if (!v || busy) return;
    setBusy(true);
    const r = await newCollection(v, quoteId, locale).catch(() => ({ error: "network" }));
    setBusy(false);
    if (!("id" in r)) return say(r);
    setSets((all) => [{ id: r.id, name: v, isPublic: false, n: 1, has: true }, ...(all ?? [])]);
    setName("");
    onSaved();
    setsChanged();
  }

  return (
    <div className="flex flex-col gap-3" data-set-picker>
      <form onSubmit={add} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={L.sets.newName} aria-label={L.sets.newName} className="h-11 min-w-0 flex-1 rounded-full bg-muted px-4 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
        <button type="submit" disabled={!name.trim() || busy} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-40">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <FolderPlus className="size-4" />} {L.sets.make}
        </button>
      </form>
      {failed ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{L.error}</p>
      ) : !sets ? (
        <div aria-busy className="h-24 animate-pulse rounded-2xl bg-muted" />
      ) : sets.length === 0 ? (
        <p className="py-3 text-center text-sm text-muted-foreground">{L.sets.none}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {sets.map((s) => (
            <li key={s.id}>
              <button type="button" role="checkbox" aria-checked={s.has} onClick={() => void flip(s)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-foreground/[0.05]">
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-md border-2", s.has ? "border-foreground bg-foreground text-background" : "border-border")}>{s.has && <Check className="size-4" />}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                {s.isPublic ? <Globe className="size-4 text-muted-foreground" aria-label={L.sets.public} /> : <Lock className="size-4 text-muted-foreground" aria-label={L.sets.private} />}
                <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(s.n, locale)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
