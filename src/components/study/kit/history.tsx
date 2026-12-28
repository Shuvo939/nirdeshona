"use client";

import { useEffect, useRef, useState } from "react";

import { myRuns, renameMyRun, trashMyRuns } from "@/app/actions/study-runs";
import { usePrefs } from "@/components/account/prefs-provider";
import { toast } from "@/components/community/toast";
import { EllipsisVertical, Link2, Pencil, Search, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { Popover } from "@/components/ui/popover";
import { Overlay } from "@/components/ui/sheet";
import { VoiceButton } from "@/components/ui/voice-button";
import { formatNumber, timeAgo, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { RunRow, RunTool } from "@/lib/study/run-rules";
import { cn } from "@/lib/utils";

import { useToolNav } from "./nav";

const PAGE = 30;

/** A tool's earlier results: search, open, rename, delete, and the switch that keeps no more. */
export function HistorySheet({ lang, tool, path, keeps, onClose }: { lang: Locale; tool: RunTool; path: string; keeps: boolean; onClose: () => void }) {
  const T = toolText(lang).history;
  const n = (v: number) => formatNumber(v, lang);
  const router = useToolNav();
  const { save } = usePrefs();
  const [rows, setRows] = useState<RunRow[] | null>(null);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const [keep, setKeep] = useState(keeps);
  const [menu, setMenu] = useState<RunRow | null>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const [name, setName] = useState("");
  const anchor = useRef<HTMLButtonElement | null>(null);
  const [confirm, dialog] = useConfirm(lang);

  useEffect(() => {
    let on = true;
    const t = window.setTimeout(
      () =>
        myRuns({ tool, q: q || undefined })
          .then((r) => on && (setRows(r), setMore(r.length === PAGE), setFailed(false)))
          .catch(() => on && setFailed(true)),
      q ? 300 : 0,
    );
    return () => {
      on = false;
      window.clearTimeout(t);
    };
  }, [tool, q]);

  async function next() {
    const last = rows?.at(-1);
    if (!last) return;
    const r = await myRuns({ tool, q: q || undefined, before: last.createdAt }).catch(() => null);
    if (!r) return setFailed(true);
    setRows((x) => [...(x ?? []), ...r]);
    setMore(r.length === PAGE);
  }

  async function setKeeping(on: boolean) {
    setKeep(on);
    if (await save({ toolHistory: on }).catch(() => false)) return router.refresh();
    setKeep(!on);
    toast(T.failed);
  }

  async function remove(r: RunRow) {
    setMenu(null);
    if (!(await confirm({ title: T.removeTitle }))) return;
    if (!(await trashMyRuns([r.id]).catch(() => 0))) return toast(T.failed);
    setRows((x) => x?.filter((y) => y.id !== r.id) ?? null);
    toast(T.removed);
    // The result on screen may be the one that went.
    if ((router.run ?? new URL(window.location.href).searchParams.get("run")) === r.id) router.replace(path);
  }

  async function rename(id: string) {
    const title = name.trim();
    setNaming(null);
    if (!title) return;
    if (await renameMyRun(id, title).catch(() => false)) setRows((x) => x?.map((y) => (y.id === id ? { ...y, title } : y)) ?? null);
    else toast(T.failed);
  }

  return (
    <Overlay
      open
      onClose={onClose}
      side="right"
      title={T.title}
      closeLabel={toolText(lang).close}
      className="max-w-md"
      footer={
        <div className="flex items-start justify-between gap-4 px-1">
          <div>
            <p className="text-sm font-semibold">{T.keep}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{T.keepHint}</p>
          </div>
          <button type="button" role="switch" aria-checked={keep} aria-label={T.keep} onClick={() => void setKeeping(!keep)} className={cn("relative h-8 w-14 shrink-0 rounded-full transition", keep ? "bg-success" : "bg-muted-foreground/40")} data-keep-history>
            <span className={cn("absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform", keep && "translate-x-6")} />
          </button>
        </div>
      }
    >
      {dialog}
      <div className="sticky top-0 z-10 bg-card p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder={T.search} aria-label={T.search} className="h-11 w-full rounded-full bg-muted pl-10 pr-11 text-sm outline-none focus:ring-2 focus:ring-foreground/20" />
          <VoiceButton onText={setQ} className="absolute right-1 top-1/2 -translate-y-1/2" />
        </div>
      </div>
      {failed ? (
        <p role="alert" className="px-5 py-6 text-sm text-danger">
          {T.failed}
        </p>
      ) : !rows ? (
        <ul className="space-y-2 px-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <p className="px-5 py-6 text-sm leading-relaxed text-muted-foreground">{q ? T.none : `${T.text} ${T.empty}`}</p>
      ) : (
        <ul className="px-2 pb-4" data-history>
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-1 rounded-2xl hover:bg-muted">
              {naming === r.id ? (
                <form
                  className="flex min-w-0 flex-1 gap-2 p-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void rename(r.id);
                  }}
                >
                  <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={90} aria-label={T.rename} className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-foreground" />
                  <button className="h-10 rounded-full bg-foreground px-4 text-sm font-semibold text-background">{toolText(lang).save}</button>
                </form>
              ) : (
                <>
                  <Link href={`${path}?run=${r.id}`} onClick={onClose} className="min-w-0 flex-1 px-3 py-2.5">
                    <span className="line-clamp-2 text-sm font-semibold leading-snug">{r.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                      <span>{timeAgo(r.createdAt, lang)}</span>
                      {r.shared && (
                        <span className="inline-flex items-center gap-1">
                          <Link2 className="size-3" /> {T.shared}
                        </span>
                      )}
                    </span>
                  </Link>
                  {r.max !== null && <span className={cn("shrink-0 text-sm font-bold tabular-nums", r.score === null && "text-xs font-medium text-muted-foreground")}>{r.score === null ? T.unfinished : `${n(r.score)}/${n(r.max)}`}</span>}
                  <button
                    type="button"
                    aria-label={T.options.replace("{t}", r.title)}
                    onClick={(e) => {
                      anchor.current = e.currentTarget;
                      setMenu((m) => (m?.id === r.id ? null : r));
                    }}
                    className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <EllipsisVertical className="size-4" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {more && rows && (
        <button type="button" onClick={() => void next()} className="mx-auto mb-5 block h-10 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70">
          {T.more}
        </button>
      )}
      <Popover open={!!menu} onClose={() => setMenu(null)} anchor={anchor} width={190} label={menu ? T.options.replace("{t}", menu.title) : undefined} className="p-1.5">
        <button type="button" onClick={() => menu && (setName(menu.title), setNaming(menu.id), setMenu(null))} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-muted">
          <Pencil className="size-4" /> {T.rename}
        </button>
        <button type="button" onClick={() => menu && void remove(menu)} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-danger hover:bg-muted">
          <Trash2 className="size-4" /> {T.remove}
        </button>
      </Popover>
    </Overlay>
  );
}
