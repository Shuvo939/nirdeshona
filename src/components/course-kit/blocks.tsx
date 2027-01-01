import { Fragment } from "react";

import { AlertTriangle, ArrowRight, BookOpen, BookOpenCheck, Brain, ChevronDown, ClipboardCheck, Info, Lightbulb, ListChecks, PencilLine, Sigma, Zap } from "@/components/icons";

import type { IctLabels } from "@/lib/i18n/ict";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Block } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import type { Question } from "@/lib/ict/questions";

import { WordCards } from "./word-cards";
import { InlineDeck, InlineQuestion, LessonTabs, Reveal } from "./blocks-client";
import { Figure } from "@/components/ict/figures";
import { Picture } from "@/components/ict/pictures";
import { Lab, LessonCode } from "@/components/ict/lab";
import { IctMarkdown, M } from "./maths";

const CALLOUT = {
  note: { icon: Info, box: "bg-primary/5 border-primary/20" },
  tip: { icon: Lightbulb, box: "bg-success-soft border-success/30" },
  warn: { icon: AlertTriangle, box: "bg-warning-soft border-warning/30" },
};

/** "a · b · c" as a list; the dot of Boolean algebra stays (its parts have no Bengali words). */
const dotList = (s: string) => {
  const v = s.split(" · ");
  return v.length > 1 && !s.includes("\n") && v.every((x) => /[\u0980-\u09ff]{2}/.test(x)) ? `- ${v.join("\n- ")}` : s;
};

/** A lesson's blocks: text, callouts, tables, worked steps, and the labs and runnable code inside it. */
export function Blocks({ blocks, locale, L, lesson }: { blocks: Block[]; locale: Locale; L: IctLabels; lesson: string }) {
  let codeN = 0;
  const Q = L.qs;
  const md = (text: string, cls = "") => <IctMarkdown className={cn("prose-nd max-w-none text-[15px] [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", cls)}>{text}</IctMarkdown>;
  // Practice questions that follow each other become one deck (previous / next).
  const items: (Block | { t: "deck"; qs: Question[] })[] = [];
  for (const b of blocks) {
    const last = items[items.length - 1];
    if (b.t === "q" && last && (last.t === "q" || last.t === "deck")) items[items.length - 1] = { t: "deck", qs: [...(last.t === "q" ? [last.q] : last.qs), b.q] };
    else items.push(b);
  }
  return (
    <div className="ict-blocks flex flex-col gap-5">
      {/* data-b lets the learner's settings hide a kind of block (revision mode, practice, board questions). */}
      {items.map((b, i) => (
        <div key={i} data-b={b.t} className="min-w-0">
          {b.t !== "deck" && b.beyond && <p className="mb-2 w-fit rounded-full bg-warning-soft px-2.5 py-1 text-xs font-bold text-foreground">{L.extra}</p>}
          {one(b, i)}
        </div>
      ))}
    </div>
  );

  function one(b: (typeof items)[number], i: number) {
        if (b.t === "deck") return <InlineDeck key={i} qs={b.qs} seed={`${lesson}:deck:${i}`} Q={Q} />;
        switch (b.t) {
          case "md":
            return <IctMarkdown key={i} className="prose-nd max-w-none">{b.md}</IctMarkdown>;
          case "note":
          case "tip":
          case "warn": {
            const C = CALLOUT[b.t];
            return (
              <aside key={i} className={cn("flex gap-3 rounded-2xl border px-4 py-3", C.box)}>
                <C.icon className="mt-0.5 size-5 shrink-0" />
                <IctMarkdown className="prose-nd max-w-none text-[15px] [&>*:first-child]:mt-0">{b.md}</IctMarkdown>
              </aside>
            );
          }
          case "levels":
            return (
              <div key={i} className="grid gap-2 md:grid-cols-3">
                {(
                  [
                    ["১. মূল ধারণা", b.basic, "bg-muted/60"],
                    ["২. বিস্তারিত", b.detail, "bg-muted/60"],
                    ["৩. বাস্তব প্রয়োগ", b.practice, "bg-foreground text-background [&_*]:text-background"],
                  ] as const
                ).map(([h, md, cls]) => (
                  <div key={h} className={cn("rounded-2xl p-4", cls)}>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide opacity-70">{h}</p>
                    <IctMarkdown className="prose-nd max-w-none text-[15px] [&>*:first-child]:mt-0">{md}</IctMarkdown>
                  </div>
                ))}
              </div>
            );
          case "table": {
            // Columns of short values stay on one line; a column with sentences wraps, so phones need little or no sideways scrolling.
            const wraps = b.rows[0].map((_, j) => b.rows.some((r) => (r[j] ?? "").length > 18));
            const cell = (j: number) => (wraps[j] ? (b.rows[0].length > 3 ? "min-w-36" : "min-w-28") : "whitespace-nowrap");
            return (
              <figure key={i} className="not-prose">
                {b.caption && <figcaption className="mb-2 text-sm font-bold"><M>{b.caption}</M></figcaption>}
                <div className="nd-scroll-thin overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/60">
                      <tr>
                        {b.rows[0].map((h, k) => (
                          <th key={k} className={cn("px-3 py-2 text-left font-bold", cell(k))}>
                            <M>{h}</M>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.rows.slice(1).map((r, k) => (
                        <Fragment key={k}>
                        <tr className="border-t border-border/70 align-top">
                          {r.map((c, j) => (
                            <td key={j} className={cn("break-words px-3 py-2", cell(j), j === 0 && "font-semibold")}>
                              <M>{c}</M>
                            </td>
                          ))}
                        </tr>
                        {b.why?.[k] && (
                          <tr>
                            {/* Stays in view when a wide table is scrolled sideways. */}
                            <td colSpan={r.length} className="px-3 pb-3">
                              <p className="sticky left-3 max-w-[min(100%,calc(100vw-3.75rem))] break-words border-l-2 border-go/50 pl-2.5 leading-relaxed text-foreground/75">
                                <M>{b.why[k]}</M>
                              </p>
                            </td>
                          </tr>
                        )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </figure>
            );
          }
          case "compare":
            return (
              <div key={i} className="grid gap-2 sm:grid-cols-2">
                {[b.left, b.right].map((s, k) => (
                  <div key={k} className={cn("rounded-2xl p-4", k ? "bg-muted/60" : "bg-success-soft/70")}>
                    <p className="mb-1 font-bold"><M>{s.title}</M></p>
                    {md(dotList(s.md))}
                    {b.why?.[k] && <p className="mt-2 border-l-2 border-go/50 pl-2.5 text-sm leading-relaxed text-foreground/75"><M>{b.why[k]}</M></p>}
                  </div>
                ))}
              </div>
            );
          case "steps":
            return (
              <div key={i} className="not-prose rounded-3xl bg-card p-4 shadow-soft">
                <p data-title className="mb-2 font-bold"><M>{b.title}</M></p>
                <ol className="flex flex-col gap-1.5">
                  {b.items.map((s, k) => (
                    <li key={k}>
                      <details className="group rounded-2xl bg-muted/50" open={k === 0}>
                        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                          <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs text-background">{formatNumber(k + 1, locale)}</span>
                          <span className="flex-1"><M>{s.title}</M></span>
                          <ChevronDown className="size-4 transition group-open:rotate-180" />
                        </summary>
                        <div className="break-words px-3 pb-3 pl-11">{md(s.md)}</div>
                      </details>
                    </li>
                  ))}
                </ol>
              </div>
            );
          case "def": {
            // The defined term is marked where the sentence names it ("… তাকে <term> বলে"), so the key words stand out.
            const core = b.term.split(" (")[0].trim();
            const at = core.length > 1 ? b.md.lastIndexOf(core) : -1;
            // An ending joined to the term (রেজিস্টার + ে) stays with it: a vowel sign can't stand alone.
            const end = at + core.length + (/^[\u0980-\u09E3]*/.exec(b.md.slice(at + core.length))?.[0].length ?? 0);
            const text = at >= 0 && !b.md.slice(Math.max(0, at - 2), at).includes("[") ? `${b.md.slice(0, at)}[${b.md.slice(at, end)}](mark:yellow)${b.md.slice(end)}` : b.md;
            return (
              <div key={i} className="not-prose relative overflow-hidden rounded-3xl border border-primary/15 bg-primary/[0.045] p-4 sm:p-5">
                <span className="absolute inset-y-0 left-0 w-1.5 bg-primary" aria-hidden />
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary">
                  <BookOpenCheck className="size-3.5" /> {Q.definition}
                </p>
                <p className="mt-1 font-display text-xl font-bold leading-tight">
                  {b.term}
                  {b.en && <span className="ml-2 text-sm font-semibold italic text-muted-foreground">({b.en})</span>}
                </p>
                <div className="mt-2">{md(text, "text-[15.5px] leading-[1.85]")}</div>
              </div>
            );
          }
          case "keys":
            return (
              <div key={i} className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-5">
                <p className="flex items-center gap-2 font-bold">
                  <ListChecks className="size-5" /> {b.title ?? Q.keyPoints}
                </p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {b.items.map((x, k) => (
                    <li key={k} className="flex gap-2.5 rounded-2xl bg-muted/50 px-3 py-2.5 text-[15px] leading-snug">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success text-[11px] font-bold text-background">✓</span>
                      <span><M>{x}</M></span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          case "formula":
            return (
              <div key={i} className="not-prose rounded-3xl bg-foreground p-5 text-background sm:p-6">
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide opacity-70">
                  <Sigma className="size-4" /> {b.title}
                </p>
                <p className={cn("mt-2 py-1 font-semibold", b.wrap ? "text-lg leading-relaxed sm:text-xl" : "nd-scroll-thin overflow-x-auto whitespace-nowrap text-xl sm:text-2xl")}><M>{b.expr}</M></p>
                {b.parts && (
                  <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                    {b.parts.map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <dt className="font-bold"><M>{k}</M></dt>
                        <dd className="opacity-80">= <M>{v}</M></dd>
                      </div>
                    ))}
                  </dl>
                )}
                {b.md && <div className="mt-3 [&_*]:!text-background">{md(b.md, "opacity-90")}</div>}
              </div>
            );
          case "flow":
            return (
              <figure key={i} className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-5">
                {b.title && <figcaption data-title className="mb-3 font-bold">{b.title}</figcaption>}
                {/* Phones: a compact vertical timeline; computers: connected cards in a row. */}
                <ol className="relative ml-1 flex flex-col gap-3 border-l-2 border-dashed border-border pl-5 md:hidden">
                  {b.steps.map((st, k) => (
                    <li key={k} className="relative">
                      <span className="absolute -left-[2.05rem] top-0 grid size-7 place-items-center rounded-full bg-foreground text-xs font-bold text-background ring-4 ring-card">{formatNumber(k + 1, locale)}</span>
                      <p className="text-[15px] font-bold leading-snug"><M>{st.title}</M></p>
                      {st.md && <p className="text-sm leading-snug text-muted-foreground"><M>{st.md}</M></p>}
                      {b.why?.[k] && <p className="mt-0.5 text-sm leading-relaxed text-foreground/75"><M>{b.why[k]}</M></p>}
                    </li>
                  ))}
                </ol>
                {/* Explained steps need width for their text: two in a row, the numbers give the order. */}
                <ol className={cn("hidden items-stretch gap-2", b.why ? "md:grid md:grid-cols-2" : "md:flex")}>
                  {b.steps.map((st, k) => (
                    <li key={k} className="flex flex-1 items-center gap-2">
                      <div className={cn("h-full w-full flex-1 rounded-2xl border border-border bg-background p-3", !b.why && "text-center")}>
                        <span className={cn("mb-1 grid size-7 place-items-center rounded-full bg-foreground text-xs font-bold text-background", !b.why && "mx-auto")}>{formatNumber(k + 1, locale)}</span>
                        <p className="text-sm font-bold leading-snug"><M>{st.title}</M></p>
                        {st.md && <p className="mt-1 text-xs leading-relaxed text-muted-foreground"><M>{st.md}</M></p>}
                        {b.why?.[k] && <p className="mt-1 text-sm leading-relaxed text-foreground/75"><M>{b.why[k]}</M></p>}
                      </div>
                      {!b.why && k < b.steps.length - 1 && <ArrowRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
                    </li>
                  ))}
                </ol>
              </figure>
            );
          case "tabs":
            return <LessonTabs key={i} titles={b.tabs.map((x) => x.title)} panels={b.tabs.map((x, k) => <Fragment key={k}>{md(x.md)}</Fragment>)} />;
          case "reveal":
            return <Reveal key={i} q={<M>{b.q}</M>} answer={md(b.a)} Q={Q} />;
          case "cards":
            return (
              <div key={i} className="not-prose">
                {b.title && <p data-title className="mb-2 px-1 font-bold">{b.title}</p>}
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {b.items.map((c, k) => (
                    <div key={k} className="flex flex-col rounded-2xl bg-card p-4 shadow-soft">
                      {c.tag && <span className="mb-2 self-start rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">{c.tag}</span>}
                      <p className="font-bold leading-snug"><M>{c.title}</M></p>
                      <div className="mt-1 text-muted-foreground">{md(c.md, "text-sm")}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          case "example":
            return (
              <div key={i} className="not-prose overflow-hidden rounded-3xl bg-card shadow-soft">
                <p data-title className="border-b border-border bg-muted/40 px-4 py-3 font-bold sm:px-5"><M>{b.title}</M></p>
                <div className="grid gap-4 p-4 sm:p-5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{Q.given}</p>
                    <p className="mt-1 text-base font-semibold"><M>{b.given}</M></p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{Q.solution}</p>
                    <ol className="mt-1.5 flex flex-col gap-1.5">
                      {b.steps.map((st, k) => (
                        <li key={k} className="flex gap-2.5">
                          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-bold">{formatNumber(k + 1, locale)}</span>
                          <span className="min-w-0 break-words text-[15px] leading-relaxed"><M>{st}</M></span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <p className="rounded-2xl bg-success-soft px-3.5 py-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-success">{Q.answer}</span>
                    <span className="mt-0.5 block text-lg font-bold"><M>{b.answer}</M></span>
                  </p>
                </div>
              </div>
            );
          case "timeline":
            return (
              <figure key={i} className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-5">
                {b.title && <figcaption data-title className="mb-3 font-bold">{b.title}</figcaption>}
                <ol className="relative ml-2 border-l-2 border-border">
                  {b.items.map((x, k) => (
                    <li key={k} className="relative pb-4 pl-5 last:pb-0">
                      <span className="absolute -left-[7px] top-1 size-3 rounded-full border-2 border-background bg-foreground" aria-hidden />
                      <p className="text-xs font-bold tabular-nums text-muted-foreground">{x.when}</p>
                      <p className="text-[15px] leading-snug"><M>{x.what}</M></p>
                    </li>
                  ))}
                </ol>
              </figure>
            );
          case "memory":
            return (
              <aside key={i} className="not-prose relative overflow-hidden rounded-3xl bg-accent-soft/70 p-4 pl-5 sm:p-5 sm:pl-6">
                <span aria-hidden className="pointer-events-none absolute -top-3 right-3 font-display text-[5.5rem] leading-none text-accent/20">”</span>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-accent">
                  <Brain className="size-4" /> {Q.remember}
                </p>
                <div className="relative mt-1 italic">{md(b.md, "text-[15.5px]")}</div>
              </aside>
            );
          case "pics":
            return (
              <figure key={i} className="not-prose">
                {b.title && <figcaption data-title className="mb-2 text-sm font-bold">{b.title}</figcaption>}
                <ul className={cn("grid gap-2.5", b.items.length === 1 ? "grid-cols-1" : b.items.length === 2 || b.items.length === 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
                  {b.items.map((it) => (
                    <li key={it.pic + it.label} className="flex flex-col items-center gap-1.5 rounded-3xl bg-card p-3 text-center shadow-soft">
                      <span className="grid size-24 place-items-center rounded-2xl sm:size-28">
                        <Picture id={it.pic} className="size-[4.75rem] sm:size-[5.5rem]" />
                      </span>
                      <span className="text-[14px] font-bold leading-tight">{it.label}</span>
                      {it.sub && <span className="text-xs leading-snug text-muted-foreground">{it.sub}</span>}
                    </li>
                  ))}
                </ul>
              </figure>
            );
          case "q":
            return <InlineQuestion key={i} q={b.q} seed={`${lesson}:in:${i}`} Q={Q} />;
          case "figure":
            return <Figure key={i} id={b.fig} caption={b.caption} props={b.props} />;
          case "lab":
            return (
              <figure key={i} className="not-prose flex flex-col gap-2">
                {b.caption && <figcaption className="px-1 text-sm font-semibold text-muted-foreground">🧪 {b.caption}</figcaption>}
                <Lab id={b.lab} props={b.props} locale={locale} L={L} lesson={lesson} />
              </figure>
            );
          case "code":
            codeN++;
            if (b.lang === "c" || b.lang === "python")
              return (
                <div key={i} className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
                  <LessonCode lang={b.lang} code={b.code} input={b.input} caption={b.caption} locale={locale} L={L} lesson={lesson} storageKey={`nd.ict.${lesson}.${codeN}`} />
                </div>
              );
            return <Lab key={i} id={b.lang} props={{ sql: b.code }} locale={locale} L={L} lesson={lesson} />;
          case "tricks":
            return (
              <section className="not-prose rounded-3xl bg-success-soft p-4 sm:p-5">
                <h3 className="flex items-center gap-2 font-bold">
                  <Zap className="size-5 text-success" /> {Q.tricks}
                </h3>
                <ul className="mt-2.5 flex flex-col gap-2">
                  {b.items.map((x, k) => (
                    <li key={k} className="flex gap-3 leading-relaxed">
                      <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-success" aria-hidden />
                      <span className="min-w-0 break-words"><M>{x}</M></span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          case "exam":
            return (
              <section className="not-prose rounded-3xl bg-warning-soft p-4 sm:p-5">
                <h3 className="flex items-center gap-2 font-bold">
                  <ClipboardCheck className="size-5" /> {Q.examTitle}
                </h3>
                <ul className="mt-2.5 flex flex-col gap-2">
                  {b.items.map((x, k) => (
                    <li key={k} className="flex gap-3 leading-relaxed">
                      <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-foreground" aria-hidden />
                      <span className="min-w-0 break-words"><M>{x}</M></span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          case "words":
            return <WordCards title={b.title} items={b.items} locale={locale} />;
          case "passage":
            return (
              <section className="not-prose rounded-3xl border border-border p-4 sm:p-5">
                <h3 className="flex items-start gap-2 font-bold" lang="en">
                  <BookOpen className="mt-0.5 size-5 shrink-0" /> {b.title}
                </h3>
                <div lang="en" className="mt-3 flex flex-col gap-3 text-[16px] leading-[1.75]">
                  {b.paras.map((p, k) => <p key={k} className="whitespace-pre-line">{p}</p>)}
                </div>
                {b.note && <p className="mt-3 text-[13px] text-muted-foreground">{b.note}</p>}
              </section>
            );
          case "written":
            return (
              <section className="not-prose">
                <h3 className="mb-2 flex items-center gap-2 px-1 font-bold">
                  <PencilLine className="size-5" /> {b.title ?? Q.writtenTitle}
                </h3>
                <div className="divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
                  {b.items.map((x, k) => (
                    <details key={k} className="group">
                      <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-relaxed"><M>{x.q}</M></span>
                          <span className="text-[13px] text-muted-foreground">{x.tag ?? Q.writtenKinds[(x.m ?? 1) - 1]}</span>
                        </span>
                        <ChevronDown className="mt-1.5 size-4 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                      </summary>
                      <div className="break-words px-4 pb-4">{md(x.a)}</div>
                    </details>
                  ))}
                </div>
              </section>
            );
        }
  }
}
