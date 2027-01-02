"use client";

import { useEffect, useRef, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";

import { addMyCards } from "@/app/actions/own-cards";
import { toast } from "@/components/community/toast";
import { MATH_PARTS, MD_MATH, tidyTex } from "@/components/content/md-math";
import { BookText, Copy, FileQuestion, ListChecks, LoaderCircle, Repeat, SendHorizontal, Text } from "@/components/icons";
import { VoiceButton } from "@/components/ui/voice-button";
import type { ShelfMsg } from "@/lib/browser/pdf-shelf";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { jobMarkdown, type PageJob, type PdfItem } from "@/lib/pdfchat/jobs";
import { QUESTION_MAX } from "@/lib/pdfchat/rules";
import { cn } from "@/lib/utils";

import { ResultActions, Useful } from "../kit/result-actions";
import { OwnMark } from "@/components/credits/own-line";

const small = "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground";

export function PdfMarkdown({ text }: { text: string }) {
  return (
    <div className="break-words [&_:is(h1,h2,h3)]:mt-3 [&_:is(h1,h2,h3)]:font-bold [&_li]:ml-5 [&_ol]:my-2 [&_ol]:list-decimal [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc">
      <ReactMarkdown remarkPlugins={MD_MATH} components={{ ...MATH_PARTS, a: ({ children }) => <span>{children}</span>, img: () => null }}>
        {tidyTex(text)}
      </ReactMarkdown>
    </div>
  );
}

/** Definitions (open) or questions (the answer behind a tap), each with its page. */
export function PdfItems({ items, quiz, lang, onPage }: { items: PdfItem[]; quiz: boolean; lang: Locale; onPage?: (page: number, item: PdfItem) => void }) {
  const T = toolText(lang).pdf;
  const n = (v: number) => formatNumber(v, lang);
  const chip = (i: PdfItem) => i.page !== null && <PageChip label={T.page.replace("{n}", n(i.page))} onClick={onPage && (() => onPage(i.page!, i))} />;
  return (
    <ul className="mt-3 flex flex-col divide-y divide-border" data-pdf-items>
      {items.map((i) => (
        <li key={i.front} className="py-3">
          {quiz ? (
            <details className="group">
              <summary className="cursor-pointer list-none font-semibold leading-relaxed [&::-webkit-details-marker]:hidden">
                <PdfMarkdown text={i.front} />
                <span className="mt-1 block text-xs font-semibold text-muted-foreground underline underline-offset-4 group-open:hidden">{toolText(lang).cards.show}</span>
              </summary>
              <div className="mt-2 text-[0.95rem] leading-relaxed">
                <PdfMarkdown text={i.back} />
                {chip(i)}
              </div>
            </details>
          ) : (
            <>
              <div className="font-semibold">
                <PdfMarkdown text={i.front} />
              </div>
              <div className="mt-1 text-[0.95rem] leading-relaxed">
                <PdfMarkdown text={i.back} />
              </div>
              {chip(i)}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

function PageChip({ label, onClick }: { label: string; onClick?: () => void }) {
  const look = "mt-2 inline-flex h-9 items-center rounded-full bg-muted px-3 text-xs font-semibold tabular-nums";
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(look, "hover:bg-border/70")} data-pdf-chip>
      {label}
    </button>
  ) : (
    <span className={look}>{label}</span>
  );
}

/** What a job made, laid out for paper. */
export function PdfPrint({ title, text, items }: { title: string; text: string; items: PdfItem[] }) {
  return (
    <>
      <h1 style={{ fontSize: "14pt", fontWeight: 700 }}>{title}</h1>
      <PdfMarkdown text={text} />
      {items.map((i) => (
        <div key={i.front} style={{ marginTop: "8pt", breakInside: "avoid" }}>
          <div style={{ fontWeight: 700 }}>
            <PdfMarkdown text={i.front} />
          </div>
          <PdfMarkdown text={i.back} />
        </div>
      ))}
    </>
  );
}

export type Talk = {
  lang: Locale;
  name: string;
  msgs: ShelfMsg[];
  busy: string | null;
  /** Why nothing can be asked now (no text, still reading, no credits, not signed in); null = go ahead. */
  closed: ReactNode;
  text: string;
  onText: (v: string) => void;
  onAsk: (q: string) => void;
  onJob: (job: PageJob | "quiz") => void;
  onStop: () => void;
  onPage: (page: number, question: string, answer: string) => void;
  onClear?: () => void;
  signedIn: boolean;
  foot?: ReactNode;
};

/** The conversation about a PDF: one-tap jobs on top, answers with their pages, the question box at the bottom. */
export function PdfTalk({ lang, name, msgs, busy, closed, text, onText, onAsk, onJob, onStop, onPage, onClear, signedIn, foot }: Talk) {
  const S = toolText(lang);
  const T = S.pdf;
  const n = (v: number) => formatNumber(v, lang);
  const end = useRef<HTMLLIElement>(null);
  const spoken = useRef("");
  const count = useRef(msgs.length);
  useEffect(() => {
    if (msgs.length <= count.current && !busy) {
      count.current = msgs.length;
      return;
    }
    count.current = msgs.length;
    // A long answer starts at its question, not at its last line.
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs.length, busy]);

  const jobs = [
    ["summary", Text],
    ["terms", BookText],
    ["questions", FileQuestion],
    ["quiz", ListChecks],
  ] as const;
  const keep = (cards: { front: string; back: string }[]) =>
    void addMyCards(cards, "pdf")
      .then((k) => toast(k ? S.quiz.inReview.replace("{n}", n(k)) : S.cards.failed))
      .catch(() => toast(S.cards.failed));

  return (
    <div className="flex min-h-0 flex-col gap-3 lg:h-full" data-pdf-talk>
      <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
        {jobs.map(([job, Icon]) => (
          <button key={job} type="button" disabled={!!busy || !!closed} onClick={() => onJob(job)} className="flex min-h-12 items-center gap-2 rounded-2xl bg-card px-3 text-left text-sm font-semibold leading-tight shadow-soft hover:shadow-hover disabled:opacity-50" data-pdf-job={job}>
            <Icon className="size-[18px] shrink-0" /> {T.jobs[job]}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 lg:overflow-y-auto lg:overscroll-contain lg:rounded-3xl">
        {msgs.length === 0 && !busy ? (
          <div className="rounded-3xl bg-card p-5 shadow-soft">
            <p className="text-sm font-semibold">{T.try}</p>
            <div className="mt-3 flex flex-col items-start gap-2">
              {T.examples.map((x) => (
                <button key={x} type="button" disabled={!!closed} onClick={() => onAsk(x)} className="min-h-11 rounded-2xl bg-muted px-4 py-2 text-left text-sm hover:bg-border/70 disabled:opacity-50">
                  {x}
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{T.selectHint}</p>
          </div>
        ) : (
          <ol className="flex flex-col gap-3 lg:pb-1" aria-live="polite">
            {msgs.map((m, i) => {
              const before = m.role === "assistant" && msgs[i - 1]?.role === "user" ? msgs[i - 1].text : "";
              const title = `${m.job ? `${T.jobs[m.job as PageJob] ?? ""}: ` : ""}${name}`;
              return (
                <li key={i} ref={i === msgs.length - 2 || msgs.length === 1 ? end : undefined} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn("min-w-0 rounded-3xl px-4 py-3 text-[0.95rem] leading-relaxed", m.role === "user" ? "max-w-[88%] bg-foreground text-background" : m.error ? "bg-danger-soft text-sm text-danger" : "w-full bg-card shadow-soft")} role={m.error ? "alert" : undefined}>
                    <span className="sr-only">{m.role === "user" ? T.you : T.assistant}: </span>
                    {m.role === "user" || m.error ? <p className="line-clamp-6 whitespace-pre-wrap break-words">{m.text}</p> : <PdfMarkdown text={m.text} />}
                    <OwnMark show={!!m.own} lang={lang} />
                    {m.items && m.items.length > 0 && <PdfItems items={m.items} quiz={m.job !== "terms"} lang={lang} onPage={(p, it) => onPage(p, it.front, it.back)} />}
                    {m.role === "assistant" && !m.error && (
                      <>
                        {!!m.pages?.length && !m.items?.length && (
                          <p className="flex flex-wrap gap-1.5">
                            {m.pages.map((p) => (
                              <PageChip key={p} label={T.page.replace("{n}", n(p))} onClick={() => onPage(p, before, m.text)} />
                            ))}
                          </p>
                        )}
                        {m.runId !== undefined ? (
                          <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
                            {signedIn && !!m.items?.length && (
                              <button type="button" onClick={() => keep(m.items!)} className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-full bg-foreground px-5 text-sm font-semibold text-background" data-pdf-cards>
                                <Repeat className="size-4" /> {T.toCards}
                              </button>
                            )}
                            <ResultActions lang={lang} runId={m.runId} shareKey={null} title={title} text={jobMarkdown({ answer: m.text, items: m.items ?? [] })} pdf={<PdfPrint title={title} text={m.text} items={m.items ?? []} />} />
                            {m.runId && <Useful lang={lang} runId={m.runId} helpful={null} />}
                          </div>
                        ) : (
                          <div className="-mx-2 mt-1 flex flex-wrap">
                            <button type="button" className={small} onClick={() => void navigator.clipboard.writeText(jobMarkdown({ answer: m.text, items: m.items ?? [] })).then(() => toast(S.result.copied)).catch(() => {})}>
                              <Copy className="size-3.5" /> {S.result.copy}
                            </button>
                            {signedIn && (before || !!m.items?.length) && (
                              <button type="button" className={small} onClick={() => keep(m.items?.length ? m.items : [{ front: before, back: m.text }])}>
                                <Repeat className="size-3.5" /> {T.toCards}
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
            {busy && (
              <li ref={end} className="flex items-center gap-3 rounded-3xl bg-card px-4 py-3 text-sm shadow-soft" data-waiting>
                <LoaderCircle className="size-5 shrink-0 animate-spin text-muted-foreground" />
                <span role="status" className="min-w-0 flex-1">
                  {busy}
                </span>
                <button type="button" onClick={onStop} className="h-10 shrink-0 rounded-full bg-muted px-4 text-xs font-semibold hover:bg-border/70">
                  {S.stop}
                </button>
              </li>
            )}
          </ol>
        )}
      </div>
      <div className="sticky bottom-[calc(var(--tab-bar,4.25rem)+env(safe-area-inset-bottom))] z-20 shrink-0 rounded-3xl bg-card p-3 shadow-float md:bottom-4 lg:static lg:shadow-soft">
        {closed ?? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onAsk(text);
            }}
          >
            <label htmlFor="pdf-q" className="sr-only">
              {T.placeholder}
            </label>
            <div className="flex items-end gap-1.5">
              <textarea
                id="pdf-q"
                value={text}
                maxLength={QUESTION_MAX}
                rows={1}
                onChange={(e) => onText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    onAsk(text);
                  }
                }}
                placeholder={T.placeholder}
                className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-border bg-background px-3 py-2.5 text-[0.95rem] outline-none focus:border-foreground"
              />
              <VoiceButton label={S.voice} submit={false} onStart={() => (spoken.current = text)} onText={(t) => onText((spoken.current.trim() ? `${spoken.current.trimEnd()} ${t}` : t).slice(0, QUESTION_MAX))} />
              <button type="submit" disabled={!!busy || text.trim().length < 2} aria-label={T.ask} className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background disabled:opacity-50">
                <SendHorizontal className="size-4" />
              </button>
            </div>
          </form>
        )}
        {foot && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
            {foot}
            {onClear && msgs.length > 0 && !busy && (
              <button type="button" onClick={onClear} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
                {T.clear}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
