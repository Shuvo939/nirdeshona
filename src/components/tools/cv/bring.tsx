"use client";

import { useRef, useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { Check, CircleAlert, ClipboardPen, CopyPlus, FileUp, Loader2, Mail, Plus, X } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import type { CvText } from "@/lib/i18n/cv-studio";
import { matchCircular } from "@/lib/tools/cv/match";
import type { Doc } from "@/lib/tools/cv/model";
import { cn } from "@/lib/utils";

import { Area, Field, fill, iconBtn, softBtn } from "../base/parts";

/** Same list as lib/browser/read-paper.ts, which is only loaded once there is a file to read. */
const TYPES = ".txt,.md,.docx,.pdf,application/pdf,image/jpeg,image/png,image/webp";
export type Read = { name: string; text: string; seen: boolean };

/** A button, or a place to drop on, that reads a Word file, a PDF, a text or a photo on this device. */
function PaperFile({ onRead, T, className }: { onRead: (r: Read) => void; T: CvText; className?: string }) {
  const B = T.bring;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const take = async (f?: File) => {
    if (!f || busy !== null) return;
    setBusy(0);
    setError("");
    try {
      const { readPaper } = await import("@/lib/browser/read-paper");
      onRead(await readPaper(f, setBusy));
    } catch (e) {
      const why = (e as Error).message;
      setError(B.fail[why as keyof typeof B.fail] ?? B.fail.type);
    }
    setBusy(null);
  };
  return (
    <div className={className}>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.dataTransfer.types.includes("Files") && (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), void take(e.dataTransfer.files[0]))}
        className={cn("flex min-h-24 w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border p-4 text-center transition hover:border-foreground/40 hover:bg-muted/60 disabled:opacity-70", over && "border-foreground bg-muted")}
      >
        {busy !== null ? <Loader2 className="size-6 animate-spin" /> : <FileUp className="size-6" />}
        <span className="text-sm font-semibold" aria-live="polite">{busy === null ? B.pick : busy > 0 ? `${B.reading} ${busy}%` : B.reading}</span>
        <span className="text-xs text-muted-foreground">{B.types}</span>
      </button>
      <input ref={input} type="file" accept={TYPES} className="hidden" data-cv-paper onChange={(e) => (void take(e.target.files?.[0]), (e.target.value = ""))} />
      {error && <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-danger"><CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}</p>}
    </div>
  );
}

/** An old CV becomes a new file here, every word in its place. */
export function BringSheet({ open, onClose, onRead, T }: { open: boolean; onClose: () => void; onRead: (r: Read) => void; T: CvText }) {
  const B = T.bring;
  const [text, setText] = useState("");
  return (
    <Overlay open={open} onClose={onClose} side="bottom" title={B.title} closeLabel={T.bar.close}>
      <div className="flex flex-col gap-4 p-4" data-cv-bring>
        <PaperFile onRead={onRead} T={T} />
        <Field label={B.paste}>
          <Area value={text} onChange={(e) => setText(e.target.value)} rows={4} className="max-h-60" />
        </Field>
        {text.trim().length > 20 && <button type="button" onClick={() => onRead({ name: "", text, seen: false })} className="h-11 rounded-xl bg-foreground px-5 text-sm font-semibold text-background">{B.go}</button>}
        <p className="text-xs leading-relaxed text-muted-foreground">{B.note}</p>
      </div>
    </Overlay>
  );
}

/** Said once above the form after an old CV was read: what to look at. */
export function Brought({ rest, seen, onRest, onClose, T }: { rest: boolean; seen: boolean; onRest: () => void; onClose: () => void; T: CvText }) {
  const B = T.bring;
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4" data-cv-brought>
      <Check className="mt-0.5 size-5 shrink-0 text-success" />
      <div className="min-w-0 flex-1 text-sm leading-relaxed">
        <p className="font-semibold">{B.done}</p>
        <p className="text-muted-foreground">{seen ? B.seen : B.check}</p>
        {rest && <button type="button" onClick={onRest} className="mt-1 min-h-11 font-semibold underline underline-offset-4 lg:min-h-8">{B.rest}</button>}
      </div>
      <button type="button" className={cn(iconBtn, "-mr-2 -mt-2")} aria-label={T.bar.close} onClick={onClose}><X className="size-4" /></button>
    </div>
  );
}

/** The CV beside a job's circular: what is asked, what is on the CV, and what the person can say they know. */
export function MatchSheet({ open, onClose, doc, text, setText, onAdd, onCopy, onLetter, num, T }: { open: boolean; onClose: () => void; doc: Doc; text: string; setText: (t: string) => void; onAdd: (word: string) => void; onCopy: (post: string) => void; onLetter: (post: string, company: string) => void; num: (n: number) => string; T: CvText }) {
  const M = T.match;
  const m = matchCircular(text, doc);
  const asked = text.trim().length > 20;
  const missing = m.skills.filter((s) => !s.have);
  const have = m.skills.filter((s) => s.have);
  return (
    <Overlay open={open} onClose={onClose} side="bottom" title={M.title} closeLabel={T.bar.close}>
      <div className="flex flex-col gap-5 p-4" data-cv-match>
        <div className="flex flex-col gap-3">
          <Field label={M.paste}>
            <Area value={text} onChange={(e) => setText(e.target.value)} rows={4} className="max-h-48" />
          </Field>
          {!text.trim() && <PaperFile onRead={(r) => setText(r.text)} T={T} />}
        </div>
        {asked && (
          <>
            {(m.post || m.company) && <p className="text-sm"><b className="text-base font-bold">{m.post || m.company}</b>{m.post && m.company && <span className="block text-muted-foreground">{m.company}</span>}</p>}
            {m.percent === null ? (
              <p className="rounded-2xl border border-border p-4 text-sm text-muted-foreground">{M.none}</p>
            ) : (
              <section aria-labelledby="cv-skills">
                <h3 id="cv-skills" className="text-sm font-semibold">{fill(M.score, { all: num(m.skills.length), n: num(have.length) })}</h3>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted" data-cv-percent={m.percent}><span className={cn("block h-full rounded-full transition-[width]", m.percent >= 70 ? "bg-success" : "bg-amber-500")} style={{ width: `${m.percent}%` }} /></span>
                {missing.length > 0 && (
                  <>
                    <p className="mt-4 text-sm text-muted-foreground">{M.missing}</p>
                    <ul className="mt-2 flex flex-wrap gap-2" data-cv-missing>
                      {missing.map((s) => (
                        <li key={s.word}><button type="button" onClick={() => (onAdd(s.word), toast(fill(M.added, { word: s.word })))} aria-label={fill(M.add, { word: s.word })} title={fill(M.add, { word: s.word })} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-dashed border-foreground/40 px-3 text-sm font-medium hover:bg-muted lg:min-h-9"><Plus className="size-4" /> {s.word}</button></li>
                      ))}
                    </ul>
                  </>
                )}
                {have.length > 0 && (
                  <>
                    <p className="mt-4 text-sm text-muted-foreground">{M.have}</p>
                    <ul className="mt-2 flex flex-wrap gap-2" data-cv-have>
                      {have.map((s) => <li key={s.word} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-muted px-3 text-sm font-medium"><Check className="size-4 text-success" /> {s.word}</li>)}
                    </ul>
                  </>
                )}
              </section>
            )}
            {m.wants.length > 0 && (
              <section aria-labelledby="cv-wants">
                <h3 id="cv-wants" className="text-sm font-semibold">{M.wants}</h3>
                <dl className="mt-2 divide-y divide-border rounded-2xl border border-border">
                  {m.wants.map((w) => (
                    <div key={w.about + w.line} className="grid gap-0.5 px-4 py-2.5 text-sm sm:grid-cols-[8rem_1fr] sm:gap-3">
                      <dt className="font-medium text-muted-foreground">{M.about[w.about]}</dt>
                      <dd className="leading-relaxed">{w.line}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              <Act icon={<CopyPlus className="size-4" />} onClick={() => onCopy(m.post)}>{M.copy}</Act>
              <Act icon={<Mail className="size-4" />} onClick={() => onLetter(m.post, m.company)}>{M.letter}</Act>
            </div>
          </>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">{M.note}</p>
      </div>
    </Overlay>
  );
}
const Act = ({ icon, onClick, children }: { icon: ReactNode; onClick: () => void; children: ReactNode }) => <button type="button" onClick={onClick} className={cn(softBtn, "h-auto min-h-11 py-2 lg:h-auto")}>{icon} {children}</button>;

/** The way in, above the form. */
export function MatchButton({ onClick, T }: { onClick: () => void; T: CvText }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2 text-left transition hover:bg-muted/60" data-cv-match-open>
      <ClipboardPen className="size-5 shrink-0" />
      <span className="min-w-0"><span className="block text-sm font-semibold">{T.match.title}</span><span className="block text-xs text-muted-foreground">{T.match.open}</span></span>
    </button>
  );
}
