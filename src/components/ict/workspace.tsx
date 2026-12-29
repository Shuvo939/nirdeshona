"use client";

import { Check, CloudOff, FilePlus2, HardDrive, Loader2, Pencil, Save, Trash2, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { C_SAMPLES, PY_SAMPLES, SQL_SAMPLES, type Sample, type SampleGroup } from "@/lib/ict/playground";
import type { CodeLang } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { CodeRunner } from "./code-runner";
import { C_STARTER, PY_STARTER } from "./lab";
import { M } from "@/components/course-kit/maths-text";
import { SqlLab } from "./labs/sql-lab";
import { chip, chipRow } from "./labs/shared";
import { WEB_TEMPLATES, WebLab } from "./labs/web-lab";

type File = { name: string; code: string };
export type Project = { id: string | null; title: string; kind: CodeLang; files: File[] };

export function starterFiles(kind: CodeLang): File[] {
  if (kind === "c") return [{ name: "main.c", code: C_STARTER }];
  if (kind === "python") return [{ name: "main.py", code: PY_STARTER }];
  if (kind === "sql") return [{ name: "query.sql", code: "CREATE TABLE friend (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO friend VALUES (1, 'রাফি'), (2, 'মিতু');\nSELECT * FROM friend;\n" }];
  const t = WEB_TEMPLATES.start;
  return [
    { name: "index.html", code: t.html },
    { name: "style.css", code: t.css },
    { name: "script.js", code: t.js },
  ];
}

const SAMPLES: Record<CodeLang, SampleGroup[]> = {
  c: C_SAMPLES,
  python: PY_SAMPLES,
  sql: SQL_SAMPLES,
  web: [{ group: "ওয়েবপেজ", items: Object.values(WEB_TEMPLATES).map((t) => ({ title: t.label, code: t.html })) }],
};
function sampleFiles(kind: CodeLang, x: Sample): File[] {
  if (kind !== "web") return [{ name: starterFiles(kind)[0].name, code: x.code }, ...(x.input ? [{ name: INPUT, code: x.input }] : [])];
  const t = Object.values(WEB_TEMPLATES).find((y) => y.html === x.code)!;
  return [{ name: "index.html", code: t.html }, { name: "style.css", code: t.css }, { name: "script.js", code: t.js }];
}
/** What a program reads, kept beside it in the project. */
const INPUT = "input.txt";

const ext = (k: CodeLang) => (k === "c" ? ".c" : k === "python" ? ".py" : k === "sql" ? ".sql" : ".html");

/**
 * The coding playground's workspace: a project's files, the editor and runner for its kind, and
 * autosave (to the account when signed in, to this device otherwise).
 */
export function Workspace({ locale, L, project: p0 }: { locale: Locale; L: IctLabels; project: Project }) {
  const [p, setP] = useState(p0);
  const [active, setActive] = useState(0);
  const [state, setState] = useState<"saved" | "saving" | "dirty" | "error" | "local">(p0.id ? "saved" : "local");
  const [renaming, setRenaming] = useState(false);
  const [naming, setNaming] = useState<number | null>(null);
  const [group, setGroup] = useState(0);
  const [sample, setSample] = useState<Sample | null>(null);
  // Files put in from outside the editor (a kept draft, a sample): the editor starts again with them.
  const [gen, setGen] = useState(0);
  const [confirm, dialog] = useConfirm(locale);
  const { user, status } = useAccount();
  const router = useRouter();
  const first = useRef(true);
  const localKey = `nd.ict.scratch.${p0.kind}`;

  // Guests and new scratch projects keep a draft on this device.
  useEffect(() => {
    if (p0.id) return;
    try {
      const raw = localStorage.getItem(localKey);
      if (raw) {
        const files = JSON.parse(raw) as File[];
        if (Array.isArray(files) && files.length) queueMicrotask(() => (setP((x) => ({ ...x, files })), setGen((g) => g + 1)));
      }
    } catch {}
  }, [p0.id, localKey]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!p.id) {
      try {
        localStorage.setItem(localKey, JSON.stringify(p.files));
      } catch {}
      return;
    }
    queueMicrotask(() => setState("dirty"));
    const id = setTimeout(async () => {
      setState("saving");
      const r = await fetch(`/api/ict/projects/${p.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: p.title, files: p.files }) }).catch(() => null);
      setState(r?.ok ? "saved" : "error");
    }, 1200);
    return () => clearTimeout(id);
  }, [p, localKey]);

  const setCode = (i: number, code: string) => setP((x) => ({ ...x, files: x.files.map((f, k) => (k === i ? { ...f, code } : f)) }));
  const setInput = (v: string) => setP((x) => ({ ...x, files: x.files.some((f) => f.name === INPUT) ? x.files.map((f) => (f.name === INPUT ? { ...f, code: v } : f)) : [...x.files, { name: INPUT, code: v }] }));
  const file = p.files[Math.min(active, p.files.length - 1)];

  const addFile = () => {
    if (programs >= 5) return;
    let n = p.files.length + 1;
    while (p.files.some((f) => f.name === `file${n}${ext(p.kind)}`)) n++;
    setP((x) => ({ ...x, files: [...x.files, { name: `file${n}${ext(p.kind)}`, code: "" }] }));
    setActive(p.files.length);
  };
  const programs = p.files.filter((f) => f.name !== INPUT).length;
  const removeFile = async (i: number) => {
    if (programs <= 1) return;
    if (!(await confirm({ title: L.removeFileConfirm, text: p.files[i].name, mode: "forever", confirmLabel: L.removeFile }))) return;
    const files = p.files.filter((_, k) => k !== i);
    setP((x) => ({ ...x, files }));
    setActive(files.findIndex((f) => f.name !== INPUT));
    setGen((g) => g + 1);
  };
  const renameFile = (i: number, to: string) => {
    setNaming(null);
    const name = to.trim();
    if (!name || !/^[\w.\- ]+$/.test(name) || p.files.some((f, k) => k !== i && f.name === name)) return;
    setP((x) => ({ ...x, files: x.files.map((f, k) => (k === i ? { ...f, name } : f)) }));
  };
  const groups = SAMPLES[p.kind];
  const pick = async (x: Sample) => {
    const known = [...starterFiles(p.kind), ...groups.flatMap((g) => g.items.flatMap((y) => sampleFiles(p.kind, y)))].map((f) => f.code);
    const own = p.files.some((f) => f.code.trim() && f.name !== INPUT && !known.includes(f.code));
    if (own && !(await confirm({ title: L.sampleReplace, text: L.sampleReplaceText, mode: "forever", confirmLabel: L.sampleUse, icon: <FilePlus2 /> }))) return;
    setP((y) => ({ ...y, files: sampleFiles(p.kind, x) }));
    setActive(0);
    setSample(x);
    setGen((g) => g + 1);
  };
  const saveNew = async () => {
    setState("saving");
    const r = await fetch("/api/ict/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: p.title, kind: p.kind, files: p.files }) }).catch(() => null);
    const j = r?.ok ? ((await r.json()) as { id: string }) : null;
    if (!j) return setState("error");
    try {
      localStorage.removeItem(localKey);
    } catch {}
    router.replace(`/${locale}/ict/code/${j.id}`);
  };
  const del = async () => {
    if (!p.id || !(await confirm({ title: L.deleteProject, text: L.deleteProjectText, mode: "forever", confirmLabel: L.delete, icon: <Trash2 /> }))) return;
    const r = await fetch(`/api/ict/projects/${p.id}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok) router.replace(`/${locale}/ict/code`);
  };

  const web = p.kind === "web";
  const fileOf = (n: string) => p.files.find((f) => f.name === n)?.code;

  return (
    <div className="flex flex-col gap-3">
      {dialog}
      {/* Project bar: name and kind on one line, save state and actions on the next. */}
      <div className="flex flex-col gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {renaming ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setRenaming(false);
              }}
              className="flex min-w-0 flex-1 items-center gap-1"
            >
              <input autoFocus value={p.title} maxLength={80} onChange={(e) => setP((x) => ({ ...x, title: e.target.value || "Untitled" }))} className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 font-semibold" aria-label={L.projectName} />
              <button type="submit" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-label={L.saved}>
                <Check className="size-4" />
              </button>
            </form>
          ) : (
            <button type="button" onClick={() => setRenaming(true)} className="inline-flex min-w-0 items-center gap-1.5 text-base font-bold sm:text-lg" title={L.rename}>
              <span className="truncate">{p.title}</span> <Pencil className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          )}
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold">{L.kindsShort[p.kind]}</span>
          {p.id && (
            <button type="button" onClick={del} aria-label={L.delete} title={L.delete} className="ml-auto grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-danger">
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
            {state === "saving" && <Loader2 className="size-3.5 shrink-0 animate-spin" />}
            {state === "saved" && <Check className="size-3.5 shrink-0 text-success" />}
            {state === "error" && <CloudOff className="size-3.5 shrink-0 text-danger" />}
            {state === "local" && <HardDrive className="size-3.5 shrink-0" />}
            <span className="truncate">{state === "saving" ? L.saving : state === "saved" ? L.saved : state === "error" ? L.saveFailed : state === "local" ? L.localDraft : "…"}</span>
          </span>
          {!p.id && user && (
            <button type="button" onClick={saveNew} className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-xs font-semibold text-background">
              <Save className="size-3.5" /> {L.saveProject}
            </button>
          )}
          {status === "ready" && !user && (
            <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/ict/code`)}`} className="ml-auto shrink-0 text-xs font-semibold underline">
              {L.loginToSave}
            </Link>
          )}
        </div>
      </div>

      {!p.id && (
        <div className="rounded-2xl bg-muted/50 p-3">
          <div className="flex items-center gap-3">
            <p className="shrink-0 text-xs font-semibold text-muted-foreground">{L.samples}</p>
            {groups.length > 1 && (
              <div className={cn(chipRow, "min-w-0")} role="tablist">
                {groups.map((g, i) => (
                  <button key={g.group} type="button" role="tab" aria-selected={i === group} onClick={() => setGroup(i)} className={cn("shrink-0 whitespace-nowrap border-b-2 px-1.5 py-1 text-sm font-semibold", i === group ? "border-foreground" : "border-transparent text-muted-foreground")}>
                    {g.group}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className={cn(chipRow, "mt-2")}>
            {groups[Math.min(group, groups.length - 1)].items.map((x) => (
              <button key={x.title} type="button" onClick={() => void pick(x)} className={cn(chip(sample === x), sample !== x && "bg-card")}>
                {x.title}
              </button>
            ))}
          </div>
          {sample?.ask && (
            <p className="mt-2 text-[15px] leading-relaxed">
              <b>{L.tryThis}:</b> <M>{sample.ask}</M>
            </p>
          )}
        </div>
      )}

      {!web && (
        <div className="nd-scroll-thin -mx-1 flex items-center gap-1 overflow-x-auto border-b border-border px-1">
          {p.files.map((f, i) => f.name !== INPUT && (
            <span key={f.name} className={cn("inline-flex shrink-0 items-center border-b-2 transition", i === active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground")}>
              {naming === i ? (
                <input autoFocus defaultValue={f.name} maxLength={40} aria-label={L.rename} onFocus={(e) => e.target.select()} onBlur={(e) => renameFile(i, e.target.value)} onKeyDown={(e) => (e.key === "Enter" ? e.currentTarget.blur() : e.key === "Escape" && setNaming(null))} className="my-1 h-8 w-32 rounded-lg border border-border bg-card px-2 font-mono text-xs outline-none" />
              ) : (
                <button type="button" onClick={() => setActive(i)} onDoubleClick={() => setNaming(i)} className="px-2.5 py-2 font-mono text-xs font-bold">
                  {f.name}
                </button>
              )}
              {i === active && naming !== i && (
                <button type="button" onClick={() => setNaming(i)} aria-label={`${L.rename} ${f.name}`} title={L.rename} className="grid size-6 place-items-center rounded-full hover:bg-muted">
                  <Pencil className="size-3" />
                </button>
              )}
              {programs > 1 && (
                <button type="button" onClick={() => removeFile(i)} aria-label={`${L.removeFile} ${f.name}`} className="grid size-6 place-items-center rounded-full hover:bg-muted">
                  <X className="size-3.5" />
                </button>
              )}
            </span>
          ))}
          {programs < 5 && (
            <button type="button" onClick={addFile} className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
              <FilePlus2 className="size-3.5" /> {L.addFile}
            </button>
          )}
        </div>
      )}

      {(p.kind === "c" || p.kind === "python") && file && <CodeRunner key={`${gen}-${active}`} locale={locale} L={L} lang={p.kind} initial={file.code} initialInput={fileOf(INPUT) ?? ""} onCode={(v) => setCode(active, v)} onInput={setInput} saveable={false} minHeight={320} />}
      {p.kind === "sql" && file && <SqlLabBound key={`${gen}-${active}`} locale={locale} L={L} code={file.code} onCode={(v) => setCode(active, v)} />}
      {web && (
        <WebLab
          key={gen}
          locale={locale}
          L={L}
          html={fileOf("index.html") ?? ""}
          css={fileOf("style.css") ?? ""}
          js={fileOf("script.js") ?? ""}
          onChange={(v) =>
            setP((x) => ({
              ...x,
              files: [
                { name: "index.html", code: v.html },
                { name: "style.css", code: v.css },
                { name: "script.js", code: v.js },
              ],
            }))
          }
        />
      )}
    </div>
  );
}

/** The SQL lab with its query kept in the project file. */
function SqlLabBound({ locale, L, code, onCode }: { locale: Locale; L: IctLabels; code: string; onCode: (v: string) => void }) {
  return <SqlLab locale={locale} L={L} preset="empty" sql={code} onSql={onCode} />;
}
