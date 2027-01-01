"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Maximize2, Monitor, MousePointerClick, Smartphone, Tablet, X } from "@/components/icons";
import { chip } from "@/components/ict/labs/shared";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { StudioText } from "@/lib/i18n/ict-studio";
import { HTML_PIECES, readHtml } from "@/lib/ict/html-tools";
import { langOf, mainFile } from "@/lib/ict/studio";
import { findPageKnobs, turn } from "@/lib/ict/tune";
import { composePage, pageOf } from "@/lib/ict/web-page";
import { cn } from "@/lib/utils";

import type { EditorHandle } from "../code-editor";
import { KnobPanel } from "../knobs";
import { noteActivity } from "../runner";
import { StudioFrame } from "./frame";
import type { ProjectStore } from "./use-project";

const WIDTH = { phone: 375, tablet: 768, computer: 1280 } as const;
type Device = keyof typeof WIDTH;

/** HTML, CSS and JavaScript: the page live in a sandbox of its own, its console, tags to put in, values to turn, and the tree with its mistakes. */
export function WebRoom({ locale, L, T, S }: { locale: Locale; L: IctLabels; T: StudioText; S: ProjectStore }) {
  const editor = useRef<EditorHandle | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const hold = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState("preview");
  const [live, setLive] = useState(true);
  const [device, setDevice] = useState<Device>("phone");
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [full, setFull] = useState(false);
  const [inspect, setInspect] = useState(false);
  const [picked, setPicked] = useState("");
  const [logs, setLogs] = useState<{ t: string; a: string }[]>([]);
  const [group, setGroup] = useState(0);
  const start = mainFile("web", S.files);
  // A page open in the editor is the one shown; a style or script file shows the last page.
  const open = S.file && langOf("web", S.file.name) === "html" ? S.file.name : null;
  const [page, setPage] = useState(open ?? start);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) setPage(open);
  }
  const shown = S.shown.some((f) => f.name === page) ? page : start;
  const made = useMemo(() => composePage(S.shown, shown), [S.shown, shown]);
  const [doc, setDoc] = useState(made);
  const [turnNo, setTurnNo] = useState(0);
  const show = () => {
    setLogs([]);
    setDoc(made);
    setTurnNo((n) => n + 1);
  };
  useEffect(() => {
    if (!live || doc === made) return;
    const t = setTimeout(() => {
      setLogs([]);
      setDoc(made);
    }, 350);
    return () => clearTimeout(t);
  }, [made, live, doc]);

  const files = S.shown;
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || !e.data?.ndWeb) return;
      const t = String(e.data.t);
      const a = String(e.data.a ?? "").slice(0, 4000);
      if (t === "inspect") return setPicked(a);
      if (t === "go") {
        const to = pageOf(files, a);
        if (to) return setPage(to);
        return setLogs((l) => [...l.slice(-99), { t: "info", a: T.elsewhere.replace("{href}", a) }]);
      }
      setLogs((l) => [...l.slice(-99), { t, a: t === "form" ? T.formSent.replace("{v}", a || "—") : a }]);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [files, T]);
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ ndInspect: inspect }, "*");
  }, [inspect, doc]);

  useEffect(() => {
    const el = hold.current;
    if (!el) return;
    const o = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    o.observe(el);
    return () => o.disconnect();
  }, [tab, full]);

  const code = S.file?.code ?? "";
  const kind = S.file ? langOf("web", S.file.name) : "html";
  const pageCode = S.shown.find((f) => f.name === shown)?.code ?? "";
  const tree = useMemo(() => readHtml(pageCode), [pageCode]);
  const knobs = useMemo(() => (kind === "javascript" ? [] : findPageKnobs(code, kind === "css" ? "css" : "html")), [code, kind]);
  const wrong = logs.filter((l) => l.t === "error").length;
  const n = (x: number) => formatNumber(x, locale);

  const scale = room.w ? Math.min(1, room.w / WIDTH[device]) : 1;
  const tool = (on: boolean) => cn("grid size-9 shrink-0 place-items-center rounded-xl", on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted");
  const preview = (
    <div className={cn("flex h-full min-h-0 flex-col bg-muted/50", full && "fixed inset-0 z-[46] bg-background")}>
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-border px-2">
        {(
          [
            ["phone", Smartphone, T.phone],
            ["tablet", Tablet, T.tablet],
            ["computer", Monitor, T.computer],
          ] as const
        ).map(([k, I, l]) => (
          <button key={k} type="button" aria-pressed={device === k} aria-label={l} title={l} onClick={() => setDevice(k)} className={tool(device === k)}>
            <I className="size-4" />
          </button>
        ))}
        <span className="min-w-0 flex-1 truncate px-1 text-center font-mono text-xs text-muted-foreground">{shown}</span>
        <button type="button" aria-pressed={inspect} aria-label={T.inspect} title={T.inspect} onClick={() => setInspect((x) => !x)} className={tool(inspect)}>
          <MousePointerClick className="size-4" />
        </button>
        <button type="button" aria-label={full ? T.close : T.newTab} title={full ? T.close : T.newTab} onClick={() => setFull((x) => !x)} className={tool(false)}>
          {full ? <X className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
      </div>
      {inspect && <p className="shrink-0 border-b border-border px-3 py-1.5 font-mono text-xs">{picked || <span className="font-sans">{T.inspectHint}</span>}</p>}
      <div ref={hold} className="relative min-h-0 flex-1 overflow-hidden">
        {/* The learner's page: scripts run, but it has no origin, so the site's cookies, storage and addresses are out of its reach. */}
        <iframe
          key={turnNo}
          ref={frame}
          title={T.preview}
          srcDoc={doc}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          onLoad={() => inspect && frame.current?.contentWindow?.postMessage({ ndInspect: true }, "*")}
          className="absolute top-0 origin-top-left bg-white shadow-soft"
          style={{ width: WIDTH[device], height: room.h / scale, transform: `scale(${scale})`, left: Math.max(0, (room.w - WIDTH[device] * scale) / 2) }}
        />
      </div>
    </div>
  );

  return (
    <StudioFrame
      locale={locale}
      L={L}
      T={T}
      S={S}
      editor={editor}
      room={{
        tabs: [
          { id: "preview", label: T.preview },
          { id: "console", label: `${T.console}${logs.length ? ` · ${n(logs.length)}` : ""}`, dot: wrong > 0 },
          { id: "tags", label: T.tags },
          { id: "tune", label: T.tune },
          { id: "tree", label: `${T.tree}${tree.faults.length ? ` · ${n(tree.faults.length)}` : ""}`, dot: tree.faults.length > 0 },
        ],
        tab,
        setTab,
        after: "preview",
        busy: false,
        run: () => (show(), noteActivity("run")),
        marks: kind === "html" && tab === "tree" && S.active === shown ? tree.faults.map((f) => ({ line: f.line, col: 1, len: 0, text: f.text })) : undefined,
        said: { output: logs.map((l) => l.a).join("\n"), wrong: wrong > 0 },
        view: ({ goTo }) => (
          <>
            <div hidden={tab !== "preview"} className="h-full">
              {preview}
            </div>
            {tab === "console" && (
              <pre className="whitespace-pre-wrap break-words p-3 font-mono text-[13px] leading-relaxed">
                {!logs.length && <span className="font-sans text-muted-foreground">{T.consoleEmpty}</span>}
                {logs.map((l, i) => (
                  <span key={i} className={cn("block border-b border-border/60 py-1", l.t === "error" ? "text-danger" : l.t === "warn" ? "text-amber-600 dark:text-amber-300" : l.t === "log" ? "" : "text-sky-700 dark:text-sky-300")}>
                    {l.t === "alert" ? `alert: ${l.a}` : l.a}
                  </span>
                ))}
              </pre>
            )}
            {tab === "tags" && (
              <div className="flex flex-col gap-3 p-3">
                <div className="flex flex-wrap gap-1.5">
                  {HTML_PIECES.map((g, i) => (
                    <button key={g.group} type="button" onClick={() => setGroup(i)} aria-pressed={group === i} className={chip(group === i)}>
                      {g.group}
                    </button>
                  ))}
                </div>
                <ul className="flex flex-col gap-1.5">
                  {HTML_PIECES[group].items.map(([l, piece]) => (
                    <li key={l}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          if (kind !== "html") return S.setActive(shown);
                          goTo(0);
                          window.setTimeout(() => editor.current?.insert(piece), 90);
                        }}
                        className="flex w-full flex-col gap-0.5 rounded-xl border border-border px-3 py-2 text-left hover:bg-muted/60"
                      >
                        <span className="text-sm font-semibold">{l}</span>
                        <span className="w-full truncate font-mono text-xs text-muted-foreground">{piece.replace(/\s+/g, " ")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">{T.tagsNote}</p>
              </div>
            )}
            {tab === "tune" && <div className="p-3">{knobs.length ? <KnobPanel knobs={knobs} onTurn={(k, v) => S.file && S.setCode(S.file.name, turn(code, k, v))} /> : <p className="text-sm text-muted-foreground">{T.tuneNone}</p>}</div>}
            {tab === "tree" && (
              <div className="p-3 text-sm">
                {tree.faults.length ? (
                  <ul className="mb-3 flex flex-col gap-1.5">
                    {tree.faults.map((f, i) => (
                      <li key={i}>
                        <button type="button" onClick={() => goTo(f.line, shown)} className="w-full rounded-xl bg-danger-soft px-3 py-2 text-left">
                          <b>
                            {T.line} {n(f.line)}:
                          </b>{" "}
                          {f.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mb-3 font-semibold text-success">{T.treeOk}</p>
                )}
                <ul className="overflow-x-auto font-mono text-[13px]">
                  {tree.nodes.map((x, i) => (
                    <li key={i} className="whitespace-nowrap" style={{ paddingLeft: Math.min(x.depth, 12) * 14 }}>
                      <button type="button" onClick={() => goTo(x.line, shown)} className="py-1 text-left hover:underline">
                        <b>{x.tag}</b> <span className="text-muted-foreground">{x.attrs}</span> <span className="font-sans text-muted-foreground">{x.text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {tab === "preview" && !full && (
              <label className="absolute bottom-3 right-3 flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3 text-xs font-semibold shadow-soft">
                <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} className="size-4 accent-foreground" /> {T.live}
              </label>
            )}
          </>
        ),
      }}
    />
  );
}
