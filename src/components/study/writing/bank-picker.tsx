"use client";

import { useEffect, useState } from "react";

import { Search } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { MathText } from "@/components/content/math";
import { VoiceButton } from "@/components/ui/voice-button";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { plainStem } from "@/lib/content/plain-stem";
import type { BankList, BankQuestion } from "@/lib/writing/bank";

/** Choose a written question of the bank: by subject or a word in it. */
export function BankPicker({ lang, onPick, onClose }: { lang: Locale; onPick: (q: BankQuestion) => void; onClose: () => void }) {
  const T = toolText(lang).writing;
  const n = (v: number) => formatNumber(v, lang);
  const [list, setList] = useState<BankList | null>(null);
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = (offset: number) =>
    fetch(`/api/study/writing/bank?${new URLSearchParams({ lang, offset: String(offset), ...(q.trim() ? { q: q.trim() } : {}), ...(subject ? { subject } : {}) })}`).then((r) => (r.ok ? (r.json() as Promise<BankList>) : Promise.reject(new Error(String(r.status)))));

  useEffect(() => {
    let on = true;
    const t = window.setTimeout(
      () =>
        load(0)
          .then((r) => on && (setList(r), setFailed(false)))
          .catch(() => on && setFailed(true)),
      q ? 300 : 0,
    );
    return () => {
      on = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load reads exactly these
  }, [q, subject, lang]);

  async function pick(id: string) {
    setBusy(true);
    const r = await fetch(`/api/study/writing/bank?id=${id}`)
      .then((x) => (x.ok ? (x.json() as Promise<BankQuestion>) : null))
      .catch(() => null);
    setBusy(false);
    if (r) onPick(r);
    else setFailed(true);
  }

  return (
    <Overlay open onClose={onClose} side="full" title={T.bankPick} closeLabel={toolText(lang).close} z={80}>
      <div className="sticky top-0 z-10 flex flex-col gap-2 bg-card p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} placeholder={T.bankSearch} aria-label={T.bankSearch} className="h-11 w-full rounded-full bg-muted pl-10 pr-11 text-sm outline-none focus:ring-2 focus:ring-foreground/20" />
          <VoiceButton onText={setQ} className="absolute right-1 top-1/2 -translate-y-1/2" />
        </div>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label={T.allSubjects} className="h-11 rounded-full bg-muted px-4 text-sm font-medium outline-none sm:max-w-56">
          <option value="">{T.allSubjects}</option>
          {list?.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({n(s.n)})
            </option>
          ))}
        </select>
      </div>
      {failed && (
        <p role="alert" className="px-5 pb-3 text-sm text-danger">
          {T.bankFailed}
        </p>
      )}
      {!list ? (
        !failed && (
          <ul className="space-y-2 px-4" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
            ))}
          </ul>
        )
      ) : list.rows.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">{T.bankNone}</p>
      ) : (
        <ul className="px-2 pb-5" data-bank>
          {list.rows.map((r) => (
            <li key={r.id}>
              <button type="button" disabled={busy} onClick={() => void pick(r.id)} className="w-full rounded-2xl px-3 py-3 text-left hover:bg-muted disabled:opacity-60">
                <span className="line-clamp-3 text-[0.95rem] leading-relaxed">{plainStem(r.stem.replace(/```[\s\S]*?(```|$)/g, " ")).replace(/-{3,}/g, " ") ? <MathText text={plainStem(r.stem.replace(/```[\s\S]*?(```|$)/g, " ")).replace(/-{3,}/g, " ")} /> : T.bankFigure}</span>
                <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{T.marksN.replace("{n}", n(r.marks))}</span>
                  <span>{r.subject}</span>
                  {r.chapter && <span>{r.chapter}</span>}
                  {r.year && <span>{n(r.year).replace(/,/g, "")}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {list?.more && (
        <button
          type="button"
          onClick={() =>
            void load(list.rows.length)
              .then((r) => setList((x) => (x ? { ...x, rows: [...x.rows, ...r.rows], more: r.more } : r)))
              .catch(() => setFailed(true))
          }
          className="mx-auto mb-6 block h-11 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70"
        >
          {T.more}
        </button>
      )}
    </Overlay>
  );
}
