"use client";

import { useRef, useState, type FormEvent } from "react";

import { myNoteTexts, textOfLink } from "@/app/actions/study-material";
import { FileText, Link2, NotebookPen } from "@/components/icons";
import { PhotoText } from "@/components/photo/photo-text";
import { Overlay } from "@/components/ui/sheet";
import { pdfPageCount, pdfText } from "@/lib/browser/pdf-text";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { FILE_MAX, readability, repairBangla } from "@/lib/pdfchat/rules";

import { field } from "./text-box";

type Note = Awaited<ReturnType<typeof myNoteTexts>>[number];
const chip = "inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-xs font-semibold hover:bg-border/70";
const main = "h-12 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50";

/** Ways to bring study text in without typing it: a photo, their course notes, a page of this site, pages of a PDF. */
export function SourceBar({ lang, signedIn, max, onText }: { lang: Locale; signedIn: boolean; max: number; onText: (text: string, title?: string) => void }) {
  const S = toolText(lang);
  const T = S.quiz;
  const n = (v: number) => formatNumber(v, lang);
  const [open, setOpen] = useState<"note" | "link" | "pdf" | null>(null);
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdf, setPdf] = useState<{ file: File; pages: number } | null>(null);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(1);
  const [at, setAt] = useState<{ p: number; t: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const close = () => (setOpen(null), setError(null), setAt(null));
  const give = (text: string, title?: string) => (onText(text, title), close());

  function openNotes() {
    setOpen("note");
    setError(null);
    myNoteTexts()
      .then(setNotes)
      .catch(() => setError(S.history.failed));
  }
  async function getLink(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const m = await textOfLink(link).catch(() => null);
    setBusy(false);
    if (!m?.text) return setError(T.linkBad);
    setLink("");
    give(m.text, m.title);
  }
  async function pick(file: File | undefined) {
    if (!file) return;
    setOpen("pdf");
    setPdf(null);
    setError(file.size > FILE_MAX ? T.pdfBig : null);
    if (file.size > FILE_MAX) return;
    try {
      const pages = await pdfPageCount(file);
      setPdf({ file, pages });
      setFrom(1);
      setTo(Math.min(5, pages));
    } catch {
      setError(T.pdfBad);
    }
  }
  async function readPages() {
    if (!pdf) return;
    setError(null);
    setAt({ p: 0, t: to });
    try {
      const got = await pdfText(pdf.file, from, Math.max(from, to), (p, t) => setAt({ p, t }), max);
      const text = repairBangla(got.map((p) => p.text).join("\n")).replace(/[ \t]+/g, " ").trim();
      if (!text || readability(text) !== "ok") throw new Error("unreadable");
      give(text, pdf.file.name.replace(/\.pdf$/i, ""));
    } catch {
      setAt(null);
      setError(T.pdfBad);
    }
  }
  const page = (v: string) => Math.max(1, Math.min(pdf?.pages ?? 1, Math.round(Number(v)) || 1));

  const alert = error && (
    <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger">
      {error}
    </p>
  );
  return (
    <div className="contents" data-sources>
      <PhotoText lang={lang} onText={(t) => onText(t)} />
      <button type="button" className={chip} onClick={() => input.current?.click()}>
        <FileText className="size-4" /> {S.from.pdf}
      </button>
      {signedIn && (
        <>
          <button type="button" className={chip} onClick={openNotes} data-from-notes>
            <NotebookPen className="size-4" /> {S.from.note}
          </button>
          <button type="button" className={chip} onClick={() => (setOpen("link"), setError(null))} data-from-link>
            <Link2 className="size-4" /> {S.from.link}
          </button>
        </>
      )}
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <Overlay open={open === "note"} onClose={close} side="bottom" title={T.noteTitle} closeLabel={S.close} z={80}>
        <div className="p-3 pb-5">
          {alert}
          {!notes ? (
            !error && <div aria-hidden className="h-24 animate-pulse rounded-2xl bg-muted" />
          ) : notes.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">{T.noteNone}</p>
          ) : (
            <ul>
              {notes.map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => give(x.text, x.title)} className="w-full rounded-2xl px-3 py-3 text-left hover:bg-muted">
                    <span className="block text-sm font-semibold">{x.title}</span>
                    <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{x.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Overlay>

      <Overlay open={open === "link"} onClose={close} side="bottom" title={T.linkTitle} closeLabel={S.close} z={80}>
        <form onSubmit={getLink} className="flex flex-col gap-3 p-5">
          <label className="flex flex-col gap-1.5 text-sm">
            {T.linkHint}
            <input value={link} onChange={(e) => setLink(e.target.value)} required maxLength={500} inputMode="url" placeholder="https://nirdeshona.com/…" className={field} />
          </label>
          {alert}
          <button disabled={busy} className={main}>
            {T.linkGet}
          </button>
        </form>
      </Overlay>

      <Overlay open={open === "pdf"} onClose={close} side="bottom" title={T.pdfTitle} closeLabel={S.close} z={80}>
        <div className="flex flex-col gap-3 p-5">
          {pdf && <p className="break-words text-sm font-semibold">{pdf.file.name}</p>}
          {pdf && (
            <fieldset className="flex flex-col gap-2 text-sm">
              <legend className="mb-1.5">{T.pdfPages}</legend>
              <div className="flex items-center gap-3">
                <input type="number" min={1} max={pdf.pages} value={from} onChange={(e) => setFrom(page(e.target.value))} aria-label={T.pdfPages} className={field} />
                <span aria-hidden>–</span>
                <input type="number" min={from} max={pdf.pages} value={Math.max(from, to)} onChange={(e) => setTo(page(e.target.value))} aria-label={T.pdfPages} className={field} />
              </div>
            </fieldset>
          )}
          {!pdf && !error && <div aria-hidden className="h-24 animate-pulse rounded-2xl bg-muted" />}
          {alert}
          {pdf && (
            <button type="button" disabled={!!at} onClick={() => void readPages()} className={main}>
              {at ? T.pdfReading.replace("{p}", n(at.p)).replace("{t}", n(at.t)) : T.linkGet}
            </button>
          )}
        </div>
      </Overlay>
    </div>
  );
}
