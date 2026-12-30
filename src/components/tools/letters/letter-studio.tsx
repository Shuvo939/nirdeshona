"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { toast } from "@/components/community/toast";
import { Check, ClipboardCopy, FileDown, FileText, Loader2, PenLine, Redo2, RotateCcw, Undo2 } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { confirmNow } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { useHistory } from "@/lib/browser/history";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import type { LetterText } from "@/lib/i18n/letter-studio";
import { FONT_IDS, GAP, SIZE } from "@/lib/tools/cv/model";
import { readShelf } from "@/lib/tools/cv/store";
import { blanksOf, framed, letterDoc, LETTERS_KEY, LOOK, plain, readLetters, today, written, type LetterLang, type LetterLook, type Letters, type Ready, type Text } from "@/lib/tools/letters/build";
import { FIELDS, type FrameId } from "@/lib/tools/letters/frames";
import { letterPath } from "@/lib/tools/letters";
import { cn } from "@/lib/utils";

import { MakeBar, MakeTabs, PaperLang, SaveRow, type MakeView } from "../base/make-bar";
import { Area, Field, iconBtn, Input, Slider, softBtn } from "../base/parts";
import { AiHelp, ApplicationButton, AskProvider, PolishButton, type Ask } from "../cv/ai-help";
import { Fit, FONT, usePages } from "../cv/sheet";

type Work = { lang: LetterLang; date: string; own: Text | null; values: Letters["values"]; look: LetterLook };
const PAGE_CSS = "@media print{@page{size:A4;margin:0}}";
const fileOf = (s: string) => s.replace(/…+/g, "").replace(/[\\/:*?"<>|\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
const read = () => readLetters((k) => localStorage.getItem(k));

/** One ready letter: its blanks at the right, the paper beside them. What is typed is kept on this device and fills the other letters too. */
export function LetterStudio({ id, name, ready, frame, locale, T, C }: { id: string; name: string; ready: Ready; frame: FrameId; locale: Locale; T: LetterText; C: CvText }) {
  const work = useHistory<Work>(() => ({ lang: locale, date: "", own: null, values: { bn: {}, en: {} }, look: LOOK }));
  const { lang, date, own, look } = work.now;
  const values = work.now.values[lang];
  const user = useAccount().user;
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<"" | "saved" | "failed">("");
  const [view, setView] = useState<MakeView>("write");
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);

  const base = useMemo(() => framed(ready[lang], frame, lang), [ready, frame, lang]);
  const text = useMemo(() => own ?? written(base, values), [own, base, values]);
  const doc = useMemo(() => letterDoc(id, text, date, lang, look), [id, text, date, lang, look]);
  const pages = usePages(doc);
  const blanks = useMemo(() => blanksOf(base), [base]);
  const mine = blanks.filter((k) => FIELDS[k].me);
  const its = blanks.filter((k) => !FIELDS[k].me);

  /* ---- keeping */
  const openRef = useRef(work.open);
  const saved = useRef<Work | null>(null);
  useEffect(() => {
    queueMicrotask(() => {
      let first: Work = { lang: locale, date: today(locale), own: null, values: { bn: {}, en: {} }, look: LOOK };
      try {
        const all = read();
        const kept = all.docs[id];
        first = { lang: kept?.lang ?? locale, date: kept ? kept.date || (kept.at === 1 ? today(kept.lang) : "") : today(locale), own: kept?.own ?? null, values: all.values, look: all.look };
        // The name and address of the CV made here come along, in the language it was written in.
        const cv = readShelf((k) => localStorage.getItem(k)).docs.filter((d) => d.person.name.trim()).sort((a, b) => b.at - a.at)[0];
        if (cv && !first.values[cv.lang].name) first.values = { ...first.values, [cv.lang]: { ...Object.fromEntries((["name", "phone", "address"] as const).filter((k) => cv.person[k].trim()).map((k) => [k, cv.person[k]])), ...first.values[cv.lang] } };
      } catch {
        /* storage blocked: it still works, only nothing is kept */
      }
      saved.current = first;
      openRef.current(first);
      setLoaded(true);
    });
  }, [id, locale]);

  const keep = (w: Work) => {
    if (saved.current === w) return;
    saved.current = w;
    try {
      const all = read();
      localStorage.setItem(LETTERS_KEY, JSON.stringify({ values: w.values, look: w.look, docs: { ...all.docs, [id]: { lang: w.lang, date: w.date, own: w.own, at: Date.now() } } } satisfies Letters));
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  };
  const now = useRef({ keep, work: work.now });
  useEffect(() => {
    now.current = { keep, work: work.now };
  });
  useEffect(() => {
    if (!loaded || saved.current === work.now) return;
    const t = window.setTimeout(() => now.current.keep(now.current.work), 400);
    return () => window.clearTimeout(t);
  }, [work.now, loaded]);
  useEffect(() => {
    const flush = () => saved.current && now.current.keep(now.current.work);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  /* ---- changes */
  const set = (to: Partial<Work>, tag?: string) => work.set((w) => ({ ...w, ...to }), tag);
  const type = (k: string, v: string) => work.set((w) => ({ ...w, values: { ...w.values, [w.lang]: { ...w.values[w.lang], [k]: v } } }), k);
  const setLook = (to: Partial<LetterLook>, tag?: string) => work.set((w) => ({ ...w, look: { ...w.look, ...to } }), tag);
  const setOwn = (to: Partial<Text>, tag: string) => work.set((w) => (w.own ? { ...w, own: { ...w.own, ...to } } : w), tag);
  const setLang = (l: LetterLang) => l !== lang && work.set((w) => ({ ...w, lang: l, own: null, date: w.date === today(w.lang) ? today(l) : w.date }));
  const askLang = async (l: LetterLang) => {
    if (l === lang) return;
    // One's own version is in one language only.
    if (own && !(await confirmNow({ title: T.toReadyAsk, text: T.toReadyText, confirmLabel: T.toReady }, locale))) return;
    setLang(l);
  };
  const toReady = async () => {
    if (await confirmNow({ title: T.toReadyAsk, text: T.toReadyText, confirmLabel: T.toReady }, locale)) set({ own: null });
  };
  const startOver = async () => {
    if (!(await confirmNow({ title: T.startAsk, text: T.startText, confirmLabel: T.startOver }, locale))) return;
    work.set((w) => ({ ...w, own: null, date: today(w.lang), values: { ...w.values, [w.lang]: Object.fromEntries(Object.entries(w.values[w.lang]).filter(([k]) => !its.includes(k))) } }));
  };

  /* ---- taking it home */
  const file = fileOf(text.subject) || name;
  const pdf = () => (setSaving(false), setPrinting(true));
  const word = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { docx, DOCX_TYPE } = await import("@/lib/tools/cv/docx");
      saveFile(docx(doc), `${file}.docx`, DOCX_TYPE);
      setSaving(false);
    } catch {
      toast(C.save.wordFail);
    }
    setBusy(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plain(text, date, lang));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
      setSaving(false);
      toast(T.copied);
    } catch {
      /* clipboard blocked */
    }
  };

  const input = (k: string) => {
    const f = FIELDS[k];
    const v = values[k] ?? "";
    const hint = ready[lang].hints?.[k] ?? f.ph?.[lang];
    return (
      <Field key={k} label={f[locale]} className={f.long ? "sm:col-span-2 lg:col-span-1 xl:col-span-2" : undefined}>
        {f.long ? <Area data-blank={k} lang={lang} value={v} maxLength={4000} placeholder={hint} onChange={(e) => type(k, e.target.value)} className={k === "body" ? "min-h-40" : "min-h-20"} /> : <Input data-blank={k} lang={lang} value={v} maxLength={300} placeholder={hint} onChange={(e) => type(k, e.target.value)} />}
        {f.long && k !== "purpose" && <PolishButton about={k} headline={fileOf(text.subject).slice(0, 200)} text={v} lang={lang} apply={(x) => type(k, x)} T={C} />}
      </Field>
    );
  };
  const group = "grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2";
  const h2 = "text-sm font-semibold";
  const percent = (n: number) => `${new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(n)}%`;

  return (
    <AskProvider value={setAsk}>
      <div data-letter={id} data-ready={loaded || undefined}>
        {pages.ruler}
        {printing && (
          <PdfDocument filename={file} onDone={() => setPrinting(false)}>
            <style>{PAGE_CSS}</style>
            {pages.draw()}
          </PdfDocument>
        )}

        <div className="mb-3 flex items-center gap-1 rounded-2xl bg-card p-1.5 shadow-soft lg:mb-4">
          <p className="min-w-0 flex-1 truncate px-2.5 text-xs text-muted-foreground" role={status === "failed" ? "alert" : undefined}>
            {status === "failed" ? <span className="text-danger">{C.bar.failed}</span> : status && <span className="flex items-center gap-1"><Check className="size-3.5 text-success" /> {C.bar.saved}</span>}
          </p>
          <button type="button" className={iconBtn} disabled={!work.canUndo} onClick={work.undo} aria-label={C.bar.undo} title={C.bar.undo}><Undo2 className="size-5" /></button>
          <button type="button" className={iconBtn} disabled={!work.canRedo} onClick={work.redo} aria-label={C.bar.redo} title={C.bar.redo}><Redo2 className="size-5" /></button>
          <button type="button" className={iconBtn} onClick={() => void startOver()} aria-label={T.startOver} title={T.startOver}><RotateCcw className="size-5" /></button>
          <button type="button" className={cn(softBtn, "ml-1 max-lg:hidden")} onClick={() => void copy()}>{copied ? <Check className="size-4 text-success" /> : <ClipboardCopy className="size-4" />} {T.copy}</button>
          <button type="button" className={cn(softBtn, "max-lg:hidden")} disabled={busy} onClick={() => void word()}><FileText className="size-4" /> {C.bar.word}</button>
          <button type="button" className="hidden h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 lg:inline-flex" disabled={printing} onClick={pdf}>
            {printing ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} {C.bar.pdf}
          </button>
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_25rem]">
          <section aria-label={C.preview} data-letter-pages={pages.count} className={cn("min-w-0", view === "write" && "max-lg:hidden", view === "design" && "max-lg:mx-auto max-lg:mb-4 max-lg:w-[72%]")}>
            <Fit>
              <div className="flex flex-col gap-[6mm] [&>article]:rounded-[1.5mm] [&>article]:shadow-[0_1px_6px_rgb(0_0_0/0.14)]">{pages.draw()}</div>
            </Fit>
          </section>

          <div className={cn("min-w-0 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:flex lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:flex-col lg:rounded-3xl lg:bg-card lg:shadow-soft", view === "page" && "max-lg:hidden")}>
            <MakeTabs view={view} setView={setView} tabs={T.tabs} />
            <div className="max-lg:rounded-3xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-4">
              {view === "design" ? (
                <div className="flex flex-col gap-5">
                  <section aria-label={T.font} className="grid grid-cols-2 gap-2">
                    {FONT_IDS.map((f) => (
                      <button key={f} type="button" aria-pressed={look.font === f} onClick={() => setLook({ font: f })} className="min-h-12 rounded-xl border border-border px-3 text-left text-base transition hover:bg-muted aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground" style={{ fontFamily: FONT[f] }}>
                        {C.look.fonts[f]}
                      </button>
                    ))}
                  </section>
                  <Slider label={T.size} value={look.size} range={SIZE} rest={100} shown={percent(look.size)} onChange={(size) => setLook({ size }, "size")} reset={T.usual} />
                  <Slider label={T.gap} value={look.gap} range={GAP} step={5} rest={100} shown={percent(look.gap)} onChange={(gap) => setLook({ gap }, "gap")} reset={T.usual} />
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  <PaperLang label={T.lang} lang={lang} onChange={(l) => void askLang(l)} />
                  {own ? (
                    <section aria-label={T.mine} className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className={h2}>{T.mine}</h2>
                        <button type="button" onClick={() => void toReady()} className={softBtn}>{T.toReady}</button>
                      </div>
                      <Field label={T.date}><Input lang={lang} value={date} maxLength={60} placeholder={T.dateNone} onChange={(e) => set({ date: e.target.value }, "date")} /></Field>
                      <Field label={T.to}><Area lang={lang} value={own.to} maxLength={1000} className="min-h-20" onChange={(e) => setOwn({ to: e.target.value }, "to")} /></Field>
                      <Field label={T.subject}><Input lang={lang} value={own.subject} maxLength={500} onChange={(e) => setOwn({ subject: e.target.value }, "subject")} /></Field>
                      <Field label={T.hello}><Input lang={lang} value={own.hello} maxLength={200} onChange={(e) => setOwn({ hello: e.target.value }, "hello")} /></Field>
                      <Field label={T.body}><Area data-own-body lang={lang} value={own.body} maxLength={12000} className="min-h-64" onChange={(e) => setOwn({ body: e.target.value }, "body")} /></Field>
                      <Field label={T.bye}><Area lang={lang} value={own.bye} maxLength={1000} className="min-h-20" onChange={(e) => setOwn({ bye: e.target.value }, "bye")} /></Field>
                    </section>
                  ) : (
                    <>
                      {its.length > 0 && (
                        <section aria-label={T.letter} className="flex flex-col gap-3">
                          <h2 className={h2}>{T.letter}</h2>
                          <div className={group}>
                            <Field label={T.date}><Input lang={lang} value={date} maxLength={60} placeholder={T.dateNone} onChange={(e) => set({ date: e.target.value }, "date")} /></Field>
                            {its.map(input)}
                          </div>
                          {blanks.includes("body") && <ApplicationButton about={fileOf(text.subject)} to={values.head ?? ""} lang={lang} apply={(x) => type("body", x)} T={C} />}
                        </section>
                      )}
                      {mine.length > 0 && (
                        <section aria-label={T.you} className="flex flex-col gap-3">
                          <div>
                            <h2 className={h2}>{T.you}</h2>
                            <p className="text-xs text-muted-foreground">{T.youHint}</p>
                          </div>
                          <div className={group}>{mine.map(input)}</div>
                        </section>
                      )}
                      <button type="button" onClick={() => set({ own: written(base, values) })} className="flex min-h-14 items-center gap-3 rounded-2xl border border-border p-3 text-left hover:bg-muted">
                        <PenLine className="size-5 shrink-0 text-muted-foreground" />
                        <span>
                          <span className="block text-sm font-semibold">{T.whole}</span>
                          <span className="block text-xs text-muted-foreground">{T.wholeText}</span>
                        </span>
                      </button>
                      <p className="text-xs leading-relaxed text-muted-foreground">{T.dots}</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <MakeBar view={view} setView={setView} onSave={() => setSaving(true)} tabs={T.tabs} label={C.preview} />
        <Overlay open={saving} onClose={() => setSaving(false)} side="bottom" title={C.save.title} closeLabel={C.bar.close}>
          <div className="flex flex-col gap-2 p-4">
            <SaveRow icon={FileDown} name={C.bar.pdf} text={C.save.pdfText} onClick={pdf} />
            <SaveRow icon={FileText} name={C.bar.word} text={C.save.wordText} onClick={() => void word()} busy={busy} />
            <SaveRow icon={ClipboardCopy} name={T.copy} text={T.copyText} onClick={() => void copy()} />
          </div>
        </Overlay>
        {ask && <AiHelp ask={ask} onClose={() => setAsk(null)} signedIn={!!user} loginHref={`/${locale}/login?next=${encodeURIComponent(`/${locale}${letterPath(id)}`)}`} locale={locale} T={C} />}
      </div>
    </AskProvider>
  );
}
