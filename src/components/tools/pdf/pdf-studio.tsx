"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { ArrowDown, ArrowUp, Camera, Check, CircleAlert, Copy, Download, FilePlus, FileText, Images, Loader2, LockKeyhole, PenLine, Redo2, RotateCcw, RotateCw, SlidersHorizontal, Trash2, Undo2, X } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { takeFiles } from "@/lib/browser/draft";
import { useHistory } from "@/lib/browser/history";
import { buildPdf, closeFiles, fileOf, isPdf, lighter, lockPdf, NeedPassword, openFile, pagesAsImages, PDF_TYPES, type Lighter } from "@/lib/browser/pdf-desk";
import { forgetPhoto, isPhoto, keepPhoto, keptPhoto, PHOTO_TYPES } from "@/lib/browser/photo-desk";
import { saveFile, zip } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { PdfText } from "@/lib/i18n/pdf-studio";
import { A4, cleanName, copyPages, dropPages, emptyDesk, movePages, pageId, splitPages, turnPages, type Desk, type Item, type Page, type Source } from "@/lib/tools/pdf/model";
import { cn } from "@/lib/utils";

import { fill, iconBtn, softBtn } from "../base/parts";
import { PageGrid } from "./page-grid";
import { PageWriter } from "./page-writer";
import { FilePanel, firstOut, PagesPanel, splitOf, WritePanel, type Out } from "./panels";
import { Scanner } from "./scanner";

export type PdfJob = "join" | "split" | "arrange" | "compress" | "images" | "pictures" | "numbers" | "stamp" | "lock" | "unlock" | "scan" | "sign";
type Tab = "pages" | "write" | "file";
const TABS: Tab[] = ["pages", "write", "file"];
/** What each address opens with. The work is the same desk, so one job leads to the next without starting over. */
const START: Record<PdfJob, { tab: Tab; out?: Partial<Out> }> = {
  join: { tab: "pages" },
  arrange: { tab: "pages" },
  images: { tab: "pages" },
  unlock: { tab: "file" },
  split: { tab: "file", out: { mode: "split" } },
  compress: { tab: "file", out: { size: "under" } },
  pictures: { tab: "file", out: { mode: "images" } },
  lock: { tab: "file", out: { lock: true } },
  numbers: { tab: "write" },
  stamp: { tab: "write" },
  scan: { tab: "pages" },
  sign: { tab: "write" },
};
const started = (d: Desk, job: PdfJob): Desk => (job === "numbers" ? { ...d, numbers: { ...d.numbers, on: true } } : job === "stamp" ? { ...d, stamp: { ...d.stamp, on: true } } : job === "scan" && !d.pages.length ? { ...d, margin: 0 } : d);

/** The desk last worked on: another PDF job opens with it. The files themselves are in lib/browser/pdf-desk. */
let atHand: { desk: Desk; sources: Map<string, Source> } | null = null;
const [LAST, FILES] = ["pdf", "pdf-files"];
/** Heavier work isn't kept for later: it would fill a phone. */
const KEEP_MOST = 60_000_000;
type KeptFiles = { id: string; name: string; type: string; file: Blob }[];
type Ask = { name: string; why: NeedPassword["why"]; answer: (word: string | null) => void };
type Result = { from: number; to: number; files: number; over: boolean; photos: boolean };

export function PdfStudio({ job, locale, T }: { job: PdfJob; locale: Locale; T: PdfText }) {
  const work = useHistory<Desk>(() => started(atHand?.desk ?? emptyDesk(locale === "bn" ? "bn" : "en"), job));
  const desk = work.now;
  const [sources, setSources] = useState<Map<string, Source>>(() => new Map());
  const [here, setHere] = useState(false);
  const [tab, setTab] = useState<Tab>(START[job].tab);
  const [out, setOut] = useState<Out>({ ...firstOut, ...START[job].out });
  const [chosen, setChosen] = useState<Set<string>>(() => new Set());
  const [opening, setOpening] = useState(false);
  const [bad, setBad] = useState("");
  const [ask, setAsk] = useState<Ask | null>(null);
  const [word, setWord] = useState("");
  const [sheet, setSheet] = useState(false);
  const [making, setMaking] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [kept, setKept] = useState(false);
  /** Photos on their way through the scanner. */
  const [shots, setShots] = useState<File[]>([]);
  /** The page being written on. */
  const [writing, setWriting] = useState<string | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const cam = useRef<HTMLInputElement>(null);
  const lock = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  const taking = useRef(false);
  const run = useRef(0);
  const n = (v: number, digits = 1) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB", { maximumFractionDigits: digits }).format(v);
  const size = (b: number) => (b < 999_500 ? `${n(Math.max(1, Math.round(b / 1000)), 0)} KB` : `${n(b / 1_000_000, 2)} MB`);

  /* ---- opening */
  const password = (name: string, why: Ask["why"]) =>
    new Promise<string | null>((ok) => {
      setWord("");
      setAsk({ name, why, answer: (w) => (setAsk(null), ok(w)) });
    });
  const openOne = async (f: File, id?: string) => {
    let given: string | undefined;
    for (;;)
      try {
        return await openFile(f, given, id);
      } catch (e) {
        if (!(e instanceof NeedPassword)) throw e;
        const w = await password(f.name, e.why);
        if (w === null) return null;
        given = w;
      }
  };
  /** Photos for the scanner, anything else straight in. */
  const give = (list: Iterable<File>) => {
    const files = [...list];
    const photos = files.filter(isPhoto);
    if (photos.length) setShots((s) => [...s, ...photos]);
    if (photos.length < files.length) void add(files.filter((f) => !isPhoto(f)));
  };
  const add = async (list: Iterable<File> | null) => {
    const files = [...(list ?? [])].filter((f) => isPdf(f) || isPhoto(f));
    // One lot at a time: a second question for a password would push the first away.
    if (!files.length || taking.current) return;
    taking.current = true;
    setOpening(true);
    setBad("");
    setResult(null);
    const more: Page[] = [];
    const now = new Map<string, Source>();
    for (const f of files)
      try {
        const got = await openOne(f);
        if (!got) continue;
        now.set(got.source.id, got.source);
        more.push(...got.pages);
      } catch {
        setBad(fill(T.drop.bad, { name: f.name }));
      }
    taking.current = false;
    if (!alive.current) return;
    setSources((s) => new Map([...s, ...now]));
    if (more.length) {
      const first = !count.current;
      count.current += more.length;
      const next = (d: Desk): Desk => ({ ...d, name: d.name || cleanName(files[0].name.replace(/\.[^.]+$/, "")), pages: [...d.pages, ...more] });
      if (first) {
        work.open(next(desk));
        // On a phone the choice this job is about would be out of sight.
        if (job === "sign") setWriting(more[0].id);
        else if (START[job].tab !== "pages" && job !== "unlock" && window.innerWidth < 1024) setSheet(true);
      } else work.set(next);
    }
    setOpening(false);
  };
  // Scanned pages come one by one, faster than they are taken in.
  const count = useRef(0);
  const adding = useRef(add);
  useEffect(() => {
    count.current = desk.pages.length;
    adding.current = add;
  });
  const row = useRef<Promise<void>>(Promise.resolve());
  const scanned = (f: File) => {
    row.current = row.current.then(() => adding.current([f]));
  };
  const reopen = async () => {
    setOpening(true);
    setKept(false);
    const [files, last] = [await keptPhoto<KeptFiles>(FILES), await keptPhoto<Desk>(LAST)];
    const now = new Map<string, Source>();
    for (const f of files?.state ?? [])
      try {
        const got = await openOne(new File([f.file], f.name, { type: f.type }), f.id);
        if (got) now.set(f.id, got.source);
      } catch {
        /* the pages of a file that no longer opens are left out below */
      }
    if (last) {
      setSources(now);
      work.open(started({ ...last.state, pages: last.state.pages.filter((p) => !p.src || now.has(p.src)) }, job));
    }
    setOpening(false);
  };
  const first = useRef<() => void>(() => {});
  useEffect(() => {
    first.current = () => {
      setHere(true);
      const given = takeFiles();
      if (atHand) setSources(atHand.sources);
      if (given.length) (job === "scan" ? give : (f: File[]) => void add(f))(given);
      else if (!atHand) void keptPhoto<Desk>(LAST).then((k) => alive.current && setKept(!!k?.state.pages.length));
    };
  });
  useEffect(() => {
    alive.current = true;
    const id = window.setTimeout(() => first.current(), 0);
    return () => {
      alive.current = false;
      window.clearTimeout(id);
    };
  }, []);
  useEffect(() => {
    if (here && desk.pages.length) atHand = { desk, sources };
  }, [here, desk, sources]);
  // Kept on this device for a day. What was locked is not: its open copy should not lie about.
  const list = useMemo(() => [...sources.keys()].map(fileOf).filter((o) => !!o), [sources]);
  const keep = list.every((o) => !o.locked) && list.reduce((s, o) => s + o.file.size, 0) < KEEP_MOST;
  useEffect(() => {
    if (!list.length || !keep) return;
    void keepPhoto(FILES, { file: new Blob(), name: "", at: Date.now(), state: list.map((o) => ({ id: o.id, name: o.name, type: o.file.type, file: o.file })) satisfies KeptFiles });
  }, [list, keep]);
  useEffect(() => {
    if (!keep || !sources.size) return;
    const id = window.setTimeout(() => void keepPhoto(LAST, { file: new Blob(), name: desk.name, at: Date.now(), state: desk }), 600);
    return () => window.clearTimeout(id);
  }, [desk, keep, sources.size]);

  /* ---- changing */
  const set = (to: Partial<Desk>, tag?: string) => (setResult(null), work.set((d) => ({ ...d, ...to }), tag));
  const pages = (to: (p: Page[]) => Page[]) => (setResult(null), work.set((d) => ({ ...d, pages: to(d.pages) })));
  const change = (to: Partial<Out>) => (setResult(null), setOut((o) => ({ ...o, ...to })));
  // Pages that were stepped back over are no longer chosen.
  const picked = useMemo(() => new Set(desk.pages.filter((p) => chosen.has(p.id)).map((p) => p.id)), [desk.pages, chosen]);
  const drop = () => {
    const gone = picked.size;
    pages((p) => dropPages(p, picked));
    setChosen(new Set());
    toast(fill(T.pages.gone, { n: n(gone) }), 6000, { label: T.pages.undo, run: work.undo });
  };
  /** One place earlier or later, for those who don't drag. */
  const nudge = (by: -1 | 1) =>
    pages((p) => {
      const at = p.map((x, i) => (picked.has(x.id) ? i : -1)).filter((i) => i >= 0);
      return movePages(p, picked, by < 0 ? Math.max(0, at[0] - 1) : Math.min(p.length, at.at(-1)! + 2));
    });
  const items = (page: string, to: (i: Item[]) => Item[], tag?: string) => (setResult(null), work.set((d) => ({ ...d, pages: d.pages.map((p) => (p.id === page ? { ...p, items: to(p.items ?? []) } : p)) }), tag));
  const fresh = async () => {
    if (!(await confirmNow({ title: T.bar.fresh, text: T.bar.freshAsk, confirmLabel: T.bar.fresh, cancelLabel: T.bar.cancel, icon: <RotateCcw /> }, locale))) return;
    atHand = null;
    closeFiles();
    void forgetPhoto(LAST);
    void forgetPhoto(FILES);
    setSources(new Map());
    setChosen(new Set());
    setResult(null);
    setOut({ ...firstOut, ...START[job].out });
    work.open(started(emptyDesk(locale === "bn" ? "bn" : "en"), job));
  };
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (!(e.ctrlKey || e.metaKey) || !desk.pages.length || shots.length) return;
      const typing = (e.target as HTMLElement).matches?.("input:not([type=checkbox]):not([type=range]), textarea");
      const k = e.key.toLowerCase();
      const act = k === "s" ? () => void make(desk.pages) : typing ? null : k === "z" ? (e.shiftKey ? work.redo : work.undo) : k === "y" ? work.redo : k === "a" ? () => setChosen(new Set(desk.pages.map((p) => p.id))) : null;
      if (!act) return;
      e.preventDefault();
      act();
    };
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  /* ---- the file */
  const name = cleanName(desk.name);
  const make = async (which: Page[], also: Partial<Out> = {}) => {
    const o = { ...out, ...also };
    if (making !== null) return;
    if (!which.length) return toast(T.save.none);
    if (o.mode !== "images" && o.lock && o.word.length < 4) {
      setTab("file");
      setSheet(window.innerWidth < 1024);
      window.setTimeout(() => lock.current?.focus(), 80);
      return toast(T.file.lockShort);
    }
    const parts = o.mode === "split" ? splitPages(which, splitOf(o)) : [which];
    if (!parts) {
      setTab("file");
      setSheet(window.innerWidth < 1024);
      return toast(fill(T.file.rangesBad, { n: n(which.length) }));
    }
    setSheet(false);
    setResult(null);
    setMaking(0);
    const id = ++run.current;
    const on = () => id === run.current && alive.current;
    try {
      const files: { name: string; data: Uint8Array }[] = [];
      const sum: Result = { from: 0, to: 0, files: 0, over: false, photos: false };
      const pad = (i: number, all: number) => String(i + 1).padStart(String(all).length, "0");
      for (const [i, part] of parts.entries()) {
        const step = (from: number, to: number) => (p: number) => on() && setMaking((i + from + (to - from) * p) / parts.length);
        const heavy = o.mode === "images" || o.size !== "same";
        const built = await buildPdf(desk, part, { on, step: step(0, heavy ? 0.3 : 1) });
        sum.from += built.length;
        if (o.mode === "images") {
          const pics = await pagesAsImages(built, o.type, o.dpi, { on, step: step(0.3, 1) });
          for (const [j, b] of pics.entries()) files.push({ name: `${name}${pics.length > 1 ? `-${pad(j, pics.length)}` : ""}.${o.type}`, data: new Uint8Array(await b.arrayBuffer()) });
          continue;
        }
        let made: Lighter = { bytes: built, fits: true, photos: false };
        if (o.size !== "same") made = await lighter(built, o.size === "under" ? Math.max(20_000, o.mb * 1_000_000 - (o.lock ? 3000 : 0)) : null, o.flat, { on, step: step(0.3, 1) });
        sum.over ||= !made.fits;
        sum.photos ||= made.photos;
        const data = o.lock ? await lockPdf(made.bytes, o.word) : made.bytes;
        files.push({ name: `${name}${parts.length > 1 ? `-${pad(i, parts.length)}` : ""}.pdf`, data });
      }
      if (!on()) return;
      sum.files = files.length;
      sum.to = files.reduce((s, f) => s + f.data.length, 0);
      if (files.length === 1) saveFile(files[0].data as Uint8Array<ArrayBuffer>, files[0].name, o.mode === "images" ? (o.type === "jpg" ? "image/jpeg" : "image/png") : "application/pdf");
      else saveFile(zip(files), `${name}.zip`, "application/zip");
      setResult(sum);
    } catch (e) {
      if (on() && (e as Error).message !== "stopped") toast(T.save.fail);
    }
    if (on()) setMaking(null);
  };
  const stop = () => {
    run.current++;
    setMaking(null);
  };

  const scan = () => cam.current?.click();
  const take = () => (job === "scan" ? scan : () => pick.current?.click())();
  const input = <input ref={pick} type="file" multiple hidden data-pdf-pick accept={job === "images" && !desk.pages.length ? PHOTO_TYPES : PDF_TYPES} onChange={(e) => ((job === "scan" ? give : (f: File[]) => void add(f))([...(e.target.files ?? [])]), (e.target.value = ""))} />;
  const scanner = (
    <>
      <input ref={cam} type="file" hidden data-scan-pick accept="image/*" capture="environment" onChange={(e) => (give([...(e.target.files ?? [])]), (e.target.value = ""))} />
      {shots.length > 0 && <Scanner files={shots} count={desk.pages.length} onPage={scanned} onSkip={(bad) => (setShots((s) => s.slice(1)), bad && toast(fill(T.drop.bad, { name: bad })))} onAnother={scan} onClose={() => setShots([])} locale={locale} T={T} />}
    </>
  );
  const dropHere = { onDragOver: (e: React.DragEvent) => e.preventDefault(), onDrop: (e: React.DragEvent) => (e.preventDefault(), (job === "scan" ? give : (f: File[]) => void add(f))([...e.dataTransfer.files])) };
  const askWord = (
    <Overlay open={!!ask} onClose={() => ask?.answer(null)} side="center" title={T.ask.title} closeLabel={T.bar.close}>
      {ask && (
        <form className="flex flex-col gap-3 p-4" onSubmit={(e) => (e.preventDefault(), word && ask.answer(word))}>
          <p className="text-sm leading-relaxed">{fill(ask.why === "owner" ? T.ask.owner : T.ask.text, { name: ask.name })}</p>
          <input autoFocus type="password" autoComplete="off" data-ask-word aria-label={T.file.word} aria-invalid={ask.why === "wrong"} value={word} onChange={(e) => setWord(e.target.value)} className="h-12 w-full rounded-xl border border-border bg-background px-3 text-base outline-none focus:border-foreground/40 focus:ring-2 focus:ring-foreground/10" />
          {ask.why === "wrong" && <p role="alert" className="text-sm font-medium text-danger">{T.ask.wrong}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => ask.answer(null)} className={softBtn}>{T.ask.skip}</button>
            <button type="submit" disabled={!word} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 lg:h-10"><LockKeyhole className="size-4" /> {T.ask.open}</button>
          </div>
        </form>
      )}
    </Overlay>
  );

  if (!desk.pages.length || !here) {
    const title = job === "images" ? T.drop.titles.images : job === "unlock" ? T.drop.titles.unlock : job === "scan" ? T.drop.titles.scan : job === "sign" ? T.drop.titles.sign : T.drop.title;
    return (
      <div data-pdf-studio={job} {...dropHere}>
        {input}
        {askWord}
        {scanner}
        <div className="grid min-h-[56dvh] place-items-center rounded-3xl border-2 border-dashed border-foreground/20 bg-card p-6 text-center">
          {opening || (here && atHand) ? (
            <p role="status" className="flex items-center gap-2 font-semibold"><Loader2 className="size-5 animate-spin" /> {T.drop.opening}</p>
          ) : (
            <div className="flex max-w-sm flex-col items-center gap-3">
              <span className="grid size-16 place-items-center rounded-2xl bg-muted">{job === "images" ? <Images className="size-8 text-muted-foreground" /> : job === "scan" ? <Camera className="size-8 text-muted-foreground" /> : <FileText className="size-8 text-muted-foreground" />}</span>
              <h2 className="text-lg font-bold">{title}</h2>
              <p className="text-sm text-muted-foreground">{job === "scan" ? T.scan.text : T.drop.text} {T.drop.stay}</p>
              {bad && <p role="alert" className="text-sm font-medium text-danger">{bad}</p>}
              {job === "scan" && <button type="button" onClick={scan} className="mt-2 inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground lg:hidden"><Camera className="size-5" /> {T.scan.camera}</button>}
              <button type="button" onClick={() => pick.current?.click()} className={cn("inline-flex h-12 items-center gap-2 rounded-xl px-6 font-semibold", job === "scan" ? "border border-border hover:bg-muted lg:mt-2" : "mt-2 bg-primary text-primary-foreground hover:opacity-90")}><FilePlus className="size-5" /> {job === "scan" ? T.scan.gallery : T.drop.pick}</button>
              {kept && <button type="button" onClick={() => void reopen()} className={softBtn}>{T.drop.again}</button>}
            </div>
          )}
        </div>
      </div>
    );
  }

  const panel = (
    <>
      {tab === "pages" && <PagesPanel desk={desk} sources={sources} onDesk={set} onTurnAll={() => pages((p) => turnPages(p, new Set(p.map((x) => x.id)), 90))} onBlank={() => pages((p) => [...p, { id: pageId(), src: "", n: 0, turn: 0, ...A4 }])} onScan={scan} locale={locale} T={T} />}
      {tab === "write" && <WritePanel desk={desk} onWrite={() => (setSheet(false), setWriting((desk.pages.find((p) => picked.has(p.id)) ?? desk.pages[0]).id))} onNumbers={(to, tag) => work.set((d) => ({ ...d, numbers: { ...d.numbers, ...to } }), tag)} onStamp={(to, tag) => work.set((d) => ({ ...d, stamp: { ...d.stamp, ...to } }), tag)} locale={locale} T={T} />}
      {tab === "file" && <FilePanel desk={desk} o={out} set={change} lockRef={lock} locale={locale} T={T} />}
    </>
  );
  const tabs = (
    <div role="tablist" className="flex shrink-0 gap-1 border-b border-border p-2">
      {TABS.map((v) => <button key={v} type="button" role="tab" data-tab={v} aria-selected={tab === v} onClick={() => setTab(v)} className="h-11 flex-1 rounded-xl px-1 text-sm font-semibold text-muted-foreground transition hover:bg-muted aria-selected:bg-foreground aria-selected:text-background lg:h-9">{T.tabs[v]}</button>)}
    </div>
  );
  const save = T.save[out.mode];
  const percent = making === null ? "" : `${n(making * 100, 0)}%`;
  const acts = [
    [ArrowUp, T.pages.up, () => nudge(-1)],
    [ArrowDown, T.pages.down, () => nudge(1)],
    [RotateCcw, T.pages.left, () => pages((p) => turnPages(p, picked, 270))],
    [RotateCw, T.pages.right, () => pages((p) => turnPages(p, picked, 90))],
    [Copy, T.pages.copy, () => pages((p) => copyPages(p, picked))],
    [PenLine, T.put.title, () => setWriting(desk.pages.find((p) => picked.has(p.id))!.id)],
    [Trash2, T.pages.drop, drop],
  ] as const;

  return (
    <div data-pdf-studio={job} data-ready {...dropHere}>
      {input}
      {askWord}
      {scanner}
      {writing && desk.pages.some((p) => p.id === writing) && <PageWriter desk={desk} sources={sources} open={writing} onOpen={setWriting} onItems={items} onAllPages={(to) => pages(() => to)} onUndo={work.canUndo ? work.undo : null} onClose={() => setWriting(null)} locale={locale} T={T} />}
      <div className="mb-3 flex items-center gap-1 rounded-2xl bg-card p-1.5 shadow-soft lg:mb-4">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-2.5 focus-within:bg-muted hover:bg-muted">
          <FileText className="size-5 shrink-0 text-muted-foreground" />
          <span className="sr-only">{T.bar.name}</span>
          <input value={desk.name} maxLength={120} onChange={(e) => set({ name: e.target.value }, "name")} onBlur={() => !desk.name.trim() && set({ name: "document" })} className="w-full min-w-0 truncate bg-transparent text-base font-semibold outline-none lg:text-sm" />
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground" data-count={desk.pages.length}>{fill(T.bar.count, { n: n(desk.pages.length) })}</span>
        </label>
        <button type="button" className={iconBtn} disabled={!work.canUndo} onClick={work.undo} aria-label={T.bar.undo} title={`${T.bar.undo} (Ctrl+Z)`}><Undo2 className="size-5" /></button>
        <button type="button" className={iconBtn} disabled={!work.canRedo} onClick={work.redo} aria-label={T.bar.redo} title={`${T.bar.redo} (Ctrl+Y)`}><Redo2 className="size-5" /></button>
        <button type="button" className={cn(iconBtn, "max-sm:hidden")} onClick={() => void fresh()} aria-label={T.bar.fresh} title={T.bar.fresh}><X className="size-5" /></button>
        <button type="button" onClick={take} disabled={opening} className={cn(softBtn, "max-lg:hidden")}>{opening ? <Loader2 className="size-4 animate-spin" /> : <FilePlus className="size-4" />} {T.bar.add}</button>
        <button type="button" data-save onClick={making === null ? () => void make(desk.pages) : stop} className="ml-1 hidden h-10 min-w-36 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 lg:inline-flex">
          {making === null ? <><Download className="size-4" /> {save}</> : <><Loader2 className="size-4 animate-spin" /> {percent} · {T.save.stop}</>}
        </button>
      </div>
      {bad && <p role="alert" className="mb-3 flex items-center gap-2 rounded-2xl border border-danger/40 bg-card px-4 py-3 text-sm font-medium"><CircleAlert className="size-4 shrink-0 text-danger" /> {bad}</p>}
      {making !== null && <div role="progressbar" aria-label={T.save.working} aria-valuenow={Math.round(making * 100)} className="mb-3 h-1.5 overflow-hidden rounded-full bg-border"><span className="block h-full rounded-full bg-foreground transition-[width]" style={{ width: `${Math.max(3, making * 100)}%` }} /></div>}
      {result && (
        <div role="status" data-made={result.to} className="sticky top-[calc(var(--header-h)+0.5rem)] z-30 mb-3 border border-border flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3 text-sm shadow-soft">
          {result.over ? <CircleAlert className="size-5 shrink-0 text-danger" /> : <Check className="size-5 shrink-0 text-success" />}
          <p className="min-w-0 flex-1 basis-52 font-medium">
            {result.over ? fill(T.save.over, { max: n(out.mb), to: size(result.to) }) : result.files > 1 ? fill(T.save.parts, { n: n(result.files) }) : fill(T.save.done, { kb: size(result.to) })}
            {!result.over && out.mode !== "images" && out.size !== "same" && result.to < result.from && <span className="block font-normal text-muted-foreground">{fill(T.save.was, { from: size(result.from), to: size(result.to) })}</span>}
            {result.photos && <span className="block font-normal text-muted-foreground">{T.save.flatDone}</span>}
          </p>
          {result.over && !out.flat && <button type="button" onClick={() => (setOut((o) => ({ ...o, flat: true })), void make(desk.pages, { flat: true }))} className={softBtn}>{T.save.flat}</button>}
          <button type="button" className={iconBtn} onClick={() => setResult(null)} aria-label={T.bar.close}><X className="size-4" /></button>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-4">
        <section className="rounded-3xl bg-card p-2.5 shadow-soft sm:p-4">
          <div className="mb-2 flex min-h-11 items-center justify-between gap-2 px-1.5 text-sm">
            <span className="font-semibold tabular-nums" aria-live="polite">{picked.size ? fill(T.pages.chosen, { n: n(picked.size) }) : ""}</span>
            <button type="button" onClick={() => setChosen(picked.size === desk.pages.length ? new Set() : new Set(desk.pages.map((p) => p.id)))} className="h-11 rounded-xl px-3 font-medium text-muted-foreground hover:bg-muted hover:text-foreground lg:h-9">{picked.size === desk.pages.length ? T.pages.none : T.pages.all}</button>
          </div>
          <PageGrid desk={desk} sources={sources} chosen={picked} onChoose={setChosen} onMove={(ids, to) => pages((p) => movePages(p, ids, to))} onDrop={drop} locale={locale} T={T} />
          {picked.size > 0 && (
            <div data-chosen={picked.size} role="toolbar" aria-label={fill(T.pages.chosen, { n: n(picked.size) })} className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 mx-auto mt-3 flex w-fit max-w-full items-center rounded-2xl border border-border bg-card p-1 shadow-float lg:bottom-4">
              {acts.map(([Icon, label, act]) => <button key={label} type="button" onClick={act} aria-label={label} title={label} className={cn(iconBtn, "max-[400px]:size-10 lg:size-10", label === T.pages.drop && "hover:text-danger")}><Icon className="size-5" /></button>)}
              <button type="button" onClick={() => void make(desk.pages.filter((p) => picked.has(p.id)), { mode: out.mode === "split" ? "one" : out.mode })} aria-label={T.pages.only} title={T.pages.only} className="ml-1 inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-muted lg:h-10"><Download className="size-5" /> <span className="max-sm:sr-only">{T.pages.only}</span></button>
            </div>
          )}
        </section>
        <aside className="hidden lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:flex lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:flex-col lg:rounded-3xl lg:bg-card lg:shadow-soft">
          {tabs}
          <div className="min-h-0 overflow-y-auto overscroll-contain p-4">{!sheet && panel}</div>
        </aside>
      </div>

      <Overlay open={sheet} onClose={() => setSheet(false)} side="bottom" title={T.bar.settings} closeLabel={T.bar.close} hideFrom="lg" footer={<button type="button" data-save onClick={() => void make(desk.pages)} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground"><Download className="size-5" /> {save}</button>}>
        {tabs}
        <div className="p-4">{panel}</div>
      </Overlay>
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] lg:hidden" />
      <nav data-studio-bar aria-label={T.bar.settings} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <button type="button" onClick={take} disabled={opening} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground active:bg-foreground/[0.07]">{opening ? <Loader2 className="size-5 animate-spin" /> : job === "scan" ? <Camera className="size-5" /> : <FilePlus className="size-5" />} {T.bar.add}</button>
        <button type="button" data-settings onClick={() => setSheet(true)} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground active:bg-foreground/[0.07]"><SlidersHorizontal className="size-5" /> {T.bar.settings}</button>
        <button type="button" data-save onClick={making === null ? () => void make(desk.pages) : stop} className="flex h-15 flex-col items-center justify-center gap-0.5 bg-primary text-xs font-semibold text-primary-foreground">{making === null ? <><Download className="size-5" /> {save}</> : <><Loader2 className="size-5 animate-spin" /> {percent} · {T.save.stop}</>}</button>
      </nav>
    </div>
  );
}
