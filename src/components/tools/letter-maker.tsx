"use client";

import { Check, Copy, Trash2 } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import { PdfButton } from "@/components/pdf/pdf";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { buildLetter, FIELDS, letterText, parseSaved, TEMPLATES, type Letter, type LetterLang } from "@/lib/tools/letters";
import { cn } from "@/lib/utils";

const KEY = "nd.letter.v1";
const field = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground/40";
const chip = "inline-flex min-h-9 items-center justify-center rounded-full px-4 py-1.5 text-sm font-semibold transition";

const today = (lang: LetterLang) => new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date());

/** Ready-made formal letters (leave, TC, job application …) in Bangla or English: fill the blanks, print or copy. */
export function LetterMaker({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const T = t.letter;
  const [tpl, setTpl] = useState(TEMPLATES[0].key);
  const [lang, setLang] = useState<LetterLang>(locale);
  const [values, setValues] = useState<Record<string, string>>({});
  const [date, setDate] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const s = parseSaved(JSON.parse(raw));
          setTpl(s.tpl);
          setLang(s.lang);
          setValues(s.values);
        }
      } catch {
        /* start fresh */
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ tpl, lang, values }));
      } catch {
        /* storage blocked */
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [tpl, lang, values, loaded]);

  useEffect(() => {
    if (!copied && !sure) return;
    const id = window.setTimeout(() => {
      setCopied(false);
      setSure(false);
    }, 3000);
    return () => window.clearTimeout(id);
  }, [copied, sure]);

  const template = TEMPLATES.find((x) => x.key === tpl) ?? TEMPLATES[0];
  const letter = useMemo(() => buildLetter(template, lang, values, date.trim() || today(lang)), [template, lang, values, date]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(letterText(letter));
      setCopied(true);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  const clear = () => {
    if (!sure) return setSure(true);
    setSure(false);
    setValues({});
    setDate("");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{T.kind}</span>
          {TEMPLATES.map((x) => (
            <button key={x.key} type="button" aria-pressed={tpl === x.key} onClick={() => setTpl(x.key)} className={cn(chip, "text-left", tpl === x.key ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
              {x[locale]}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{T.letterLang}</span>
            {(["bn", "en"] as LetterLang[]).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={cn(chip, lang === l ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
                {l === "bn" ? "বাংলা" : "English"}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <PdfButton filename={letter.subject.replace(/……………/g, "").trim() || T.short} label={T.pdf} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
              <LetterSheet letter={letter} lang={lang} />
            </PdfButton>
            <button type="button" onClick={() => void copy()} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
              {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />} {copied ? T.copied : T.copy}
            </button>
            <button type="button" onClick={clear} className={cn("inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold hover:bg-muted", sure ? "text-danger" : "text-muted-foreground")}>
              <Trash2 className="size-4" /> {sure ? T.clearSure : T.clear}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-full bg-card p-1 shadow-soft lg:hidden" role="tablist">
        {(["edit", "preview"] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cn("h-10 rounded-full text-sm font-semibold", view === v ? "bg-foreground text-background" : "text-muted-foreground")}>
            {T[v]}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className={cn("flex min-w-0 flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-5", view !== "edit" && "hidden lg:flex")}>
          <h2 className="font-semibold">{T.blanks}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground">
              {T.date}
              <input className={field} value={date} onChange={(e) => setDate(e.target.value)} placeholder={today(lang)} />
            </label>
            {template.fields.map((k) => {
              const f = FIELDS[k];
              const v = values[k] ?? "";
              const on = (s: string) => setValues((o) => ({ ...o, [k]: s }));
              return (
                <label key={k} className={cn("flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground", f.long && "sm:col-span-2")}>
                  {f[locale]}
                  {f.long ? (
                    <textarea className={cn(field, k === "body" ? "min-h-48" : "min-h-20")} value={v} onChange={(e) => on(e.target.value)} placeholder={f.ph?.[lang]} />
                  ) : (
                    <input className={field} value={v} onChange={(e) => on(e.target.value)} placeholder={f.ph?.[lang]} />
                  )}
                </label>
              );
            })}
          </div>
          <p className="rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">{T.tip}</p>
        </section>

        <div className={cn("min-w-0 lg:sticky lg:top-20", view !== "preview" && "hidden lg:block")}>
          <div className="overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-black/5">
            <div className="cv-screen">
              <LetterSheet letter={letter} lang={lang} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The letter page: one markup for the preview and the PDF. */
function LetterSheet({ letter: l, lang }: { letter: Letter; lang: LetterLang }) {
  return (
    <article className="letter" lang={lang}>
      <p className="letter-date">
        {l.dateLabel}: {l.date}
      </p>
      <p className="letter-pre">{l.to}</p>
      <p className="letter-subject">
        <b>{l.subjectLabel}:</b> {l.subject}
      </p>
      <p>{l.greet}</p>
      {l.body.map((p, i) => (
        <p key={i} className="letter-pre">
          {p}
        </p>
      ))}
      <p className="letter-pre letter-close">{l.close}</p>
    </article>
  );
}
