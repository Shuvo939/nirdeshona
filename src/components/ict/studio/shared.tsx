"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Copy, Flag, Loader2, Play, ShieldAlert, Square } from "@/components/icons";
import { useAccount } from "@/components/account/account-provider";
import { toast } from "@/components/community/toast";
import { openReport } from "@/components/report/report-dialog";
import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { STUDIO } from "@/lib/i18n/ict-studio";
import { hidden, INPUT, langOf, mainFile, programFiles, sqlBefore, type PFile, type ProjectKind } from "@/lib/ict/studio";
import { composePage, guarded, pageOf } from "@/lib/ict/web-page";
import { cn } from "@/lib/utils";

import { CodeEditor } from "../code-editor";
import { SqlResults } from "../labs/sql-parts";
import { ProgramPanel } from "../program-panel";
import { SqlSession, type RunLang, type SqlResult } from "../runner";
import { useProgram } from "../use-program";

type Props = { locale: Locale; L: IctLabels; share: string; title: string; kind: ProjectKind; files: PFile[] };

/** Somebody's shared project: its files to read and one button that runs it. Nothing runs before that button. */
export function SharedCodeView({ locale, L, share, title, kind, files }: Props) {
  const T = STUDIO[locale];
  const { status, user } = useAccount();
  const router = useRouter();
  const shown = files.filter((f) => !hidden(f.name));
  const [open, setOpen] = useState(mainFile(kind, files));
  const [taking, setTaking] = useState(false);
  const file = shown.find((f) => f.name === open) ?? shown[0];

  const take = async () => {
    setTaking(true);
    const r = await fetch("/api/ict/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: title.slice(0, 80), kind, files }) }).catch(() => null);
    const j = r?.ok ? ((await r.json()) as { id: string }) : null;
    if (j) return router.push(`/${locale}/ict/code/${j.id}`);
    setTaking(false);
    toast(r?.status === 409 ? T.full : r?.status === 401 ? T.login : r?.status === 403 ? T.takeEnrol : T.failed, 4500);
  };
  const button = "inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold transition hover:bg-muted disabled:opacity-60";

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-start gap-2.5 rounded-2xl bg-card p-3.5 text-sm leading-relaxed shadow-soft">
        <ShieldAlert className="mt-0.5 size-5 shrink-0" />
        <span>
          <b>{kind === "web" ? T.madeByPage : T.madeBy}</b> {T.madeByNote}
        </span>
      </p>
      <section className="overflow-hidden rounded-3xl bg-card shadow-soft">
        {shown.length > 1 && (
          <div role="tablist" aria-label={T.files} className="flex overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {shown.map((f) => (
              <button key={f.name} type="button" role="tab" aria-selected={f.name === file.name} onClick={() => setOpen(f.name)} className={cn("shrink-0 border-b-2 px-4 py-2.5 font-mono text-[13px]", f.name === file.name ? "border-foreground font-bold" : "border-transparent text-muted-foreground")}>
                {f.name}
              </button>
            ))}
          </div>
        )}
        <CodeEditor key={file.name} value={file.code} onChange={() => {}} readOnly lang={langOf(kind, file.name)} label={file.name} minHeight={120} keys={false} className="rounded-none border-0" />
      </section>
      {kind === "web" ? <Web T={T} files={files} start={langOf(kind, file.name) === "html" ? file.name : mainFile(kind, files)} /> : kind === "sql" ? <Sql T={T} L={L} files={files} open={file.name} /> : <Program T={T} L={L} kind={kind} files={files} />}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={taking} onClick={() => void take()} className={button}>
          {taking ? <Loader2 className="size-4 animate-spin" /> : <Copy className="size-4" />} {T.take}
        </button>
        <button type="button" onClick={() => openReport({ type: "code", id: share, signedIn: status === "ready" ? !!user : undefined })} className={button}>
          <Flag className="size-4" /> {T.reportCode}
        </button>
      </div>
    </div>
  );
}

type Text = (typeof STUDIO)["bn"];
const run = "inline-flex h-11 w-fit items-center gap-2 rounded-full bg-go px-5 text-sm font-bold text-white transition active:scale-95";

function Program({ T, L, kind, files }: { T: Text; L: IctLabels; kind: RunLang; files: PFile[] }) {
  const list = programFiles(kind, files);
  const [input, setInput] = useState(files.find((f) => f.name === INPUT)?.code ?? "");
  const P = useProgram({ lang: kind, L, code: list[kind === "js" ? list.length - 1 : 0]?.code ?? "", setCode: () => {}, input, setInput, files: () => list });
  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => (P.busy ? P.stop() : void P.run())} className={cn(run, P.busy && "bg-rose-600")}>
        {P.busy ? <Square className="size-3.5 fill-current" /> : <Play className="size-4 fill-current" />} {P.busy ? T.stop : T.run}
      </button>
      <div className="overflow-hidden rounded-3xl bg-ide text-ide-text">
        <ProgramPanel P={P} L={L} size={14} only={["out", "in"]} />
      </div>
    </div>
  );
}

function Sql({ T, L, files, open }: { T: Text; L: IctLabels; files: PFile[]; open: string }) {
  const session = useRef<SqlSession | null>(null);
  const [res, setRes] = useState<SqlResult | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(
    () => () => {
      session.current?.close();
      session.current = null;
    },
    [],
  );
  const go = async () => {
    setBusy(true);
    const db = (session.current ??= new SqlSession());
    let r = await db.run("", { reset: true });
    const before = sqlBefore(files, open);
    if (r.ok && before) r = await db.run(before);
    if (r.ok) r = await db.run(files.find((f) => f.name === open)?.code ?? "");
    setRes(r);
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-3">
      <button type="button" disabled={busy} onClick={() => void go()} className={cn(run, "disabled:opacity-60")}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4 fill-current" />} {T.run}
      </button>
      {res?.error && (
        <p role="alert" className="rounded-2xl bg-card p-4 text-sm text-danger shadow-soft">
          {res.error}
        </p>
      )}
      {!!res?.results?.length && (
        <div className="flex flex-col gap-3 rounded-3xl bg-card p-3 shadow-soft sm:p-4">
          <SqlResults results={res.results} T={L.sql} csvLabel={T.csvOut} />
        </div>
      )}
    </div>
  );
}

/**
 * A page somebody else made. It is a sandbox without an origin, may fetch nothing, and is taken away at once when it tries to
 * leave for another address; links between the project's own pages are followed by us.
 */
function Web({ T, files, start }: { T: Text; files: PFile[]; start: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const loads = useRef(0);
  const [turn, setTurn] = useState(0);
  const [page, setPage] = useState(start);
  const [state, setState] = useState<"off" | "on" | "left">("off");
  useEffect(() => {
    const on = (e: MessageEvent) => {
      const d = e.data as { ndWeb?: number; t?: string; a?: string } | null;
      if (!d?.ndWeb || e.source !== frame.current?.contentWindow) return;
      if (d.t === "alert") toast(String(d.a ?? "").slice(0, 200), 3500);
      if (d.t === "go") {
        const next = pageOf(files, String(d.a ?? ""));
        if (!next) return toast(T.noLeave, 3500);
        loads.current = 0;
        setPage(next);
        setTurn((n) => n + 1);
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [files, T]);
  const go = () => {
    loads.current = 0;
    setPage(start);
    setTurn((n) => n + 1);
    setState("on");
  };
  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={go} className={run}>
        <Play className="size-4 fill-current" /> {T.run}
      </button>
      {state === "left" && (
        <p role="alert" className="rounded-2xl bg-card p-4 text-sm shadow-soft">
          {T.leftShut}
        </p>
      )}
      {state === "on" && (
        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          <p className="border-b border-border px-4 py-2 text-[13px] font-semibold">
            {T.madeByPage} <span className="font-normal text-muted-foreground">{T.noSecrets}</span>
          </p>
          <iframe
            key={turn}
            ref={frame}
            title={T.preview}
            srcDoc={guarded(composePage(files, page), typeof location === "undefined" ? "" : location.origin)}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            onLoad={() => {
              if (++loads.current > 1) setState("left");
            }}
            className="block h-[70dvh] w-full bg-[#fff]"
          />
        </div>
      )}
    </div>
  );
}
