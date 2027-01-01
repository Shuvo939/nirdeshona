"use client";

import { useRef, useState } from "react";

import { Check, Loader2, Play, Plus, Trash2, X } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { StudioText } from "@/lib/i18n/ict-studio";
import { INPUT, mainFile, programFiles, readTests, sameOut, TESTS, withHidden, type CodeTest } from "@/lib/ict/studio";
import { cn } from "@/lib/utils";

import type { EditorHandle, Mark } from "../code-editor";
import { ProgramPanel, programTabs } from "../program-panel";
import { run as runIn, type CodeFile, type RunLang } from "../runner";
import { useProgram } from "../use-program";
import { StudioFrame } from "./frame";
import { StepsView, useSteps } from "./stepper";
import type { ProjectStore } from "./use-project";

/** C, Python and JavaScript: output, input, values, tests, step by step, the last runs. */
export function ProgramRoom({ locale, L, T, S, lang }: { locale: Locale; L: IctLabels; T: StudioText; S: ProjectStore; lang: RunLang }) {
  const editor = useRef<EditorHandle | null>(null);
  const main = mainFile(S.kind, S.files);
  const name = S.active || main;
  const files = (code: string) => programFiles(S.kind, S.files.map((f) => (f.name === name ? { ...f, code } : f)));
  const input = S.files.find((f) => f.name === INPUT)?.code ?? "";
  const P = useProgram({ lang, L, code: S.file?.code ?? "", setCode: (v) => S.setCode(name, v), input, setInput: (v) => S.setFiles((fs) => withHidden(fs, INPUT, v)), files });
  const stepping = lang !== "js";
  const X = useSteps(lang === "python" ? "python" : "c", programFiles(S.kind, S.files), input);
  // The notes are about the file that was open at the run; mistakes name their own.
  const [ranAs, setRanAs] = useState(name);
  const safe = (n: string) => n.replace(/[^\w.\-]/g, "_");
  const marks: Mark[] = [...(P.panel === "steps" && X.mark ? [X.mark] : P.marks.map((m) => ({ ...m, file: m.file ?? (m.note ? ranAs : main) })))].filter((m) => safe(m.file ?? main) === safe(name));
  const extra = [...(stepping ? [{ id: "steps", label: T.steps }] : []), { id: "tests", label: T.tests }];
  const output = [P.out, P.result?.error].filter(Boolean).join("\n");
  return (
    <StudioFrame
      locale={locale}
      L={L}
      T={T}
      S={S}
      editor={editor}
      room={{
        tabs: programTabs(P, L, extra),
        tab: P.panel,
        setTab: P.setPanel,
        after: "out",
        busy: P.busy,
        run: () => (setRanAs(name), void P.run()),
        stop: P.stop,
        marks,
        said: { output, wrong: P.result?.ok === false },
        view: ({ goTo }) => (
          <ProgramPanel
            P={P}
            L={L}
            size={14}
            fill
            bare
            onLine={(line, file) => goTo(line, file ?? main)}
            extra={[
              { id: "steps", label: T.steps, view: <StepsView X={X} T={T} outLabel={L.output} /> },
              { id: "tests", label: T.tests, view: <TestsView locale={locale} T={T} L={L} lang={lang} files={() => files(S.file?.code ?? "")} tests={readTests(S.files)} setTests={(t) => S.setFiles((fs) => withHidden(fs, TESTS, t.length ? JSON.stringify(t) : ""))} last={P.result?.ok && !P.result.wants ? { in: [input.trimEnd(), ...P.typed.lines.map((l) => l.text)].filter(Boolean).join("\n"), out: P.out } : null} /> },
            ]}
          />
        ),
      }}
    />
  );
}

/** The learner's own test cases, kept in the project. */
function TestsView({ locale, T, L, lang, files, tests, setTests, last }: { locale: Locale; T: StudioText; L: IctLabels; lang: RunLang; files: () => CodeFile[]; tests: CodeTest[]; setTests: (t: CodeTest[]) => void; last: CodeTest | null }) {
  const [got, setGot] = useState<Record<number, { out: string; ok: boolean; of: string }>>({});
  const [busy, setBusy] = useState(false);
  const key = (t: CodeTest) => JSON.stringify(t);
  const change = (i: number, p: Partial<CodeTest>) => setTests(tests.map((t, k) => (k === i ? { ...t, ...p } : t)));
  const all = async () => {
    setBusy(true);
    setGot({});
    const program = files();
    for (const [i, t] of tests.entries()) {
      const r = await runIn(lang, program, t.in);
      if (r.stopped) break;
      setGot((g) => ({ ...g, [i]: { ok: r.ok && sameOut(r.out, t.out), out: [r.out.trimEnd(), r.error].filter(Boolean).join("\n"), of: key(t) } }));
    }
    setBusy(false);
  };
  const done = tests.map((t, i) => (got[i]?.of === key(t) ? got[i] : null));
  const right = done.filter((d) => d?.ok).length;
  const area = "block w-full resize-y rounded-xl border border-border bg-background px-3 py-2 font-mono text-[13px] outline-none focus:border-foreground/30";
  const n = (x: number) => formatNumber(x, locale);
  return (
    <div className="flex flex-col gap-3 p-3 text-foreground">
      <p className="text-sm text-muted-foreground">{T.testsNote}</p>
      {tests.length > 0 && done.every(Boolean) && <p className={cn("rounded-xl px-3 py-2 text-sm font-semibold", right === tests.length ? "bg-success-soft" : "bg-warning-soft")}>{right === tests.length ? T.allPass.replace("{n}", n(right)) : T.somePass.replace("{n}", n(tests.length)).replace("{a}", n(right))}</p>}
      <ol className="flex flex-col gap-2.5">
        {tests.map((t, i) => {
          const d = done[i];
          return (
            <li key={i} className="rounded-2xl border border-border p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                {T.tests} {n(i + 1)}
                {d && (
                  <span className={cn("inline-flex items-center gap-1 text-xs", d.ok ? "text-success" : "text-danger")}>
                    {d.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />} {d.ok ? T.pass : T.fail}
                  </span>
                )}
                <button type="button" onClick={() => (setTests(tests.filter((_, k) => k !== i)), setGot({}))} aria-label={`${T.tests} ${n(i + 1)}: ${T.remove}`} className="ml-auto grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted">
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(9rem,1fr))]">
                <label className="block text-xs font-semibold text-muted-foreground">
                  {L.input}
                  <textarea rows={2} value={t.in} spellCheck={false} onChange={(e) => change(i, { in: e.target.value })} className={cn(area, "mt-1 text-foreground")} />
                </label>
                <label className="block text-xs font-semibold text-muted-foreground">
                  {T.wants}
                  <textarea rows={2} value={t.out} spellCheck={false} onChange={(e) => change(i, { out: e.target.value })} className={cn(area, "mt-1 text-foreground")} />
                </label>
              </div>
              {d && !d.ok && (
                <div className="mt-2 text-xs font-semibold text-muted-foreground">
                  {T.got}
                  <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-danger-soft px-3 py-2 font-mono text-[13px] font-normal text-foreground">{d.out || "—"}</pre>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-2">
        {tests.length > 0 && (
          <button type="button" disabled={busy} onClick={() => void all()} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-sm font-semibold text-[#fff] disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4 fill-current" />} {T.runTests}
          </button>
        )}
        {tests.length < 20 && (
          <button type="button" onClick={() => setTests([...tests, { in: "", out: "" }])} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
            <Plus className="size-4" /> {T.addTest}
          </button>
        )}
        {tests.length < 20 && last && !tests.some((t) => t.in === last.in && t.out === last.out) && (
          <button type="button" onClick={() => setTests([...tests, last])} className="inline-flex h-10 items-center rounded-full bg-muted px-4 text-sm font-semibold">
            {T.fromRun}
          </button>
        )}
      </div>
    </div>
  );
}
