"use client";

import { ArrowRight, Check, CheckCircle2, Eye, Lightbulb, Loader2, PlayCircle, RotateCcw, X } from "@/components/icons";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { M } from "@/components/course-kit/maths-text";
import { useCourseMe } from "@/components/course-kit/me";
import { openSathi } from "@/components/help/open-sathi";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { sure } from "@/lib/browser/course-outbox";
import type { LearnerState } from "@/lib/course-kit/learner";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { CHALLENGE_TEXT } from "@/lib/i18n/ict-challenges";
import { sameOutput } from "@/lib/ict/output";
import { SQL_PRESETS } from "@/lib/ict/sql-presets";
import type { Challenge, WebCheck } from "@/lib/ict/types";
import { checkPage } from "@/lib/ict/web-check";
import { composePage } from "@/lib/ict/web-page";
import { cn, href } from "@/lib/utils";

import { CodeEditor } from "./code-editor";
import { CodeRunner } from "./code-runner";
import { runC, runPython, SqlSession, type SqlResult } from "./runner";

type Table = NonNullable<SqlResult["results"]>[number];
/** One test's outcome. `table` / `want`: the rows of an SQL query. */
type Res = { ok: boolean; got: string; error?: string; table?: Table; want?: Table };
type Next = { key: string; title: string };

let turns = 0;
/** The page's tags, looked at inside a frame of its own that can't be seen and reaches nothing here. */
function checkWeb(html: string, checks: WebCheck[]): Promise<Res[]> {
  const turn = ++turns;
  return new Promise((done) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.hidden = true;
    const end = (got?: unknown) => {
      clearTimeout(late);
      window.removeEventListener("message", on);
      frame.remove();
      done(checks.map((_, i) => ({ ok: Array.isArray(got) && got[i] === true, got: "" })));
    };
    const on = (e: MessageEvent) => {
      const d = e.data as { ndCheck?: number; got?: unknown } | null;
      if (e.source === frame.contentWindow && d?.ndCheck === turn) end(d.got);
    };
    const late = setTimeout(end, 4000);
    window.addEventListener("message", on);
    frame.srcdoc = checkPage(html, checks, turn);
    document.body.append(frame);
  });
}

async function checkSql(c: Challenge, code: string): Promise<Res> {
  const s = new SqlSession();
  const setup = SQL_PRESETS[c.setup ?? "students"]?.sql ?? "";
  const { input: see, out: right } = c.tests[0];
  const last = (r: SqlResult) => r.results?.filter((x) => x.columns.length).at(-1);
  // A change is judged by the table after it, a question by its own rows.
  const run = async (sql: string) => {
    const r = await s.run(sql, { reset: true, setup });
    return r.ok && see ? { r, t: last(await s.run(see)) } : { r, t: last(r) };
  };
  const want = (await run(right)).t;
  const { r, t } = await run(code);
  s.close();
  const same = !!want && !!t && t.columns.length === want.columns.length && JSON.stringify(t.rows) === JSON.stringify(want.rows);
  return { ok: r.ok && same, got: "", error: r.ok ? undefined : r.error, table: t, want };
}

const draftKey = (key: string) => `nd.ict.chd.${key}`;

/** A coding challenge: write, check it in the browser, hints one by one, and a sample solution after a try or when asked for. */
export function ChallengeRunner({ c, L, locale, rest }: { c: Challenge; L: IctLabels; locale: Locale; /** The chapter's other challenges, the following ones first. */ rest: Next[] }) {
  const T = CHALLENGE_TEXT[locale];
  const [code, setCode] = useState(c.starter);
  const [results, setResults] = useState<Res[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [shown, setShown] = useState(false);
  const [confirm, dialog] = useConfirm(locale);
  const { user } = useAccount();
  const { me, take } = useCourseMe();
  const before = me?.challenges.includes(c.key);
  const all = !!results?.every((r) => r.ok);
  const own = c.lang === "sql" || c.lang === "web";
  const next = rest.find((x) => !me?.challenges.includes(x.key));
  const n = (x: number) => formatNumber(x, locale);

  // C and Python keep their drafts in the runner; HTML and SQL here.
  useEffect(() => {
    if (!own) return;
    queueMicrotask(() => {
      try {
        const kept = localStorage.getItem(draftKey(c.key));
        if (kept) setCode(kept);
      } catch {}
    });
  }, [c.key, own]);
  const write = (v: string) => {
    setCode(v);
    try {
      localStorage.setItem(draftKey(c.key), v);
    } catch {}
  };

  const check = async () => {
    if (busy) return;
    setBusy(true);
    let out: Res[] = [];
    if (c.lang === "web") out = await checkWeb(code, c.checks ?? []);
    else if (c.lang === "sql") out = [await checkSql(c, code)];
    else
      for (const t of c.tests) {
        const r = await (c.lang === "c" ? runC : runPython)(code, t.input);
        out.push({ ok: r.ok && sameOutput(r.out, t.out), got: r.out, error: r.error });
      }
    setResults(out);
    setBusy(false);
    if (out.every((r) => r.ok) && user) {
      const r = await sure(user.id, "/api/ict", "challenge", { key: c.key, code });
      if (r?.ok) take(((await r.json().catch(() => null)) as { me?: LearnerState | null } | null)?.me);
    }
  };
  const show = async () => {
    if (!results && !before && !(await confirm({ title: T.early, text: T.earlyText, confirmLabel: T.earlyShow, cancelLabel: T.earlyBack, icon: <Lightbulb /> }))) return;
    setShown(true);
  };
  const soft = "inline-flex h-10 items-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-foreground/10";

  return (
    <div className="flex flex-col gap-4">
      {dialog}
      {before && (
        <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-sm font-semibold text-success">
          <CheckCircle2 className="size-4" /> {T.solved}
        </p>
      )}
      {own ? (
        <div className={cn("grid gap-3", c.lang === "web" && "lg:grid-cols-2")}>
          <section className="overflow-hidden rounded-3xl bg-card shadow-soft">
            <p className="flex h-11 items-center justify-between gap-2 border-b border-border pl-4 pr-1.5 text-sm font-semibold">
              {c.lang === "web" ? "HTML" : "SQL"}
              <button type="button" onClick={() => write(c.starter)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-muted-foreground hover:bg-muted">
                <RotateCcw className="size-4" /> {T.again}
              </button>
            </p>
            <CodeEditor value={code} onChange={write} lang={c.lang === "web" ? "html" : "sql"} label={c.lang === "web" ? "HTML" : "SQL"} minHeight={c.lang === "web" ? 260 : 130} onRun={check} className="rounded-none border-0" />
          </section>
          {c.lang === "web" && <Preview html={code} title={T.preview} />}
        </div>
      ) : (
        <div className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
          <CodeRunner locale={locale} L={L} lang={c.lang as "c" | "python"} initial={c.starter} initialInput={c.tests[0].input} onCode={setCode} saveable={false} storageKey={`nd.ict.ch.${c.key}`} minHeight={260} />
        </div>
      )}
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={check} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-full bg-go px-6 text-sm font-bold text-white transition active:scale-95 disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <PlayCircle className="size-4" />} {T.check}
          </button>
          <p role="status" className={cn("text-sm font-bold", all ? "text-success" : "text-danger")}>
            {results && (all ? T.allRight : results.length === 1 ? T.notYet : T.someRight.replace("{p}", n(results.filter((r) => r.ok).length)).replace("{t}", n(results.length)))}
          </p>
          {(all || before) && (
            <Link href={next ? href(locale, `/ict/challenges/${next.key}`) : href(locale, "/ict/challenges")} className={cn(soft, "min-w-0 max-w-full sm:ml-auto")}>
              <span className="truncate">{next ? T.next.replace("{t}", next.title) : T.back}</span> <ArrowRight className="size-4 shrink-0" />
            </Link>
          )}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{T.note}</p>
      </div>

      {c.lang === "web" ? (
        <Card title={T.must}>
          <ul className="flex flex-col gap-2">
            {c.checks?.map((x, i) => (
              <Line key={i} ok={results?.[i].ok}>
                {x.say}
              </Line>
            ))}
          </ul>
        </Card>
      ) : c.lang === "sql" ? (
        results && (
          <Card title={T.tests}>
            {results[0].error && <p className="mb-3 rounded-2xl bg-danger-soft p-3 font-mono text-[13px]">{results[0].error}</p>}
            <div className={cn("grid gap-3", !all && "lg:grid-cols-2")}>
              {!results[0].error && <Rows name={T.yours} t={results[0].table} none={T.nothing} />}
              {!all && <Rows name={c.tests[0].input ? T.wantedAfter : T.wanted} t={results[0].want} none={T.nothing} />}
            </div>
          </Card>
        )
      ) : (
        <Card title={T.tests}>
          <ul className="flex flex-col gap-2">
            {c.tests.map((t, i) => {
              const r = results?.[i];
              return (
                <Line key={i} ok={r?.ok} head={T.test.replace("{n}", n(i + 1))}>
                  <span className="mt-1.5 grid gap-2 sm:grid-cols-3">
                    <Said name={T.input} text={t.input} />
                    <Said name={T.expected} text={t.out} />
                    {r && <Said name={T.got} text={r.error ?? (r.got.trim() ? r.got : T.nothing)} />}
                  </span>
                </Line>
              );
            })}
          </ul>
        </Card>
      )}

      <Card title={T.hints}>
        {hints > 0 && (
          <ol className="mb-3 flex flex-col gap-2 text-[15px] leading-relaxed">
            {c.hints.slice(0, hints).map((h, i) => (
              <li key={i} className="rounded-2xl bg-warning-soft px-3.5 py-2.5">
                {h}
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-wrap gap-2">
          {hints < c.hints.length && (
            <button type="button" onClick={() => setHints((h) => h + 1)} className={soft}>
              <Lightbulb className="size-4" /> {T.hint.replace("{i}", n(hints + 1)).replace("{n}", n(c.hints.length))}
            </button>
          )}
          <button type="button" onClick={() => openSathi({ mode: "hint", code, lang: c.lang === "web" ? "html" : c.lang, question: c.md, draft: true })} className={soft}>
            {T.ask}
          </button>
        </div>
      </Card>

      <Card title={T.solution}>
        {shown ? (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] leading-relaxed">
              <M>{c.explain}</M>
            </p>
            <CodeEditor value={c.solution} onChange={() => {}} readOnly lang={c.lang === "web" ? "html" : c.lang} label={T.solution} minHeight={60} keys={false} />
            <p className="text-xs text-muted-foreground">{T.solutionNote}</p>
          </div>
        ) : (
          <button type="button" onClick={() => void show()} className={soft}>
            <Eye className="size-4" /> {T.show}
          </button>
        )}
      </Card>
    </div>
  );
}

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
    <h2 className="mb-3 font-bold">{title}</h2>
    {children}
  </section>
);

const Line = ({ ok, head, children }: { ok?: boolean; head?: string; children: ReactNode }) => (
  <li className={cn("flex items-start gap-2.5 rounded-2xl p-3 text-sm", ok === undefined ? "bg-muted/50" : ok ? "bg-success-soft" : "bg-danger-soft")}>
    {ok === undefined ? <span className="mt-0.5 size-4 shrink-0 rounded-full border-2 border-muted-foreground/40" /> : ok ? <Check className="mt-0.5 size-4 shrink-0 text-success" /> : <X className="mt-0.5 size-4 shrink-0 text-danger" />}
    <span className="min-w-0 flex-1">
      {head && <b className="block font-semibold">{head}</b>}
      {children}
    </span>
  </li>
);

const Said = ({ name, text }: { name: string; text: string }) => (
  <span className="block min-w-0">
    <span className="block text-xs text-muted-foreground">{name}</span>
    <span className="block whitespace-pre-wrap break-words font-mono text-[13px]">{text}</span>
  </span>
);

function Rows({ name, t, none }: { name: string; t?: Table; none: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-sm font-semibold">{name}</p>
      {t ? (
        <div className="nd-scroll-thin max-h-[28rem] overflow-auto rounded-2xl border border-border">
          <table className="w-full min-w-max text-sm">
            <thead className="sticky top-0 bg-muted">
              <tr>
                {t.columns.map((x, i) => (
                  <th key={i} className="px-3 py-1.5 text-left font-mono text-xs">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r, i) => (
                <tr key={i} className="border-t border-border/60">
                  {r.map((v, k) => (
                    <td key={k} className="px-3 py-1.5">
                      {v === null ? "NULL" : String(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-2xl bg-muted/50 p-3 text-sm text-muted-foreground">{none}</p>
      )}
    </div>
  );
}

/** The page as it is being written. */
function Preview({ html, title }: { html: string; title: string }) {
  const [now, setNow] = useState(html);
  useEffect(() => {
    const id = setTimeout(() => setNow(html), 350);
    return () => clearTimeout(id);
  }, [html]);
  const doc = useMemo(() => composePage([{ name: "index.html", code: now }]), [now]);
  return (
    <section className="flex min-h-56 flex-col overflow-hidden rounded-3xl bg-card shadow-soft">
      <p className="flex h-11 shrink-0 items-center border-b border-border px-4 text-sm font-semibold">{title}</p>
      <iframe title={title} srcDoc={doc} sandbox="allow-scripts" className="min-h-48 w-full flex-1 bg-[#fff]" />
    </section>
  );
}
