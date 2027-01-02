"use client";

import { useRef, useState } from "react";

import { CheckCircle2, ChevronDown, CircleAlert, CircleX, PenLine, Plus, Quote, TrendingUp } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { Run } from "@/lib/study/run-rules";
import { cn } from "@/lib/utils";
import { marked, stateOf, type Feedback } from "@/lib/writing/rules";

const STATE = {
  full: { Icon: CheckCircle2, text: "text-success", mark: "bg-success/20 decoration-success", bar: "bg-success" },
  part: { Icon: CircleAlert, text: "text-warning", mark: "bg-warning/20 decoration-warning", bar: "bg-warning" },
  none: { Icon: CircleX, text: "text-danger", mark: "bg-danger/15 decoration-danger", bar: "bg-danger" },
} as const;

/** Criteria that earned more this time, by name (a second try has the same ones when the question is from the bank). */
const gained = (now: Feedback, before: Feedback) =>
  now.criteria.filter((c, i) => {
    const old = before.criteria.find((o) => o.part === c.part && o.name === c.name) ?? (before.criteria.length === now.criteria.length && before.criteria[i]?.max === c.max ? before.criteria[i] : null);
    return old && c.got > old.got;
  });

/** The checked answer: the mark, each criterion with its proof, the answer itself with those places coloured, and what to do. */
export function WritingResult({ lang, run, before }: { lang: Locale; run: Run<"writing">; before?: Feedback | null }) {
  const T = toolText(lang).writing;
  const n = (v: number) => formatNumber(v, lang);
  const { result: fb, input } = run;
  const [on, setOn] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const many = input.parts.length > 1;
  const pct = fb.marks ? fb.score / fb.marks : 0;
  // An opinion without marks (their own AI, a model that hasn't passed our marking test): no number anywhere.
  const scored = !fb.unmarked;
  const was = scored && before && !before.unmarked ? before : null;
  const plus = was ? gained(fb, was) : [];

  const show = (i: number) => {
    setOn(i);
    list.current?.querySelector(`[data-criterion="${i}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="flex flex-col gap-4" data-writing-result>
      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        {!scored && (
          <p className="text-lg font-bold" data-unmarked>
            {T.opinion}
          </p>
        )}
        <div className={cn("flex items-end justify-between gap-4", !scored && "hidden")}>
          <div>
            <p className="text-sm text-muted-foreground">{T.estimate}</p>
            <p className="font-display text-5xl font-bold leading-none tabular-nums" data-score>
              {n(fb.score)}
              <span className="text-2xl font-semibold text-muted-foreground">/{n(fb.marks)}</span>
            </p>
          </div>
          {was && (
            <p className="text-right text-sm tabular-nums text-muted-foreground" data-compare>
              {T.before} {n(was.score)}/{n(was.marks)}
              <span className={cn("block text-base font-bold", fb.score > was.score ? "text-success" : "text-foreground")}>
                {T.now} {n(fb.score)}/{n(fb.marks)}
              </span>
            </p>
          )}
        </div>
        <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {fb.criteria.map((c, i) => (
            <span key={i} className="relative bg-muted" style={{ flexGrow: c.max }}>
              <span className={cn("absolute inset-y-0 left-0", STATE[stateOf(c)].bar)} style={{ width: `${(c.got / c.max) * 100}%` }} />
            </span>
          ))}
        </div>
        <p className="mt-4 text-[0.95rem] leading-relaxed">{fb.verdict}</p>
        {was && plus.length > 0 && (
          <p className="mt-3 rounded-2xl bg-success/10 px-4 py-3 text-sm leading-relaxed">
            <span className="font-semibold">{T.gained}:</span> {plus.map((c) => c.name).join(", ")}
          </p>
        )}
        {was && fb.score === was.score && <p className="mt-3 text-sm text-muted-foreground">{T.same}</p>}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{fb.noChecks ? T.noChecksNote : fb.unmarked ? T.opinionNote : T.estimateNote}</p>
      </section>

      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <h3 className="font-bold">{T.byCriteria}</h3>
        <ol ref={list} className="mt-2 divide-y divide-border">
          {fb.criteria.map((c, i) => {
            const s = stateOf(c);
            const { Icon, text } = STATE[s];
            return (
              <li key={i} data-criterion={i} data-state={s} className={cn("-mx-3 rounded-2xl px-3 py-3.5 transition-colors", on === i && "bg-muted")}>
                <div className="flex items-start gap-3">
                  <Icon className={cn("mt-0.5 size-5 shrink-0", text)} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">
                      {many && <span className="mr-1.5 text-muted-foreground">{input.parts[c.part]?.label}.</span>}
                      {c.name}
                    </p>
                    <p className={cn("mt-0.5 text-xs font-semibold", text)}>{T.states[s]}</p>
                    {c.quote ? (
                      <button type="button" onClick={() => setOn(i)} className="mt-2 flex items-start gap-2 text-left text-sm leading-relaxed text-muted-foreground">
                        <Quote className="mt-1 size-3.5 shrink-0" />
                        <span>
                          <span className="sr-only">{T.proof}: </span>
                          {c.quote}
                        </span>
                      </button>
                    ) : (
                      s === "none" && <p className="mt-2 text-sm text-muted-foreground">{T.noProof}</p>
                    )}
                    {c.advice && <p className="mt-2 text-sm leading-relaxed">{c.advice}</p>}
                  </div>
                  {scored && (
                    <span className="shrink-0 text-sm font-bold tabular-nums">
                      {n(c.got)}/{n(c.max)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <h3 className="font-bold">{T.yourAnswer}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{T.markHint}</p>
        {input.parts.map((p, i) => (
          <div key={i} className="mt-3">
            {many && <p className="mb-1 text-sm font-bold">{p.label}.</p>}
            <p className="whitespace-pre-wrap break-words text-[0.95rem] leading-loose" data-marked>
              {p.answer.trim()
                ? marked(p.answer, fb.criteria.flatMap((c, index) => (c.part === i && c.quote ? [{ quote: c.quote, index }] : []))).map((m, k) =>
                    m.index < 0 ? (
                      <span key={k}>{m.text}</span>
                    ) : (
                      <mark
                        key={k}
                        role="button"
                        tabIndex={0}
                        title={fb.criteria[m.index].name}
                        onClick={() => show(m.index)}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), show(m.index))}
                        className={cn("cursor-pointer rounded-md px-0.5 text-foreground underline decoration-2 underline-offset-4", STATE[stateOf(fb.criteria[m.index])].mark, on === m.index && "ring-2 ring-foreground/40")}
                      >
                        {m.text}
                      </mark>
                    ),
                  )
                : "—"}
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        {fb.improve.length > 0 && (
          <div>
            <h3 className="flex items-center gap-2 font-bold">
              <TrendingUp className="size-4" /> {T.improve}
            </h3>
            <ul className="mt-2 space-y-2">
              {fb.improve.map((x, i) => (
                <li key={i} className="flex gap-2.5 text-[0.95rem] leading-relaxed">
                  <Plus className="mt-1.5 size-3.5 shrink-0 text-muted-foreground" /> {x}
                </li>
              ))}
            </ul>
          </div>
        )}
        {fb.strengths.length > 0 && (
          <div>
            <h3 className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="size-4 text-success" /> {T.strengths}
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-6 text-[0.95rem] leading-relaxed">
              {fb.strengths.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
        )}
        {fb.sample && (
          <details className="group rounded-2xl bg-muted/60" open={pct >= 1 ? true : undefined}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
              <PenLine className="size-4 shrink-0" />
              <span className="flex-1">
                {T.sample}
                <span className="block text-xs font-normal text-muted-foreground group-open:hidden">{T.sampleHint}</span>
              </span>
              <ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" />
            </summary>
            <p className="whitespace-pre-wrap px-4 pb-4 text-[0.95rem] leading-relaxed">{fb.sample}</p>
          </details>
        )}
      </section>
    </div>
  );
}

/** The same, for copying and printing. */
export function writingText(run: Run<"writing">, lang: Locale): string {
  const T = toolText(lang).writing;
  const n = (v: number) => formatNumber(v, lang);
  const { result: fb, input } = run;
  return [
    `${T.question}: ${input.question}`,
    `${T.answer}:\n${input.parts.map((p) => (p.label ? `${p.label}. ${p.answer}` : p.answer)).join("\n")}`,
    fb.unmarked ? `${T.opinion}: ${fb.verdict}` : `${T.estimate}: ${n(fb.score)}/${n(fb.marks)}\n${fb.verdict}`,
    fb.criteria.map((c) => `${T.states[stateOf(c)]}${fb.unmarked ? "" : ` (${n(c.got)}/${n(c.max)})`}: ${c.name}${c.advice ? `. ${c.advice}` : ""}`).join("\n"),
    fb.improve.length ? `${T.improve}:\n${fb.improve.map((x) => `- ${x}`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function WritingPdf({ run, lang }: { run: Run<"writing">; lang: Locale }) {
  const T = toolText(lang).writing;
  const n = (v: number) => formatNumber(v, lang);
  const { result: fb, input } = run;
  return (
    <>
      <h1 style={{ fontSize: "14pt", fontWeight: 700, whiteSpace: "pre-wrap" }}>{input.question}</h1>
      <p style={{ margin: "6pt 0", fontWeight: 700 }}>
        {fb.unmarked ? T.opinion : `${T.estimate}: ${n(fb.score)}/${n(fb.marks)}`}
      </p>
      <p>{fb.verdict}</p>
      <h2 style={{ fontSize: "12pt", fontWeight: 700, marginTop: "10pt" }}>{T.answer}</h2>
      {input.parts.map((p, i) => (
        <p key={i} style={{ whiteSpace: "pre-wrap", marginTop: "3pt" }}>
          {p.label ? `${p.label}. ` : ""}
          {p.answer || "—"}
        </p>
      ))}
      <h2 style={{ fontSize: "12pt", fontWeight: 700, marginTop: "10pt" }}>{T.byCriteria}</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          {fb.criteria.map((c, i) => (
            <tr key={i} style={{ borderBottom: "1px solid #ddd", verticalAlign: "top" }}>
              <td style={{ padding: "4pt 6pt 4pt 0" }}>
                {input.parts.length > 1 ? `${input.parts[c.part]?.label}. ` : ""}
                {c.name}
                {c.advice && <div style={{ color: "#555" }}>{c.advice}</div>}
              </td>
              <td style={{ padding: "4pt 0", textAlign: "right", whiteSpace: "nowrap" }}>
                {T.states[stateOf(c)]}
                {!fb.unmarked && `, ${n(c.got)}/${n(c.max)}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2 style={{ fontSize: "12pt", fontWeight: 700, marginTop: "10pt" }}>{T.improve}</h2>
      <ul style={{ paddingLeft: "14pt", listStyle: "disc" }}>
        {fb.improve.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
      <p style={{ marginTop: "10pt", color: "#555" }}>{fb.noChecks ? T.noChecksNote : fb.unmarked ? T.opinionNote : T.estimateNote}</p>
    </>
  );
}
