"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";

import { CreditLine } from "@/components/credits/credit-line";
import { LoaderCircle, ScanText, Sparkles } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { pageJpeg, readOnDevice } from "@/lib/browser/ocr";
import { pagePicture } from "@/lib/browser/pdf-text";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { JOB_CHARS, pageRanges, spread, type PageJob } from "@/lib/pdfchat/jobs";
import type { Chunk } from "@/lib/pdfchat/rules";
import { SURE } from "@/lib/photo/rules";
import { TEXT_MAX as QUIZ_MAX } from "@/lib/quizmaker/rules";

import { field } from "../kit/text-box";
import { ownHeaders, useOwn } from "@/lib/browser/own-ai";
import { ownSay } from "@/lib/i18n/own-ai";

const main = "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50";
const chip = "h-10 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70 aria-pressed:bg-foreground aria-pressed:text-background";

function Range({ label, from, to, max, onChange }: { label: string; from: number; to: number; max: number; onChange: (from: number, to: number) => void }) {
  // Typed freely, corrected on leaving the box: "1" on the way to "12" is not a mistake.
  const box = (v: number, set: (x: number) => void) => (
    <input key={v} type="number" inputMode="numeric" min={1} max={max} defaultValue={v} aria-label={label} onBlur={(e) => set(Math.max(1, Math.min(max, Math.round(Number(e.target.value)) || v)))} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())} className={field} />
  );
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      {box(from, (x) => onChange(x, Math.max(x, to)))}
      <span aria-hidden>–</span>
      {box(to, (x) => onChange(Math.min(from, x), x))}
    </div>
  );
}

/** Which pages a one-tap job reads, what part of them fits, and its price. */
export function PagesDialog({ lang, job, chunks, pages, now, credits, onClose, onGo }: { lang: Locale; job: PageJob | "quiz"; chunks: Chunk[]; pages: number; now: number; credits: { cost: number; left: number; renewsAt: string | null } | null; onClose: () => void; onGo: (text: Chunk[], pages: string) => void }) {
  const own = useOwn("pdf", !!credits);
  const S = toolText(lang);
  const T = S.pdf;
  const n = (v: number) => formatNumber(v, lang);
  const [[from, to], setRange] = useState<[number, number]>([1, pages]);
  const got = spread(chunks, from, to, job === "quiz" ? QUIZ_MAX - 200 : JOB_CHARS);
  const label = from === to ? n(from) : `${n(from)}–${n(to)}`;
  return (
    <Overlay open onClose={onClose} side="bottom" title={T.jobs[job]} closeLabel={S.close} z={80}>
      <div className="flex flex-col gap-4 p-5" data-pdf-pages>
        <p className="text-sm text-muted-foreground">{T.which}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip} aria-pressed={from === 1 && to === pages} onClick={() => setRange([1, pages])}>
            {T.whole}
          </button>
          {pages > 1 && (
            <button type="button" className={chip} aria-pressed={from === now && to === now} onClick={() => setRange([now, now])}>
              {T.thisPage.replace("{n}", n(now))}
            </button>
          )}
        </div>
        {pages > 1 && <Range label={T.which} from={from} to={to} max={pages} onChange={(a, b) => setRange([a, b])} />}
        {!got.chunks.length ? (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {T.noText}
          </p>
        ) : (
          got.share < 0.995 && <p className="rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed">{T.partOf.replace("{p}", n(Math.max(1, Math.round(got.share * 100))))}</p>
        )}
        <button type="button" className={main} disabled={!got.chunks.length || (!!credits && credits.left < credits.cost && !own.goes(true))} onClick={() => onGo(got.chunks, label)} data-pdf-go>
          <Sparkles className="size-4" /> {T.go[job]}
        </button>
        {credits && <CreditLine cost={credits.cost} left={credits.left} renewsAt={credits.renewsAt} lang={lang} tool="pdf" />}
      </div>
    </Overlay>
  );
}

const AT_ONCE = 20;
type Reading = { ai: boolean; p: number; t: number; loading: boolean };

/** Reads pages that are only pictures (scanned, or in an old font): on the device for free, a poor one by AI if they want. */
export function ReadDialog({ lang, doc, unread, now, credits, onClose, onRead, onLeft }: { lang: Locale; doc: PDFDocumentProxy; unread: number[]; now: number; credits: { cost: number; left: number; renewsAt: string | null } | null; onClose: () => void; onRead: (page: number, text: string) => void; onLeft: (left: number) => void }) {
  const S = toolText(lang);
  const T = S.pdf;
  const n = (v: number) => formatNumber(v, lang);
  const first = unread.find((p) => p >= now) ?? unread[0] ?? 1;
  const [[from, to], setRange] = useState<[number, number]>([first, unread.filter((p) => p >= first).slice(0, 5).at(-1) ?? first]);
  const [step, setStep] = useState<Reading | null>(null);
  const [weak, setWeak] = useState<number[]>([]);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);
  const abort = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      run.current++;
      abort.current?.abort();
    },
    [],
  );
  const wanted = unread.filter((p) => p >= from && p <= to).slice(0, AT_ONCE);
  const stop = () => {
    run.current++;
    abort.current?.abort();
    setStep(null);
  };

  async function read(list: number[], ai: boolean) {
    const me = ++run.current;
    const live = () => run.current === me;
    const poor: number[] = [];
    let good = 0;
    setError(null);
    setDone(null);
    for (const [i, p] of list.entries()) {
      setStep({ ai, p: i + 1, t: list.length, loading: !ai && i === 0 });
      try {
        const pic = await pagePicture(doc, p);
        if (!live()) return;
        if (ai) {
          abort.current = new AbortController();
          const res = await fetch("/api/study/photo", { method: "POST", headers: { "content-type": "application/json", ...ownHeaders(credits?.cost) }, body: JSON.stringify({ photo: pageJpeg(pic), hand: false }), signal: abort.current.signal });
          const r = (await res.json().catch(() => ({}))) as { ok?: boolean; text?: string; remaining?: number | null; error?: string };
          if (!live()) return;
          if (typeof r.remaining === "number") onLeft(r.remaining);
          if (r.ok && r.text) {
            onRead(p, r.text);
            good++;
          } else if (r.error === "empty") poor.push(p);
          else {
            const code = r.error === "quota" ? "quota" : r.error === "exam" ? "exam" : res.status === 429 ? "slow" : r.error === "busy" ? "busy" : "unavailable";
            setError(ownSay(lang, r.error) ?? T.errors[code]);
            poor.push(...list.slice(i));
            break;
          }
        } else {
          const r = await readOnDevice(pic, (s) => live() && setStep({ ai, p: i + 1, t: list.length, loading: s.step === "load" }));
          if (!live()) return;
          if (r.text) {
            onRead(p, r.text);
            good++;
          }
          if (r.sure < SURE) poor.push(p);
        }
      } catch {
        if (!live()) return;
        setError(T.readFailed);
        break;
      }
    }
    setStep(null);
    setWeak(poor);
    setDone(good);
  }

  const own = useOwn("scan", !!credits);
  const cost = credits ? credits.cost * weak.length : 0;
  return (
    <Overlay open onClose={onClose} side="bottom" title={T.readTitle} closeLabel={S.close} z={80}>
      <div className="flex flex-col gap-4 p-5" data-pdf-read>
        {step ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <LoaderCircle className="size-8 animate-spin text-muted-foreground" />
            <p role="status" className="font-semibold">
              {step.loading ? T.readLoad : T.readPage.replace("{p}", n(step.p)).replace("{t}", n(step.t))}
            </p>
            <button type="button" onClick={stop} className="h-11 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70">
              {S.cancel}
            </button>
          </div>
        ) : (
          <>
            {done !== null && (
              <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm font-semibold text-success">
                {T.readDone.replace("{n}", n(done))}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                {error}
              </p>
            )}
            {weak.length > 0 && (
              <div className="flex flex-col gap-3 rounded-2xl bg-muted p-4">
                <p className="text-sm leading-relaxed">{T.weak.replace("{p}", pageRanges(weak, n))}</p>
                {credits && (
                  <>
                    <button type="button" disabled={credits.left < cost && !own.goes(true)} onClick={() => void read(weak, true)} className={main}>
                      <Sparkles className="size-4" /> {T.weakAi}
                    </button>
                    <CreditLine cost={cost} left={credits.left} renewsAt={credits.renewsAt} lang={lang} tool="scan" />
                  </>
                )}
              </div>
            )}
            {unread.length > 0 ? (
              <>
                <p className="text-sm leading-relaxed text-muted-foreground">{T.readText.replace("{n}", n(AT_ONCE))}</p>
                <Range label={T.which} from={from} to={to} max={doc.numPages} onChange={(a, b) => setRange([a, b])} />
                <button type="button" className={main} disabled={!wanted.length} onClick={() => void read(wanted, false)} data-pdf-read-go>
                  <ScanText className="size-4" /> {wanted.length ? T.readGo.replace("{n}", n(wanted.length)) : T.readNone}
                </button>
              </>
            ) : (
              <button type="button" className={main} onClick={onClose}>
                {T.readAll}
              </button>
            )}
          </>
        )}
      </div>
    </Overlay>
  );
}
