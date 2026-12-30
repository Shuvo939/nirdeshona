"use client";

import { Check, CheckCircle2, Lightbulb, Loader2, PlayCircle, X } from "@/components/icons";
import { useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { sure } from "@/lib/browser/course-outbox";
import type { LearnerState } from "@/lib/course-kit/learner";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { sameOutput } from "@/lib/ict/output";
import { SQL_PRESETS } from "@/lib/ict/sql-presets";
import type { Challenge } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { M } from "@/components/course-kit/maths-text";

import { CodeEditor } from "./code-editor";
import { CodeRunner } from "./code-runner";
import { useCourseMe } from "@/components/course-kit/me";
import { runC, runPython, SqlSession } from "./runner";
import { openSathi } from "@/components/help/open-sathi";

type Res = { ok: boolean; got: string; error?: string };

/** A coding challenge: write, run the example tests in the browser, hints, explanation, and a saved pass. */
export function ChallengeRunner({ c, L, locale }: { c: Challenge; L: IctLabels; locale: Locale }) {
  const [code, setCode] = useState(c.starter);
  const [results, setResults] = useState<Res[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [fails, setFails] = useState(0);
  const { user } = useAccount();
  const { me, take } = useCourseMe();
  const passedBefore = me?.challenges.includes(c.key);
  const all = results?.every((r) => r.ok);

  const runTests = async () => {
    setBusy(true);
    const out: Res[] = [];
    if (c.lang === "sql") {
      const s = new SqlSession();
      const setup = SQL_PRESETS[c.setup ?? "students"]?.sql ?? "";
      const want = await s.run(c.tests[0].out, { reset: true, setup });
      const got = await s.run(code, { reset: true, setup });
      s.close();
      const last = (r: typeof got) => r.results?.filter((x) => x.columns.length).at(-1);
      const w = last(want);
      const g = last(got);
      const same = !!w && !!g && g.columns.length === w.columns.length && JSON.stringify(g.rows) === JSON.stringify(w.rows);
      out.push({ ok: got.ok && same, got: g ? `${g.columns.join(" | ")}\n${g.rows.map((r) => r.join(" | ")).join("\n")}` : "", error: got.ok ? undefined : got.error });
    } else {
      for (const t of c.tests) {
        const r = await (c.lang === "c" ? runC : runPython)(code, t.input);
        out.push({ ok: r.ok && sameOutput(r.out, t.out), got: r.out, error: r.error });
      }
    }
    setResults(out);
    setBusy(false);
    if (out.every((r) => r.ok)) {
      if (user) {
        const r = await sure(user.id, "/api/ict", "challenge", { key: c.key, code });
        if (r?.ok) take(((await r.json().catch(() => null)) as { me?: LearnerState | null } | null)?.me);
      }
    } else setFails((f) => f + 1);
  };

  const passed = out(results);
  function out(r: Res[] | null) {
    return r ? r.filter((x) => x.ok).length : 0;
  }

  return (
    <div className="flex flex-col gap-4">
      {passedBefore && (
        <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-sm font-semibold text-success">
          <CheckCircle2 className="size-4" /> {L.passed}
        </p>
      )}
      {c.lang === "sql" ? (
        <div className="rounded-3xl bg-card p-4 shadow-soft">
          <CodeEditor value={code} onChange={setCode} lang="sql" label="SQL" minHeight={160} onRun={runTests} />
        </div>
      ) : (
        <div className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
          <CodeRunner locale={locale} L={L} lang={c.lang} initial={c.starter} initialInput={c.tests[0].input} onCode={setCode} saveable={false} storageKey={`nd.ict.ch.${c.key}`} minHeight={260} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={runTests} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-50">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <PlayCircle className="size-4" />} {L.runTests}
        </button>
        {results && <span className={cn("text-sm font-bold", all ? "text-success" : "text-danger")}>{all ? L.allPassed : L.somePassed.replace("{p}", String(passed)).replace("{t}", String(results.length))}</span>}
      </div>
      <p className="text-xs text-muted-foreground">{L.practiceNote}</p>

      <section className="rounded-3xl bg-card p-4 shadow-soft">
        <h2 className="mb-2 font-bold">{L.tests}</h2>
        <ul className="flex flex-col gap-2">
          {c.tests.map((t, i) => {
            const r = results?.[i];
            return (
              <li key={i} className={cn("rounded-2xl p-3 text-sm", !r ? "bg-muted/50" : r.ok ? "bg-success-soft" : "bg-danger-soft")}>
                <p className="flex items-center gap-1.5 font-semibold">
                  {r ? r.ok ? <Check className="size-4 text-success" /> : <X className="size-4 text-danger" /> : null} {L.testN.replace("{n}", String(i + 1))}
                </p>
                {c.lang !== "sql" && (
                  <div className="mt-1 grid gap-2 font-mono text-xs sm:grid-cols-3">
                    <div>
                      <span className="block font-sans text-muted-foreground">{L.input}</span>
                      <pre className="whitespace-pre-wrap">{t.input || "—"}</pre>
                    </div>
                    <div>
                      <span className="block font-sans text-muted-foreground">{L.expected}</span>
                      <pre className="whitespace-pre-wrap">{t.out}</pre>
                    </div>
                    {r && (
                      <div>
                        <span className="block font-sans text-muted-foreground">{L.got}</span>
                        <pre className="whitespace-pre-wrap">{r.error ?? r.got}</pre>
                      </div>
                    )}
                  </div>
                )}
                {c.lang === "sql" && r && <pre className="mt-1 overflow-x-auto whitespace-pre-wrap font-mono text-xs">{r.error ?? r.got}</pre>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-3xl bg-card p-4 shadow-soft">
        <h2 className="mb-2 flex items-center gap-1.5 font-bold">
          <Lightbulb className="size-4" /> {L.hints}
        </h2>
        <ol className="flex flex-col gap-1.5 text-sm">
          {c.hints.slice(0, hints).map((h, i) => (
            <li key={i} className="rounded-xl bg-warning-soft px-3 py-2">
              {i + 1}. {h}
            </li>
          ))}
        </ol>
        <div className="mt-2 flex flex-wrap gap-2">
          {hints < c.hints.length && (
            <button type="button" onClick={() => setHints((h) => h + 1)} className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold">
              {L.showHint}
            </button>
          )}
          <button type="button" onClick={() => openSathi({ mode: "hint", code, lang: c.lang, question: c.md, draft: true })} className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold">
            {L.hintBtn}
          </button>
        </div>
      </section>

      {(all || fails >= 3 || passedBefore) && (
        <section className="rounded-3xl bg-foreground p-4 text-background">
          <h2 className="font-bold">{L.explanation}</h2>
          <p className="mt-1 text-[15px] leading-relaxed opacity-90"><M>{c.explain}</M></p>
        </section>
      )}
    </div>
  );
}
