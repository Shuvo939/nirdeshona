"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import { Download, FolderOpen, Loader2, Printer, QrCode } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { matrix, picture, png, save } from "@/lib/browser/qr";
import { zip, type ZipEntry } from "@/lib/browser/zip";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { draw, fileNames, MANY, readList, type Look, type Matrix } from "@/lib/tools/daily/qr";
import { cn } from "@/lib/utils";

import { chip, field, fill, softBtn } from "../../base/parts";

const SHOWN = 12;
const ACROSS = [2, 3, 4, 5];
type Code = { name: string; m: Matrix };

function Small({ c, id, look, names }: { c: Code; id: string; look: Look; names: boolean }) {
  return (
    <>
      <span className="block [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label={c.name} dangerouslySetInnerHTML={{ __html: draw(c.m, look, { id }).svg }} />
      {names && <span className="mt-1 block truncate text-center text-xs font-medium">{c.name}</span>}
    </>
  );
}

/** One code for each line: all of them as files in a ZIP, or on sheets of A4. */
export function ManyCodes({ T, n, look, size }: { T: DailyText["qr"]; n: (v: number) => string; look: Look; size: number }) {
  const [list, setList] = useState("");
  const [kind, setKind] = useState<"png" | "svg">("png");
  const [across, setAcross] = useState(3);
  const [names, setNames] = useState(true);
  const [busy, setBusy] = useState(0);
  const [codes, setCodes] = useState<{ of: string; all: Code[]; bad: number } | null>(null);
  const [printing, setPrinting] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const slow = useDeferredValue(list);
  const items = useMemo(() => readList(slow), [slow]);
  const logo = !!look.logo;
  const key = `${logo}|${slow}`;
  useEffect(() => {
    let live = true;
    const id = setTimeout(async () => {
      const all: Code[] = [];
      let bad = 0;
      for (const x of items) {
        const m = await matrix(x.text, logo);
        if (!live) return;
        if (m) all.push({ name: x.name, m });
        else bad++;
      }
      setCodes({ of: key, all, bad });
    }, 200);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [items, logo, key]);
  const all = items.length ? (codes?.all ?? []) : [];
  const ready = codes?.of === key && all.length > 0 && !busy;

  const download = async () => {
    const as = fileNames(all.map((x) => ({ name: x.name, text: "" })));
    const out: ZipEntry[] = [];
    try {
      for (let i = 0; i < all.length; i++) {
        setBusy(i + 1);
        out.push({ name: `${as[i]}.${kind}`, data: kind === "svg" ? draw(all[i].m, look).svg : new Uint8Array(await (await png(await picture(all[i].m, look, Math.min(size, 1024)))).arrayBuffer()) });
      }
      save(new Blob([zip(out)], { type: "application/zip" }), "qr-codes.zip");
    } finally {
      setBusy(0);
    }
  };
  return (
    <>
      <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-soft sm:p-5">
        <div className="flex items-center gap-2">
          <label htmlFor="qr-list" className="mr-auto text-sm font-semibold">{T.list}</label>
          <input ref={file} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" hidden data-qr-csv onChange={(e) => (void e.target.files?.[0]?.text().then((x) => setList(x.replace(/^\ufeff/, "").slice(0, 200_000))), (e.target.value = ""))} />
          <button type="button" onClick={() => file.current?.click()} className={softBtn}><FolderOpen className="size-4" /> {T.fromFile}</button>
        </div>
        <textarea id="qr-list" data-qr-list value={list} onChange={(e) => setList(e.target.value.slice(0, 200_000))} rows={6} spellCheck={false} placeholder={T.listPh.replaceAll("\\n", "\n")} className={cn(field, "resize-y leading-relaxed")} />
        <p className="text-xs leading-relaxed text-muted-foreground">{T.listHint} {fill(T.most, { n: n(MANY) })}</p>
      </section>
      <section className="flex flex-col gap-4 rounded-2xl bg-card p-4 shadow-soft sm:p-5" aria-label={T.many}>
        <div className="flex flex-wrap items-center gap-2">
          <p data-qr-count className="mr-auto text-sm font-semibold" aria-live="polite">{fill(T.count, { n: n(all.length) })}{codes?.bad ? <span className="ml-2 font-normal text-danger">{fill(T.tooLong, { n: n(codes.bad) })}</span> : null}</p>
          <div role="group" aria-label={T.zipKind} className="flex gap-1">{(["png", "svg"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn(chip, "px-3 uppercase")}>{k}</button>)}</div>
          <button type="button" data-qr-zip disabled={!ready} onClick={() => void download()} className={cn(softBtn, "border-transparent bg-primary text-primary-foreground hover:bg-primary hover:opacity-90 max-sm:flex-1")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {busy ? fill(T.working, { n: n(busy), m: n(all.length) }) : T.zip}</button>
        </div>
        {all.length ? (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {all.slice(0, SHOWN).map((c, i) => <li key={i} className="min-w-0 rounded-xl border border-border p-2"><Small c={c} id={`m${i}`} look={look} names={names} /></li>)}
          </ul>
        ) : (
          <p className="flex flex-col items-center gap-3 py-8 text-center text-sm text-muted-foreground"><QrCode className="size-10 opacity-40" aria-hidden /> {T.empty}</p>
        )}
        {all.length > SHOWN && <p className="text-sm text-muted-foreground">{fill(T.moreHere, { n: n(all.length - SHOWN) })}</p>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border pt-4">
          <span className="text-sm font-semibold">{T.across}</span>
          <div role="group" aria-label={T.across} className="flex gap-1">{ACROSS.map((x) => <button key={x} type="button" aria-pressed={across === x} onClick={() => setAcross(x)} className={cn(chip, "px-3 tabular-nums")}>{n(x)}</button>)}</div>
          <label className="flex min-h-11 items-center gap-2 text-sm lg:min-h-9"><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} className="size-5 accent-foreground lg:size-4" /> {T.names}</label>
          <button type="button" data-qr-sheet disabled={!ready} onClick={() => setPrinting(true)} className={cn(softBtn, "sm:ml-auto")}><Printer className="size-4" /> {T.sheet}</button>
        </div>
      </section>
      {printing && (
        <PdfDocument filename="qr-codes" onDone={() => setPrinting(false)}>
          <ul data-qr-sheet-page className="grid gap-[6mm] p-[10mm] text-black" style={{ gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))` }}>
            {all.map((c, i) => <li key={i} className="min-w-0 break-inside-avoid"><Small c={c} id={`p${i}`} look={look} names={names} /></li>)}
          </ul>
        </PdfDocument>
      )}
    </>
  );
}
