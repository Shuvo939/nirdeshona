"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { ArrowLeftRight, Copy, Eraser, FileType, FileText, PenLine } from "@/components/icons";
import { handOver } from "@/lib/browser/draft";
import { loadBijoy } from "@/lib/browser/libs";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { TextStudioText } from "@/lib/i18n/text-studio";
import { DOCX_TYPE } from "@/lib/tools/cv/docx";
import { rawDocx } from "@/lib/tools/writing/paper";
import { cn, href } from "@/lib/utils";

import { iconBtn, softBtn } from "../base/parts";
import { useStored } from "../ui";
import { card, copyText, Pick, toggle, useTextFile } from "./parts";

type Way = "uni" | "bij";
type Engine = Awaited<ReturnType<typeof loadBijoy>>;
const pane = "min-h-52 w-full flex-1 resize-y whitespace-pre-wrap break-words bg-transparent p-4 text-[1.05rem] leading-relaxed outline-none placeholder:text-muted-foreground lg:min-h-80";

/** Bijoy (SutonnyMJ) to Unicode and back, in the browser. */
export function BijoyStudio({ locale, L }: { locale: Locale; L: TextStudioText }) {
  const B = L.bj;
  const router = useRouter();
  const [way, setWay] = useState<Way>("uni");
  const [text, setText] = useState("");
  const [how, setHow] = useStored("nd.tools.bijoy.v1", { english: false, classic: false }, (v) => !!v && typeof v === "object");
  const [engine, setEngine] = useState<Engine | null>(null);
  useEffect(() => {
    void loadBijoy().then(setEngine, () => toast(L.failed));
  }, [L.failed]);
  const made = useMemo(() => (engine && text ? engine.convertWithReport(text, way === "uni" ? "bijoy-to-unicode" : "unicode-to-bijoy", { keepEnglish: how.english, flavour: how.classic ? "classic" : "modern" }) : null), [engine, text, way, how]);
  const kind = useMemo(() => (engine && text.trim() ? engine.detectEncoding(text).kind : null), [engine, text]);
  const wrong = way === "uni" ? kind === "unicode" : kind === "bijoy";
  const out = made?.text ?? "";
  const input = useRef<HTMLTextAreaElement>(null);
  /** Pasted or opened: turned the way it needs, without asking. */
  const take = (t: string) => {
    setText(t);
    const k = engine?.detectEncoding(t).kind;
    if (k === "unicode") setWay("bij");
    else if (k === "bijoy") setWay("uni");
  };
  const file = useTextFile(L, (o) => {
    if (o.bijoy) {
      // A Word file knows which of its parts are Bijoy: it is ready as it opens.
      handOver("text", { text: o.text, title: o.name });
      toast(L.openBijoy);
      router.push(href(locale, "/tools/text/count"));
    } else take(o.text);
  });
  const swap = () => {
    setWay(way === "uni" ? "bij" : "uni");
    if (out) setText(out);
  };
  const names: Record<Way, [string, string]> = { uni: [B.bijoy, B.unicode], bij: [B.unicode, B.bijoy] };
  return (
    <div data-bijoy data-ready={engine ? "" : undefined} className="flex flex-col gap-3 lg:gap-4">
      <div className={cn(card, "flex flex-wrap items-center gap-2 p-2.5")}>
        <Pick label={B.swap} value={way} options={[["uni", B.toUni], ["bij", B.toBij]]} onChange={setWay} className="max-sm:w-full" />
        {way === "uni" ? (
          <label className={cn(toggle, "px-2")}><input type="checkbox" className="size-4 accent-foreground" checked={how.english} onChange={(e) => setHow({ ...how, english: e.target.checked })} /> {B.english}</label>
        ) : (
          <label className={cn(toggle, "px-2")}><input type="checkbox" className="size-4 accent-foreground" checked={how.classic} onChange={(e) => setHow({ ...how, classic: e.target.checked })} /> {B.classic}</label>
        )}
      </div>
      {wrong && (
        <p role="status" data-wrong className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-500/15 px-4 py-2 text-sm font-medium">
          {way === "uni" ? B.looksUni : B.looksBij}
          <button type="button" className="min-h-10 font-semibold underline underline-offset-4" onClick={() => setWay(way === "uni" ? "bij" : "uni")}>{B.turn}</button>
        </p>
      )}
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <section className={cn(card, "flex min-w-0 flex-col", file.over && "ring-2 ring-foreground/40")} {...file.drop}>
          <header className="flex items-center border-b border-border p-1.5 pl-4">
            <h2 className="mr-auto text-sm font-semibold">{names[way][0]}</h2>
            {file.button}
            <button type="button" className={iconBtn} disabled={!text} onClick={() => (setText(""), input.current?.focus())} aria-label={L.clear} title={L.clear}><Eraser className="size-5" /></button>
            <button type="button" className={iconBtn} onClick={swap} aria-label={B.swap} title={B.swap}><ArrowLeftRight className="size-5" /></button>
          </header>
          <textarea ref={input} data-from value={text} onChange={(e) => setText(e.target.value)} onPaste={(e) => { if (!text) { const t = e.clipboardData.getData("text/plain"); if (t) { e.preventDefault(); take(t); } } }} spellCheck={false} placeholder={way === "uni" ? B.placeBij : B.placeUni} aria-label={names[way][0]} className={pane} />
          {!text && <button type="button" onClick={() => setText(way === "uni" ? "Avgvi †mvbvi evsjv, Avwg †Zvgvq fv‡jvevwm|" : "আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।")} className="m-3 min-h-10 self-start rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">{B.example}</button>}
        </section>
        <section className={cn(card, "flex min-w-0 flex-col")}>
          <header className="flex items-center border-b border-border p-1.5 pl-4">
            <h2 className="mr-auto text-sm font-semibold">{names[way][1]}</h2>
            <button type="button" className={iconBtn} disabled={!out} onClick={() => saveFile(out, `${L.file}.txt`, "text/plain;charset=utf-8")} aria-label={L.txt} title={L.txt}><FileText className="size-5" /></button>
            <button type="button" className={iconBtn} disabled={!out} onClick={() => saveFile(rawDocx(out, way === "bij" ? "SutonnyMJ" : "Nirmala UI"), `${L.file}.docx`, DOCX_TYPE)} aria-label={way === "bij" ? B.wordBij : L.word} title={way === "bij" ? B.wordBij : L.word}><FileType className="size-5" /></button>
          </header>
          <div data-made aria-live="polite" className={cn(pane, "select-text", !out && "text-muted-foreground")}>{out || B.out}</div>
          <div className="flex flex-wrap gap-2 border-t border-border p-3">
            <button type="button" disabled={!out} onClick={() => copyText(out, L)} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40 lg:h-10"><Copy className="size-4" /> {L.copy}</button>
            {way === "uni" && <button type="button" disabled={!out} onClick={() => (handOver("text", { text: out }), router.push(href(locale, "/tools/text/count")))} className={cn(softBtn, "flex-1")}><PenLine className="size-4" /> {L.toEditor}</button>}
          </div>
        </section>
      </div>
      {!!made?.unknown.length && <p data-unknown className="px-1 text-sm">{B.unknown}: <b className="font-semibold">{[...new Set(made.unknown)].slice(0, 20).join("  ")}</b></p>}
      {way === "uni" && !!made?.keptEnglish.length && <p className="px-1 text-sm">{B.englishKept}: <b className="font-semibold">{[...new Set(made.keptEnglish)].slice(0, 30).join(", ")}</b>. {B.englishHint}</p>}
      <p className="px-1 text-sm leading-relaxed text-muted-foreground">{way === "bij" ? B.font : B.wordIn}</p>
    </div>
  );
}
