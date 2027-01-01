"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Ban, Check, FilePlus2, Flag, Pencil, Trash2, Upload } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { useConfirm } from "@/components/ui/confirm";
import { readVersions, type Version } from "@/lib/browser/code-versions";
import { clockText, dateText, formatNumber, type Locale } from "@/lib/i18n/config";
import type { StudioText } from "@/lib/i18n/ict-studio";
import { extsOf, fileName, freeName, hidden, mainFile, tooBig, type PFile, type ProjectKind } from "@/lib/ict/studio";
import { cn } from "@/lib/utils";

import { SamplesList } from "./samples-list";
import type { ProjectStore } from "./use-project";

export type SideTab = "files" | "samples" | "versions" | "about";
type Props = { locale: Locale; T: StudioText; S: ProjectStore; /** Something was brought into the code. */ onDone: () => void };

/** The studio's left panel: files, samples, earlier versions, and what runs here. */
export function SidePanel({ tab, extra, ...p }: Props & { tab: SideTab; extra?: ReactNode }) {
  const { T, S } = p;
  return (
    <div className="flex flex-col gap-3 p-3">
      <h2 className="px-1 text-xs font-bold text-muted-foreground max-lg:hidden">{{ files: T.files, samples: T.samples, versions: T.versions, about: T.about }[tab]}</h2>
      {tab === "files" && <FilesPanel {...p} extra={extra} />}
      {tab === "samples" && <Samples {...p} />}
      {tab === "versions" && <Versions {...p} />}
      {tab === "about" && <WhatRuns kind={S.kind} T={T} />}
    </div>
  );
}

const act = "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-muted px-2 text-[13px] font-semibold hover:bg-foreground/10";
const mini = "grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-foreground/10 hover:text-foreground";

/** The project's files would be too many or too big with these: says so. */
export function fits(files: PFile[], T: StudioText) {
  const why = tooBig(files);
  if (why) toast(T.tooBig[why], 4500);
  return !why;
}

function FilesPanel({ locale, T, S, onDone, extra }: Props & { extra?: ReactNode }) {
  const [naming, setNaming] = useState<string | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const pick = useRef<HTMLInputElement>(null);
  const main = mainFile(S.kind, S.files);
  const exts = extsOf(S.kind);

  const put = (files: PFile[], open: string) => {
    if (!fits(files, T)) return false;
    S.setFiles(files);
    S.setActive(open);
    return true;
  };
  const add = () => {
    const name = freeName(S.kind, S.files);
    if (put([...S.files, { name, code: "" }], name)) setNaming(name);
  };
  const rename = (from: string, to: string) => {
    setNaming(null);
    if (to.trim() === from) return;
    const name = fileName(S.kind, to, S.files, from);
    if (!name) return toast(T.badName, 4500);
    S.setFiles((fs) => fs.map((f) => (f.name === from ? { ...f, name } : f)));
    S.setActive(name);
  };
  const remove = async (name: string) => {
    if (S.shown.length < 2) return toast(T.lastFile);
    if (!(await confirm({ title: T.removeFile, text: T.removeFileText.replace("{name}", name), mode: "forever", confirmLabel: T.remove, icon: <Trash2 /> }))) return;
    await S.keep("hand");
    S.setFiles((fs) => fs.filter((f) => f.name !== name));
    if (S.active === name) S.setActive(mainFile(S.kind, S.files.filter((f) => f.name !== name)));
  };
  const open = async (list: FileList | null) => {
    let files = S.files;
    let last = "";
    for (const f of [...(list ?? [])].slice(0, 12)) {
      const ext = f.name.match(/\.([a-z]+)$/i)?.[1].toLowerCase() ?? "";
      if (!exts.includes(ext === "htm" ? "html" : ext)) {
        toast(T.wrongFile.replace("{name}", f.name), 4000);
        continue;
      }
      if (f.size > 64 * 1024) {
        toast(T.tooBig.file, 4000);
        continue;
      }
      const base = f.name.replace(/\.[^.]*$/, "").replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "") || "file";
      const e = ext === "htm" ? "html" : ext;
      const name = files.some((x) => x.name === `${base}.${e}`) || hidden(`${base}.${e}`) ? freeName(S.kind, files, base, e) : `${base}.${e}`;
      files = [...files, { name, code: (await f.text()).replace(/^\ufeff/, "").replace(/\r\n?/g, "\n") }];
      last = name;
    }
    if (pick.current) pick.current.value = "";
    if (last && put(files, last)) onDone();
  };

  return (
    <>
      {dialog}
      <ul className="flex flex-col gap-0.5">
        {S.shown.map((f) => {
          const on = f.name === S.active;
          const canLead = S.kind !== "web" && S.kind !== "sql" && !f.name.endsWith(".h");
          return (
            <li key={f.name} className={cn("rounded-xl", on && "bg-muted")}>
              {naming === f.name ? (
                <input autoFocus defaultValue={f.name} maxLength={50} aria-label={T.fileName} onFocus={(e) => e.target.setSelectionRange(0, e.target.value.lastIndexOf("."))} onBlur={(e) => rename(f.name, e.target.value)} onKeyDown={(e) => (e.key === "Enter" ? e.currentTarget.blur() : e.key === "Escape" && (e.stopPropagation(), setNaming(null)))} className="h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-[13px] outline-none" />
              ) : (
                <div className="flex items-center">
                  <button type="button" onClick={() => (S.setActive(f.name), onDone())} className={cn("flex h-10 min-w-0 flex-1 items-center gap-2 px-3 text-left font-mono text-[13px]", on && "font-bold")}>
                    <span className="truncate">{f.name}</span>
                    {f.name === main && S.shown.length > 1 && S.kind !== "sql" && <span className="shrink-0 rounded-full bg-emerald-600/15 px-2 py-0.5 font-sans text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">{T.main}</span>}
                  </button>
                  {on && (
                    <>
                      {canLead && f.name !== main && (
                        <button type="button" onClick={() => S.setFiles((fs) => [f, ...fs.filter((x) => x.name !== f.name)])} className={mini} aria-label={`${f.name}: ${T.makeMain}`} title={T.makeMain}>
                          <Flag className="size-3.5" />
                        </button>
                      )}
                      <button type="button" onClick={() => setNaming(f.name)} className={mini} aria-label={`${f.name}: ${T.rename}`} title={T.rename}>
                        <Pencil className="size-3.5" />
                      </button>
                      {S.shown.length > 1 && (
                        <button type="button" onClick={() => void remove(f.name)} className={mini} aria-label={`${f.name}: ${T.removeFile}`} title={T.removeFile}>
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={add} className={act}>
          <FilePlus2 className="size-4" /> {T.newFile}
        </button>
        <button type="button" onClick={() => pick.current?.click()} className={act}>
          <Upload className="size-4" /> {T.upload}
        </button>
        <input ref={pick} type="file" multiple hidden accept={exts.map((e) => `.${e}`).join(",")} onChange={(e) => void open(e.target.files)} />
      </div>
      {extra}
      <p className="px-1 text-xs leading-relaxed text-muted-foreground">{T.filesNote[S.kind]}</p>
    </>
  );
}

function Samples({ locale, T, S, onDone }: Props) {
  const [confirm, dialog] = useConfirm(locale);
  return (
    <>
      {dialog}
      <SamplesList
        kind={S.kind}
        locale={locale}
        T={T}
        action={T.useSample}
        onPick={async (s) => {
          const safe = await S.keep("sample");
          if (!safe && !(await confirm({ title: T.looseChange, text: T.looseText, mode: "forever", confirmLabel: T.useSample }))) return;
          S.replace(s.files);
          onDone();
          if (safe) toast(T.sampleHere, 4000);
        }}
      />
    </>
  );
}

function Versions({ locale, T, S, onDone }: Props) {
  const [list, setList] = useState<Version[] | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const read = useCallback(() => readVersions(S.id).then(setList), [S.id]);
  useEffect(() => void read(), [read]);
  const size = (v: Version) => v.files.filter((f) => !hidden(f.name)).reduce((n, f) => n + f.code.split("\n").length, 0);
  return (
    <>
      {dialog}
      <button type="button" className={act} onClick={async () => (toast((await S.keep("hand")) ? T.kept : T.keepFailed), void read())}>
        <Check className="size-4" /> {T.keepNow}
      </button>
      {list && !list.length && <p className="px-1 text-sm text-muted-foreground">{T.noVersions}</p>}
      <ul className="flex flex-col gap-1.5">
        {list?.map((v) => (
          <li key={v.at} className="flex items-center gap-2 rounded-xl border border-border py-2 pl-3 pr-2">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                {dateText(v.at, locale, { month: "short", year: false })}, {clockText(v.at, locale)}
              </span>
              <span className="block text-xs text-muted-foreground">
                {T.why[v.why]} · {formatNumber(size(v), locale)} {T.line}
              </span>
            </span>
            <button
              type="button"
              className="h-9 shrink-0 rounded-full bg-muted px-3 text-xs font-semibold"
              onClick={async () => {
                const safe = await S.keep("back");
                if (!safe && !(await confirm({ title: T.looseChange, text: T.looseText, mode: "forever", confirmLabel: T.bringBack }))) return;
                S.replace(v.files);
                onDone();
                toast(T.broughtBack, 4000);
              }}
            >
              {T.bringBack}
            </button>
          </li>
        ))}
      </ul>
      <p className="px-1 text-xs leading-relaxed text-muted-foreground">{T.versionsNote}</p>
    </>
  );
}

/** What a language can and cannot do here, said plainly. */
export function WhatRuns({ kind, T, className }: { kind: ProjectKind; T: StudioText; className?: string }) {
  const part = (title: string, list: string[], ok: boolean) => (
    <div>
      <h3 className="mb-1.5 text-sm font-bold">{title}</h3>
      <ul className="flex flex-col gap-1.5 text-sm leading-snug">
        {list.map((x) => (
          <li key={x} className="flex gap-2">
            {ok ? <Check className="mt-0.5 size-4 shrink-0 text-success" /> : <Ban className="mt-0.5 size-4 shrink-0 text-muted-foreground" />} <span>{x}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className={cn("flex flex-col gap-4 px-1", className)}>
      {part(T.runsYes, T.runs[kind].yes, true)}
      {part(T.runsNo, T.runs[kind].no, false)}
    </div>
  );
}
