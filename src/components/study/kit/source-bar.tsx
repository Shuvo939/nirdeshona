"use client";

import dynamic from "next/dynamic";
import { useRef, useState, type FormEvent } from "react";

import { myNoteTexts, textOfLink } from "@/app/actions/study-material";
import { FileText, Link2, NotebookPen } from "@/components/icons";
import { PhotoText } from "@/components/photo/photo-text";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";

import { field } from "./text-box";

const PhotoDialog = dynamic(() => import("@/components/photo/photo-dialog").then((m) => m.PhotoDialog), { ssr: false });

type Note = Awaited<ReturnType<typeof myNoteTexts>>[number];
const chip = "inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-xs font-semibold hover:bg-border/70";
const main = "h-12 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50";

/** Ways to bring study text in without typing it: a photo, their course notes, a page of this site, pages of a PDF. */
export function SourceBar({ lang, signedIn, max, onText }: { lang: Locale; signedIn: boolean; max: number; onText: (text: string, title?: string) => void }) {
  const S = toolText(lang);
  const T = S.quiz;
  const [open, setOpen] = useState<"note" | "link" | null>(null);
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const close = () => (setOpen(null), setError(null));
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
  const alert = error && (
    <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger">
      {error}
    </p>
  );
  return (
    <div className="contents" data-sources>
      <PhotoText lang={lang} max={max} onText={(t) => onText(t)} />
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
          setPdf(e.target.files?.[0] ?? null);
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

      {pdf && <PhotoDialog lang={lang} ai hand={false} max={max} start={pdf} onClose={() => setPdf(null)} onText={(t, title) => (setPdf(null), onText(t, title))} />}
    </div>
  );
}
