"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { ArrowLeft, Check, CloudDownload, CloudCheck, CloudOff, Download, Files, History, Info, Keyboard, LayoutGrid, Lightbulb, Loader2, MessageCircleQuestion, Minus, MoreVertical, PackageOpen, Pencil, Play, Plus, Search, Settings2, Share2, Square, Undo2, Wand2, X } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { openSathi } from "@/components/help/open-sathi";
import Link from "@/components/ui/link";
import { useScrollLock } from "@/lib/browser/scroll-lock";
import { saveFile, zip } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { StudioText } from "@/lib/i18n/ict-studio";
import { INPUT, langOf, type PFile, type ProjectKind } from "@/lib/ict/studio";
import { tidy } from "@/lib/ict/tidy";
import { linkedFiles } from "@/lib/ict/web-page";
import { isOffline, offlineSupported, removeOffline, saveOffline } from "@/lib/offline";
import { cn } from "@/lib/utils";

import { CodeEditor, KEYS, useSiteDark, type EditorHandle, type Mark } from "../code-editor";
import { readPrefs, writePrefs, type EditorPrefs } from "../editor-prefs";
import { useFreeScreen, useLook, useWide } from "./look";
import { ShareProject } from "./share";
import { SidePanel, type SideTab } from "./side";
import { Splitter } from "./splitter";
import { LAST, type ProjectStore } from "./use-project";

/** What a language's room gives the frame: its output side and how it runs. */
export type Room = {
  tabs: { id: string; label: string; dot?: boolean }[];
  tab: string;
  setTab: (id: string) => void;
  /** The open tab's content; `goTo` shows a line of a file in the editor. */
  view: (ctl: { goTo: (line: number, file?: string) => void }) => ReactNode;
  run: () => void;
  stop?: () => void;
  busy: boolean;
  marks?: Mark[];
  /** What it said last, for Disha. */
  said?: { output: string; wrong: boolean };
  /** Its tab to show on a phone after "run". */
  after: string;
  /** More for the files panel (a table from a CSV). */
  files?: ReactNode;
};

const RUNTIME: Record<ProjectKind, string[]> = {
  c: ["/vendor/ict/cc-worker.js", "/vendor/ict/cc.wasm", "/vendor/ict/c-worker.js", "/code-samples/c.txt"],
  python: ["/vendor/ict/py-worker.js", "/vendor/pyodide/pyodide.js", "/vendor/pyodide/pyodide.asm.js", "/vendor/pyodide/pyodide.asm.wasm", "/vendor/pyodide/python_stdlib.zip", "/vendor/pyodide/pyodide-lock.json", "/code-samples/python.txt"],
  sql: ["/vendor/ict/sql-worker.js", "/vendor/sqljs/sql-wasm.js", "/vendor/sqljs/sql-wasm.wasm", "/code-samples/sql.txt"],
  js: ["/code-samples/js.txt"],
  web: ["/code-samples/web.txt"],
};

const icon = "grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-35";
const row = "flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold hover:bg-muted disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/**
 * The studio's one frame, the same for every language: a bar on top, files and samples at the left, the code in the middle and
 * what comes of it at the right or below; on a phone one part at a time with the symbols and "run" above the keyboard.
 */
export function StudioFrame({ locale, L, T, S, room, editor }: { locale: Locale; L: IctLabels; T: StudioText; S: ProjectStore; room: Room; editor: { current: EditorHandle | null } }) {
  const wide = useWide();
  const [look, setLook] = useLook();
  const [prefs, setPrefs] = useState<EditorPrefs>(readPrefs);
  const siteDark = useSiteDark();
  const dark = siteDark || prefs.dark;
  const free = useFreeScreen(!wide);
  /** On a phone: the code or the output side; and the files panel over both. */
  const [view, setView] = useState<"code" | "out">("code");
  const [sheet, setSheet] = useState(false);
  const [menu, setMenu] = useState<"more" | "look" | null>(null);
  const [naming, setNaming] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [pos, setPos] = useState({ line: 1, col: 1, lines: 1, selected: 0 });
  const [kept, setKept] = useState<"no" | "busy" | "yes" | "never">("no");
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useScrollLock(true);

  const file = S.file;
  const lang = file ? langOf(S.kind, file.name) : "c";
  const setPref = (p: Partial<EditorPrefs>) => setPrefs((x) => writePrefs({ ...x, ...p }));

  // Each file opened keeps its editor, with its own undo and cursor.
  const [seen, setSeen] = useState<string[]>([S.active]);
  if (S.active && !seen.includes(S.active)) setSeen([...seen, S.active]);

  const run = useCallback(() => {
    void S.keep("run");
    setMenu(null);
    setView("out");
    room.setTab(room.after);
    room.run();
  }, [S, room]);
  const goTo = (line: number, name?: string) => {
    const f = name ? S.shown.find((x) => x.name === name) : null;
    if (f) S.setActive(f.name);
    setView("code");
    // Line 0: just back to where the cursor was.
    window.setTimeout(() => (line ? editor.current?.goTo(line) : editor.current?.focus()), 60);
  };
  const tidyNow = () => {
    if (!file) return;
    const t = tidy(file.code, lang);
    if (t === file.code) return toast(T.tidyNothing);
    editor.current?.rewrite(t);
    toast(T.tidied, undefined, { label: T.undo, run: () => editor.current?.undo() });
  };

  // Where the learner is, for "pick up where you were".
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(LAST, JSON.stringify({ id: S.id, file: S.active, line: pos.line }));
      } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [S.id, S.active, pos.line]);
  const back = S.firstLine;
  useEffect(() => {
    if (back < 2) return;
    const t = setTimeout(() => editor.current?.goTo(back), 900);
    return () => clearTimeout(t);
  }, [back, editor]);

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") (e.preventDefault(), S.save());
      else if (e.shiftKey && e.altKey && e.code === "KeyF") (e.preventDefault(), tidyNow());
      else if (mod && e.key === "Enter" && !e.defaultPrevented) (e.preventDefault(), run());
      else if (e.key === "Escape") (setMenu(null), setSheet(false));
    };
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, []);

  useEffect(() => {
    if (!offlineSupported()) return void queueMicrotask(() => setKept("never"));
    isOffline(location.pathname).then((on) => on && setKept("yes"), () => {});
  }, []);
  const offline = async () => {
    const was = kept;
    setKept("busy");
    try {
      if (was === "yes") await removeOffline(location.pathname);
      else await saveOffline(`${S.title} · ${T.title}`, RUNTIME[S.kind]);
      setKept(was === "yes" ? "no" : "yes");
      toast(was === "yes" ? T.offlineOff : T.offlineDone, 4000);
    } catch {
      setKept(was);
      toast(T.failed, 4000);
    }
  };
  const allFiles = (): PFile[] => {
    const input = S.files.filter((f) => f.name === INPUT && f.code);
    return [...(S.kind === "web" ? linkedFiles(S.shown) : S.shown), ...input];
  };
  const disha = (mode: "code" | "mistake") => {
    setMenu(null);
    openSathi({ draft: true, mode, code: file?.code ?? "", lang: S.kind === "web" ? lang : S.kind, output: room.said?.output ?? "" });
  };

  const openSide = (t: SideTab) => setLook({ open: look.open === t ? null : t });
  const side: [SideTab, string, ReactNode][] = [
    ["files", T.files, <Files key="f" />],
    ["samples", T.samples, <LayoutGrid key="s" />],
    ["versions", T.versions, <History key="v" />],
    ["about", T.about, <Info key="a" />],
  ];
  const sideTab = (look.open ?? "files") as SideTab;
  const panel = (
    <SidePanel
      tab={sideTab}
      locale={locale}
      T={T}
      S={S}
      extra={room.files}
      onDone={() => {
        setSheet(false);
        setView("code");
      }}
    />
  );

  const State = { saved: Check, saving: Loader2, dirty: Pencil, error: CloudOff, offline: CloudOff }[S.state];
  const runButton = (className?: string) => (
    <button type="button" onClick={room.busy && room.stop ? room.stop : run} title="Ctrl + Enter" className={cn("inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold text-[#fff] transition active:scale-95", room.busy && room.stop ? "bg-rose-600" : "bg-emerald-600 hover:bg-emerald-700", className)}>
      {room.busy && room.stop ? <Square className="size-3.5 fill-current" /> : <Play className="size-4 fill-current" />} {room.busy && room.stop ? T.stop : T.run}
    </button>
  );

  const editors = (
    <div className="relative min-h-0 flex-1 bg-ide">
      {seen.map((name) => {
        const f = S.shown.find((x) => x.name === name);
        if (!f) return null;
        const on = name === S.active;
        return (
          <div key={`${S.gen}-${name}`} hidden={!on} className="absolute inset-0">
            <CodeEditor
              value={f.code}
              onChange={(v) => S.setCode(name, v)}
              lang={langOf(S.kind, name)}
              label={name}
              minHeight={0}
              fill
              keys={false}
              dark={dark}
              fontSize={prefs.size}
              wrap={prefs.wrap}
              onRun={run}
              onCursor={on ? setPos : undefined}
              handleRef={on ? editor : undefined}
              marks={on ? room.marks : undefined}
              className="rounded-none border-0"
            />
          </div>
        );
      })}
    </div>
  );
  const fileTabs = (
    <div role="tablist" aria-label={T.files} className="nd-scroll-thin flex h-10 min-w-0 shrink-0 items-stretch overflow-x-auto border-b border-border bg-ide-bar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {S.shown.map((f) => (
        <button key={f.name} type="button" role="tab" aria-selected={f.name === S.active} onClick={() => (S.setActive(f.name), setView("code"))} className={cn("shrink-0 border-b-2 px-3.5 font-mono text-[13px] transition", f.name === S.active ? "border-sky-500 bg-ide font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
          {f.name}
        </button>
      ))}
    </div>
  );
  const outTabs = (
    <div role="tablist" aria-label={L.output} className="flex h-10 min-w-0 flex-1 items-stretch overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {!wide && (
        <button type="button" role="tab" aria-selected={view === "code"} onClick={() => setView("code")} className={cn("shrink-0 border-b-2 px-3.5 text-[13px] font-semibold", view === "code" ? "border-sky-500 text-foreground" : "border-transparent text-muted-foreground")}>
          {T.code}
        </button>
      )}
      {room.tabs.map((t) => {
        const on = room.tab === t.id && (wide || view === "out");
        return (
          <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => (room.setTab(t.id), setView("out"))} className={cn("shrink-0 whitespace-nowrap border-b-2 px-3 text-[13px] font-semibold transition", on ? "border-sky-500 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {t.label}
            {t.dot && <span className="ml-1 inline-block size-1.5 rounded-full bg-amber-500 align-middle" />}
          </button>
        );
      })}
    </div>
  );
  const output = <div className="nd-scroll-thin relative min-h-0 flex-1 overflow-y-auto overscroll-contain bg-ide text-foreground">{room.view({ goTo })}</div>;

  const moveOut = (by: number) => {
    const b = body.current?.getBoundingClientRect();
    if (!b) return;
    if (look.below) setLook({ low: Math.min(75, Math.max(15, look.low - (by / b.height) * 100)) });
    else setLook({ out: Math.min(70, Math.max(22, look.out - (by / b.width) * 100)) });
  };

  const lookMenu = (
    <div className="flex flex-col gap-3 p-1 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{T.size}</span>
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => setPref({ size: Math.max(11, prefs.size - 1) })} className="grid size-9 place-items-center rounded-lg bg-muted" aria-label={T.smaller}>
            <Minus className="size-4" />
          </button>
          <span className="w-8 text-center font-mono tabular-nums">{prefs.size}</span>
          <button type="button" onClick={() => setPref({ size: Math.min(26, prefs.size + 1) })} className="grid size-9 place-items-center rounded-lg bg-muted" aria-label={T.bigger}>
            <Plus className="size-4" />
          </button>
        </span>
      </div>
      <label className="flex min-h-9 cursor-pointer items-center justify-between gap-2 font-semibold">
        {T.wrap} <input type="checkbox" checked={prefs.wrap} onChange={(e) => setPref({ wrap: e.target.checked })} className="size-4 accent-foreground" />
      </label>
      {!siteDark && (
        <label className="flex min-h-9 cursor-pointer items-center justify-between gap-2 font-semibold">
          {T.dark} <input type="checkbox" checked={prefs.dark} onChange={(e) => setPref({ dark: e.target.checked })} className="size-4 accent-foreground" />
        </label>
      )}
      {wide && (
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">{T.place}</span>
          <span className="flex gap-1 rounded-xl bg-muted p-1" role="group" aria-label={T.place}>
            {([false, true] as const).map((b) => (
              <button key={String(b)} type="button" aria-pressed={look.below === b} onClick={() => setLook({ below: b })} className={cn("h-8 rounded-lg px-3 text-xs font-semibold", look.below === b && "bg-card shadow-sm")}>
                {b ? T.below : T.right}
              </button>
            ))}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div ref={box} data-studio={S.kind} className={cn("fixed inset-x-0 top-0 z-[44] flex h-dvh flex-col bg-background text-foreground", dark ? "dark" : "ide-light")} style={free ? { height: free.height, top: free.top } : undefined}>
      {sharing && <ShareProject locale={locale} id={S.id} title={S.title} save={S.save} onClose={() => setSharing(false)} />}
      <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border bg-card px-2 lg:gap-1.5">
        <Link href={`/${locale}/ict/code`} aria-label={T.back} title={T.back} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-foreground/[0.07] text-sm font-semibold transition hover:bg-foreground/[0.12] max-lg:size-9 max-lg:justify-center lg:pl-3 lg:pr-4">
          <ArrowLeft className="size-4" /> <span className="max-lg:sr-only">{T.back}</span>
        </Link>
        {naming ? (
          <form
            className="flex min-w-0 flex-1 lg:max-w-sm"
            onSubmit={(e) => {
              e.preventDefault();
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <input autoFocus defaultValue={S.title} maxLength={80} aria-label={T.name} onFocus={(e) => e.target.select()} onBlur={(e) => (S.setTitle(e.target.value), setNaming(false))} onKeyDown={(e) => e.key === "Escape" && setNaming(false)} className="h-9 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-sm font-semibold outline-none" />
          </form>
        ) : (
          <button type="button" onClick={() => setNaming(true)} title={T.rename} className="ml-1 min-w-0 rounded-lg px-1.5 py-1 text-left hover:bg-muted">
            <span className="block truncate text-sm font-bold leading-tight">{S.title}</span>
            <span aria-live="polite" className={cn("flex items-center gap-1 text-[11px] leading-tight text-muted-foreground", (S.state === "error" || S.state === "offline") && "text-danger")}>
              <State className={cn("size-3 shrink-0", S.state === "saving" && "animate-spin")} /> <span className="truncate">{T[S.state]}</span>
            </span>
          </button>
        )}
        <span className="flex-1" />
        <div className="hidden items-center lg:flex">
          <button type="button" className={icon} onClick={() => editor.current?.undo()} aria-label={T.undo} title={`${T.undo} (Ctrl + Z)`}>
            <Undo2 className="size-4" />
          </button>
          <button type="button" className={icon} onClick={() => editor.current?.redo()} aria-label={T.redo} title={`${T.redo} (Ctrl + Y)`}>
            <Undo2 className="size-4 -scale-x-100" />
          </button>
          <button type="button" className={icon} onClick={() => editor.current?.find()} aria-label={T.find} title={`${T.find} (Ctrl + F)`}>
            <Search className="size-4" />
          </button>
          <button type="button" className={icon} onClick={tidyNow} aria-label={T.tidy} title={`${T.tidy} (Shift + Alt + F)`}>
            <Wand2 className="size-4" />
          </button>
          <span className="relative">
            <button type="button" className={icon} onClick={() => setMenu(menu === "look" ? null : "look")} aria-expanded={menu === "look"} aria-label={T.settings} title={T.settings}>
              <Settings2 className="size-4" />
            </button>
            {menu === "look" && <Pop label={T.settings} onClose={() => setMenu(null)}>{lookMenu}</Pop>}
          </span>
        </div>
        {!wide && (
          <button type="button" className={icon} onClick={() => setSheet(true)} aria-label={T.files} title={T.files}>
            <Files className="size-[18px]" />
          </button>
        )}
        <span className="relative">
          <button type="button" className={icon} onClick={() => setMenu(menu === "more" ? null : "more")} aria-expanded={menu === "more"} aria-label={T.menu} title={T.menu}>
            <MoreVertical className="size-[18px]" />
          </button>
          {menu === "more" && (
            <Pop label={T.menu} onClose={() => setMenu(null)}>
              <div className="flex flex-col">
                <button type="button" className={row} onClick={() => disha("code")}>
                  <MessageCircleQuestion /> {T.explain}
                </button>
                <button type="button" className={row} onClick={() => disha("mistake")}>
                  <Lightbulb /> {T.mistake}
                </button>
                <p className="px-3 pb-1.5 text-xs text-muted-foreground">{T.dishaNote}</p>
                {!wide && (
                  <>
                    <button type="button" className={row} onClick={() => (setMenu(null), setView("code"), editor.current?.find())}>
                      <Search /> {T.find}
                    </button>
                    <button type="button" className={row} onClick={() => (setMenu(null), setView("code"), tidyNow())}>
                      <Wand2 /> {T.tidy}
                    </button>
                  </>
                )}
                <button type="button" className={row} onClick={() => (setMenu(null), setSharing(true))}>
                  <Share2 /> {T.share}
                </button>
                <button type="button" className={row} disabled={!file} onClick={() => file && (setMenu(null), saveFile(file.code, file.name, "text/plain"))}>
                  <Download /> {T.download}
                </button>
                <button type="button" className={row} onClick={() => (setMenu(null), saveFile(zip(allFiles().map((f) => ({ name: f.name, data: f.code }))), `${S.title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "project"}.zip`, "application/zip"))}>
                  <PackageOpen /> {T.zip}
                </button>
                {kept !== "never" && (
                  <button type="button" className={row} disabled={kept === "busy"} onClick={() => void offline()}>
                    {kept === "busy" ? <Loader2 className="animate-spin" /> : kept === "yes" ? <CloudCheck /> : <CloudDownload />} {kept === "busy" ? T.keepingOffline : kept === "yes" ? T.offlineOn : T.keepOffline}
                  </button>
                )}
                {!wide && <div className="mt-1 border-t border-border px-2 pb-1 pt-3">{lookMenu}</div>}
                {wide && (
                  <details className="mt-1 border-t border-border pt-1">
                    <summary className={cn(row, "cursor-pointer list-none")}>
                      <Keyboard /> {T.shortcuts}
                    </summary>
                    <ul className="flex flex-col gap-1.5 px-3 pb-2 text-sm">
                      {T.keys.map(([k, v]) => (
                        <li key={k} className="flex items-center justify-between gap-2">
                          <span>{v}</span>
                          <kbd className="whitespace-nowrap rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">{k}</kbd>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </Pop>
          )}
        </span>
        {wide && runButton("h-9")}
      </header>

      {wide ? (
        <div className="flex min-h-0 flex-1">
          <nav aria-label={T.menu} className="flex w-16 shrink-0 flex-col gap-1 border-r border-border bg-card p-1.5">
            {side.map(([id, label, ic]) => (
              <button key={id} type="button" aria-pressed={look.open === id} onClick={() => openSide(id)} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-center text-[11px] font-semibold leading-tight transition [&_svg]:size-[18px]", look.open === id ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60")}>
                {ic} {label}
              </button>
            ))}
          </nav>
          {look.open && (
            <>
              <aside style={{ width: look.side }} className="nd-scroll-thin min-h-0 shrink-0 overflow-y-auto bg-card">
                {panel}
              </aside>
              <Splitter label={T.files} onMove={(by) => setLook({ side: Math.min(480, Math.max(200, look.side + by)) })} />
            </>
          )}
          <div ref={body} className={cn("flex min-w-0 flex-1", look.below && "flex-col")}>
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {fileTabs}
              {editors}
              <p className="flex h-6 shrink-0 items-center gap-3 border-t border-border bg-ide-bar px-3 font-mono text-[11px] text-muted-foreground">
                <span>{L.ide.lineCol.replace("{l}", String(pos.line)).replace("{c}", String(pos.col))}</span>
                <span>{L.ide.lines.replace("{n}", String((file?.code ?? "").split("\n").length))}</span>
                {pos.selected > 0 && <span>({pos.selected})</span>}
                <span className="ml-auto">{T.kinds[S.kind]}</span>
              </p>
            </div>
            <Splitter label={L.output} flat={look.below} onMove={moveOut} />
            <section aria-label={L.output} style={look.below ? { height: `${look.low}%` } : { width: `${look.out}%` }} className="flex min-h-0 min-w-0 shrink-0 flex-col">
              <div className="flex shrink-0 border-b border-border bg-ide-bar">{outTabs}</div>
              {output}
            </section>
          </div>
        </div>
      ) : (
        <>
          <div className="flex shrink-0 border-b border-border bg-card">{outTabs}</div>
          {view === "code" && S.shown.length > 1 && fileTabs}
          <div className={cn("flex min-h-0 flex-1 flex-col", view !== "code" && "hidden")}>{editors}</div>
          {view === "out" && output}
          <div className="flex h-[3.25rem] shrink-0 items-center gap-1.5 border-t border-border bg-card px-1.5" style={{ marginBottom: free && typeof window !== "undefined" && free.height < window.innerHeight - 80 ? 0 : "env(safe-area-inset-bottom)" }}>
            {view === "code" ? (
              <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Symbols">
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.current?.undo()} aria-label={T.undo} className={SYMBOL}>
                  <Undo2 className="size-4" />
                </button>
                {(KEYS[lang] ?? []).map((k) => (
                  <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.current?.insert(k === "⇥" ? "    " : k)} aria-label={k === "⇥" ? "Tab" : k} className={SYMBOL}>
                    {k}
                  </button>
                ))}
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.current?.redo()} aria-label={T.redo} className={SYMBOL}>
                  <Undo2 className="size-4 -scale-x-100" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setView("code")} className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-muted text-sm font-semibold">
                <ArrowLeft className="size-4" /> {T.code}
              </button>
            )}
            {runButton()}
          </div>
        </>
      )}

      {!wide && sheet && (
        <div role="dialog" aria-modal aria-label={T.files} className="absolute inset-0 z-20 flex flex-col bg-card">
          <div className="flex h-12 shrink-0 items-center border-b border-border pl-1 pr-2">
            <div role="tablist" className="flex h-full min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {side.map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={sideTab === id} onClick={() => setLook({ open: id })} className={cn("shrink-0 whitespace-nowrap border-b-2 px-3 text-sm font-semibold", sideTab === id ? "border-sky-500" : "border-transparent text-muted-foreground")}>
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className={icon} onClick={() => setSheet(false)} aria-label={T.close}>
              <X className="size-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{panel}</div>
        </div>
      )}
    </div>
  );
}
const SYMBOL = "grid h-10 min-w-10 shrink-0 place-items-center rounded-lg bg-muted px-2.5 font-mono text-[15px] active:scale-95";

function Pop({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  return (
    <>
      <button type="button" aria-hidden tabIndex={-1} onClick={onClose} className="fixed inset-0 z-30 cursor-default" />
      <div role="dialog" aria-label={label} className="animate-menu-in nd-scroll-thin absolute right-0 top-11 z-40 max-h-[calc(100dvh-5rem)] w-72 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border border-border bg-card p-2 shadow-xl">
        {children}
      </div>
    </>
  );
}
