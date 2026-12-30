"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Check, FileDown, FileText, ImagePlus, Loader2, Redo2, Undo2, X } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { Overlay } from "@/components/ui/sheet";
import { useHistory } from "@/lib/browser/history";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import type { LetterText } from "@/lib/i18n/letter-studio";
import { FONT_IDS, SIZE } from "@/lib/tools/cv/model";
import { today } from "@/lib/tools/letters/build";
import { COVER_COLORS, COVER_KEY, coverBlank, DESIGN_NAME, DESIGNS, newCover, parseCover, type Cover, type CoverField } from "@/lib/tools/letters/cover";
import { cn } from "@/lib/utils";

import { MakeBar, MakeTabs, PaperLang, SaveRow, type MakeView } from "../base/make-bar";
import { Area, chip, Field, fill, iconBtn, Input, Slider, softBtn } from "../base/parts";
import { Fit, FONT } from "../cv/sheet";
import { CoverSheet } from "./cover-sheet";

const PAGE_CSS = "@media print{@page{size:A4;margin:0}}";

/** Made small enough to keep; what is see-through stays so. */
async function logoUrl(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 420 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const png = c.toDataURL("image/png");
  return png.length < 390_000 ? png : c.toDataURL("image/jpeg", 0.8);
}

/** The cover page of an assignment: fill in, pick a design, save as PDF or Word. Everything stays on this device. */
export function CoverStudio({ locale, kinds, T, C }: { locale: Locale; /** The usual kinds of work, in both languages: the paper may be in the other one. */ kinds: Record<"bn" | "en", string[]>; T: LetterText; C: CvText }) {
  const L = T.c;
  const work = useHistory<Cover>(() => newCover(locale));
  const c = work.now;
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<"" | "saved" | "failed">("");
  const [view, setView] = useState<MakeView>("write");
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const openRef = useRef(work.open);
  const last = useRef<Cover | null>(null);
  const kind = kinds[c.lang][0];
  const blank = coverBlank(c);

  useEffect(() => {
    queueMicrotask(() => {
      let first = newCover(locale);
      try {
        const raw = localStorage.getItem(COVER_KEY);
        first = raw ? parseCover(JSON.parse(raw), locale) : { ...first, f: { ...first.f, date: today(locale) } };
      } catch {
        /* start fresh */
      }
      last.current = first;
      openRef.current(first);
      setLoaded(true);
    });
  }, [locale]);
  useEffect(() => {
    if (!loaded || last.current === c) return;
    const save = () => {
      if (last.current === c) return;
      last.current = c;
      try {
        localStorage.setItem(COVER_KEY, JSON.stringify(c));
        setStatus("saved");
      } catch {
        setStatus("failed");
      }
    };
    const t = window.setTimeout(save, 400);
    window.addEventListener("pagehide", save);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pagehide", save);
    };
  }, [c, loaded]);

  const set = (to: Partial<Cover>, tag?: string) => work.set((x) => ({ ...x, ...to }), tag);
  const type = (k: CoverField, v: string) => work.set((x) => ({ ...x, f: { ...x.f, [k]: v } }), k);
  const setLang = (lang: "bn" | "en") =>
    lang !== c.lang &&
    work.set((x) => {
      const at = kinds[x.lang].indexOf(x.f.kind);
      return { ...x, lang, f: { ...x.f, kind: at >= 0 ? kinds[lang][at] : x.f.kind, date: x.f.date === today(x.lang) ? today(lang) : x.f.date } };
    });

  const file = [c.f.kind || kind, c.f.name].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|\n]+/g, " ").slice(0, 80);
  const ready = () => {
    if (blank) toast(C.save.blank);
    return !blank;
  };
  const pdf = () => ready() && (setSaving(false), setPrinting(true));
  const word = async () => {
    if (!ready() || busy) return;
    setBusy(true);
    try {
      const [{ coverDocx }, { DOCX_TYPE }] = await Promise.all([import("@/lib/tools/letters/cover-docx"), import("@/lib/tools/cv/docx")]);
      saveFile(coverDocx(c, kind), `${file}.docx`, DOCX_TYPE);
      setSaving(false);
    } catch {
      toast(C.save.wordFail);
    }
    setBusy(false);
  };

  const input = (k: CoverField, label: string, wide?: boolean) => (
    <Field label={label} className={wide ? "sm:col-span-2 lg:col-span-1 xl:col-span-2" : undefined}>
      <Input data-cover={k} lang={c.lang} value={c.f[k]} maxLength={300} onChange={(e) => type(k, e.target.value)} />
    </Field>
  );
  const group = "grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2";
  const h2 = "mb-2 text-sm font-semibold";
  const small = useDeferredValue(c);

  return (
    <div data-cover-studio data-ready={loaded || undefined}>
      {printing && (
        <PdfDocument filename={file} onDone={() => setPrinting(false)}>
          <style>{PAGE_CSS}</style>
          <CoverSheet cover={c} kind={kind} />
        </PdfDocument>
      )}
      <div className="mb-3 flex items-center gap-1 rounded-2xl bg-card p-1.5 shadow-soft lg:mb-4">
        <p className="min-w-0 flex-1 truncate px-2.5 text-xs text-muted-foreground" role={status === "failed" ? "alert" : undefined}>
          {status === "failed" ? <span className="text-danger">{C.bar.failed}</span> : status && <span className="flex items-center gap-1"><Check className="size-3.5 text-success" /> {C.bar.saved}</span>}
        </p>
        <button type="button" className={iconBtn} disabled={!work.canUndo} onClick={work.undo} aria-label={C.bar.undo} title={C.bar.undo}><Undo2 className="size-5" /></button>
        <button type="button" className={iconBtn} disabled={!work.canRedo} onClick={work.redo} aria-label={C.bar.redo} title={C.bar.redo}><Redo2 className="size-5" /></button>
        <button type="button" className={cn(softBtn, "ml-1 max-lg:hidden")} disabled={busy} onClick={() => void word()}><FileText className="size-4" /> {C.bar.word}</button>
        <button type="button" className="hidden h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 lg:inline-flex" disabled={printing} onClick={pdf}>
          {printing ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} {C.bar.pdf}
        </button>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <section aria-label={C.preview} className={cn("relative min-w-0", view === "write" && "max-lg:hidden", view === "design" && "max-lg:mx-auto max-lg:mb-4 max-lg:w-[72%]")}>
          <Fit className="overflow-hidden rounded-md shadow-[0_1px_6px_rgb(0_0_0/0.14)]"><CoverSheet cover={c} kind={kind} /></Fit>
          {blank && loaded && <p className="absolute inset-x-6 top-[12%] rounded-xl bg-white/90 p-3 text-center text-sm text-zinc-600">{L.empty}</p>}
        </section>

        <div className={cn("min-w-0 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:flex lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:flex-col lg:rounded-3xl lg:bg-card lg:shadow-soft", view === "page" && "max-lg:hidden")}>
          <MakeTabs view={view} setView={setView} tabs={T.tabs} />
          <div className="max-lg:rounded-3xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-4">
            {view === "design" ? (
              <div className="flex flex-col gap-5">
                <section aria-label={L.designs}>
                  <h2 className={h2}>{L.designs}</h2>
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
                    {DESIGNS.map((d) => (
                      <li key={d}>
                        <button type="button" aria-pressed={c.design === d} data-design-pick={d} onClick={() => set({ design: d })} className="group block w-full text-left">
                          <span className={cn("block overflow-hidden rounded-lg border bg-white", c.design === d ? "border-foreground ring-2 ring-foreground" : "border-border group-hover:border-foreground/40")}>
                            <span aria-hidden className="pointer-events-none block"><Fit><CoverSheet cover={{ ...small, design: d }} kind={kind} /></Fit></span>
                          </span>
                          <span className="mt-1 block text-xs font-semibold leading-snug">{DESIGN_NAME[d][locale]}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
                <section aria-label={L.color}>
                  <h2 className={h2}>{L.color}</h2>
                  <div className="flex flex-wrap gap-2">
                    {COVER_COLORS.map((x, i) => (
                      <button key={x} type="button" aria-pressed={c.color === x} aria-label={fill(L.colorOf, { n: i + 1 })} onClick={() => set({ color: x })} className={cn("grid size-10 place-items-center rounded-full border-2 transition", c.color === x ? "border-foreground" : "border-transparent hover:border-border")}>
                        <span className="size-7 rounded-full border border-black/10" style={{ background: x }} />
                      </button>
                    ))}
                  </div>
                </section>
                <section aria-label={T.font} className="grid grid-cols-2 gap-2">
                  {FONT_IDS.map((f) => (
                    <button key={f} type="button" aria-pressed={c.font === f} onClick={() => set({ font: f })} className="min-h-12 rounded-xl border border-border px-3 text-left text-base transition hover:bg-muted aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground" style={{ fontFamily: FONT[f] }}>
                      {C.look.fonts[f]}
                    </button>
                  ))}
                </section>
                <Slider label={T.size} value={c.size} range={SIZE} rest={100} shown={`${new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(c.size)}%`} onChange={(size) => set({ size }, "size")} reset={T.usual} />
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <PaperLang label={T.langCover} lang={c.lang} onChange={setLang} />
                <section aria-label={L.kind}>
                  <h2 className={h2}>{L.kind}</h2>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {kinds[c.lang].map((k, i) => (
                      <button key={k} type="button" aria-pressed={(c.f.kind || kind) === k} onClick={() => type("kind", k)} className={chip} lang={c.lang}>{c.lang === locale ? L.kinds[i] : k}</button>
                    ))}
                  </div>
                  <div className={group}>
                    {input("title", L.title, true)}
                    {input("course", L.course)}
                    {input("code", L.code)}
                    {input("no", L.no)}
                    {input("date", L.date)}
                  </div>
                </section>
                <section aria-label={L.student}>
                  <h2 className={h2}>{L.student}</h2>
                  <div className={group}>
                    {input("name", L.name, true)}
                    {input("roll", L.roll)}
                    {input("class", L.class)}
                    {input("section", L.section)}
                    {input("session", L.session)}
                    <Field label={L.group} hint={L.groupHint} className="sm:col-span-2 lg:col-span-1 xl:col-span-2"><Area lang={c.lang} value={c.f.group} maxLength={1000} onChange={(e) => type("group", e.target.value)} className="min-h-20" /></Field>
                  </div>
                </section>
                <section aria-label={L.teacher}>
                  <h2 className={h2}>{L.teacher}</h2>
                  <div className={group}>
                    {input("toName", L.name, true)}
                    {input("toPost", L.post)}
                    {input("toDept", L.dept)}
                  </div>
                </section>
                <section aria-label={L.place}>
                  <h2 className={h2}>{L.place}</h2>
                  <div className={group}>
                    {input("school", L.school, true)}
                    {input("dept", L.dept, true)}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" onClick={() => pick.current?.click()} className={softBtn}><ImagePlus className="size-4" /> {c.logo ? L.logoChange : L.logo}</button>
                    {c.logo && <button type="button" onClick={() => set({ logo: "" })} aria-label={L.logoRemove} title={L.logoRemove} className={iconBtn}><X className="size-4" /></button>}
                    <input
                      ref={pick}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) await logoUrl(f).then((logo) => set({ logo }), () => toast(L.logoBad));
                      }}
                    />
                  </div>
                </section>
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
        </div>
      </Overlay>
    </div>
  );
}
