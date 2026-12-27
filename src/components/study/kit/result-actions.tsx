"use client";

import { useState, type ReactNode } from "react";

import { rateMyRun, shareMyRun } from "@/app/actions/study-runs";
import { toast } from "@/components/community/toast";
import { ArrowRight, Copy, Link2, Share2, ThumbsDown, ThumbsUp } from "@/components/icons";
import { PdfButton, PdfShell } from "@/components/pdf/pdf";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { formatDate, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { href } from "@/lib/utils";

const pill = "inline-flex h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70";

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    /* no permission: nothing was copied, nothing is claimed */
  }
}

/** Copy, print and share one result. */
export function ResultActions({ lang, runId, shareKey, title, text, pdf, quiz }: { lang: Locale; runId: string | null; shareKey: string | null; title: string; text: string; pdf: ReactNode; quiz?: boolean }) {
  const T = toolText(lang).result;
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(shareKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = key ? `${typeof window === "undefined" ? "" : window.location.origin}${href(lang, `/shared/${key}`)}` : "";

  async function set(on: boolean) {
    if (!runId) return;
    setBusy(true);
    setError(null);
    const r = await shareMyRun(runId, on, lang).catch(() => ({ error: "" }));
    setBusy(false);
    if ("error" in r) return setError(r.error && r.error !== "invalid" ? r.error : toolText(lang).history.failed);
    setKey(r.key);
    if (!on) toast(T.shareEnded);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={pill} onClick={() => void copy(text, T.copied)}>
        <Copy className="size-4" /> {T.copy}
      </button>
      <PdfButton filename={title} label={T.pdf} className={pill}>
        <PdfShell kind={title.slice(0, 60)} footer={<>nirdeshona.com, {formatDate(new Date().toISOString(), lang)}</>}>
          {pdf}
        </PdfShell>
      </PdfButton>
      {runId && (
        <button type="button" className={pill} onClick={() => setOpen(true)} data-share-run>
          <Share2 className="size-4" /> {quiz ? toolText(lang).quiz.challenge : T.share}
        </button>
      )}
      <Overlay open={open} onClose={() => setOpen(false)} side="bottom" title={quiz ? toolText(lang).quiz.challenge : T.shareTitle} closeLabel={toolText(lang).close} z={80}>
        <div className="flex flex-col gap-4 p-5">
          <p className="text-sm leading-relaxed">
            {quiz ? T.shareQuiz : T.shareText}
          </p>
          {error && (
            <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          {key ? (
            <>
              <p className="break-all rounded-2xl bg-muted px-4 py-3 text-sm" data-share-url>
                {url}
              </p>
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-foreground text-sm font-semibold text-background"
                onClick={() => {
                  if (navigator.share && matchMedia("(pointer: coarse)").matches) void navigator.share({ url, title }).catch(() => {});
                  else void copy(url, T.linkCopied);
                }}
              >
                <Link2 className="size-4" /> {T.copyLink}
              </button>
              <button type="button" disabled={busy} onClick={() => void set(false)} className="h-11 rounded-full text-sm font-semibold text-danger hover:bg-muted disabled:opacity-50">
                {T.shareOff}
              </button>
            </>
          ) : (
            <button type="button" disabled={busy} onClick={() => void set(true)} className="h-12 rounded-full bg-foreground text-sm font-semibold text-background disabled:opacity-50" data-share-on>
              {T.shareOn}
            </button>
          )}
        </div>
      </Overlay>
    </div>
  );
}

/** "Was this useful?", and the way to tell us what was wrong. */
export function Useful({ lang, runId, helpful }: { lang: Locale; runId: string; helpful: boolean | null }) {
  const T = toolText(lang).result;
  const [said, setSaid] = useState(helpful);
  const say = (v: boolean) => {
    setSaid(v);
    void rateMyRun(runId, v).catch(() => {});
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" data-useful>
      {said === null ? (
        <>
          <span className="mr-1 text-muted-foreground">{T.useful}</span>
          <button type="button" onClick={() => say(true)} className={pill}>
            <ThumbsUp className="size-4" /> {T.yes}
          </button>
          <button type="button" onClick={() => say(false)} className={pill}>
            <ThumbsDown className="size-4" /> {T.no}
          </button>
        </>
      ) : (
        <p role="status" className="text-muted-foreground">
          {T.thanks}{" "}
          {!said && (
            <Link href={href(lang, "/contact?topic=report&page=" + encodeURIComponent(location.pathname))} className="font-semibold text-foreground underline underline-offset-2">
              {T.wrong}
            </Link>
          )}
        </p>
      )}
    </div>
  );
}

export type Step = { icon: ReactNode; label: string; href?: string; onClick?: () => void };
/** Two or three things to do with this result. */
export function NextSteps({ lang, steps }: { lang: Locale; steps: Step[] }) {
  if (!steps.length) return null;
  const row = "flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-semibold hover:bg-muted";
  return (
    <section className="rounded-3xl bg-card p-3 shadow-soft">
      <h2 className="px-3 pb-1 pt-2 text-sm font-semibold text-muted-foreground">{toolText(lang).result.next}</h2>
      <ul>
        {steps.map((s) => {
          const inner = (
            <>
              {s.icon} <span className="min-w-0 flex-1">{s.label}</span> <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </>
          );
          return (
            <li key={s.label}>
              {s.href ? (
                <Link href={s.href} onClick={s.onClick} className={row}>
                  {inner}
                </Link>
              ) : (
                <button type="button" onClick={s.onClick} className={row}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
