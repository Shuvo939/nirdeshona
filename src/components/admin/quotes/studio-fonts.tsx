"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { saveQuoteFont, switchQuoteFont, testQuoteFont } from "@/app/actions/quotes-admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Badge, btnGhost, btnPrimary, input, Label } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { toast } from "@/components/community/toast";
import { JOINED, LETTERS, passes } from "@/lib/quotes/studio/font-test";
import type { QuoteFont } from "@/lib/quotes/studio/fonts";

import { checkFont } from "./font-check";

const KINDS = { poster: "Poster", hand: "Handwriting", script: "Calligraphy", book: "Book", modern: "Modern", old: "Old print" };

export function FontForm() {
  return (
    <ActionForm action={saveQuoteFont} submitLabel="Add font" className="grid gap-4 sm:grid-cols-2">
      {(s) => (
        <>
          <Label text="Name in Bangla" error={s?.fieldErrors?.nameBn}><input name="nameBn" className={input} /></Label>
          <Label text="Name in English" error={s?.fieldErrors?.nameEn}><input name="nameEn" className={input} /></Label>
          <Label text="Short id" hint="The same id again replaces the font" error={s?.fieldErrors?.id}><input name="id" placeholder="my-font" className={input} /></Label>
          <Label text="Kind" error={s?.fieldErrors?.kind}>
            <select name="kind" className={input}>{Object.entries(KINDS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          </Label>
          <Label text="Made by" error={s?.fieldErrors?.maker}><input name="maker" className={input} /></Label>
          <Label text="Licence" hint="For example: SIL OFL 1.1, or written permission" error={s?.fieldErrors?.licence}><input name="licence" className={input} /></Label>
          <Label text="Where the licence can be read" className="sm:col-span-2" error={s?.fieldErrors?.proof}><input name="proof" type="url" placeholder="https://" className={input} /></Label>
          <div className="flex flex-col gap-1 text-sm font-medium">
            Font file (WOFF2 or TTF, up to 2 MB)
            <UploadField name="fileKey" folder="quote-fonts" kind="file" accept=".woff2,.ttf,.otf" />
            {s?.fieldErrors?.fileKey && <span className="text-xs text-danger">{s.fieldErrors.fileKey}</span>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Line height, %" error={s?.fieldErrors?.line}><input name="line" type="number" defaultValue={145} className={input} /></Label>
            <Label text="Size, %" error={s?.fieldErrors?.scale}><input name="scale" type="number" defaultValue={100} className={input} /></Label>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function FontRow({ f }: { f: QuoteFont }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const url = `/api/media/${f.fileKey}`;
  const family = `ND see ${f.id}`;
  useEffect(() => {
    const face = new FontFace(family, `url("${url}")`);
    document.fonts.add(face);
    face.load().catch(() => undefined);
    return () => void document.fonts.delete(face);
  }, [family, url]);
  const good = passes(f.test);
  async function run(job: () => Promise<{ ok: boolean }>, done: string) {
    setBusy(true);
    const r = await job().catch(() => ({ ok: false }));
    setBusy(false);
    toast(r.ok ? done : "That didn't work. Try again.");
    router.refresh();
  }
  const wrong = f.test && ([["Not in the font", f.test.missing], ["Letters that don't join", f.test.loose], ["Look the same", f.test.alike]] as const).filter(([, l]) => l.length);
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-soft">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>{f.nameEn}</b> <span>{f.nameBn}</span> <span className="text-muted-foreground">{KINDS[f.kind]}</span>
        <Badge value={f.isOn ? "active" : f.test && !good ? "failed" : "draft"}>{f.isOn ? "On" : !f.test ? "Not tested" : good ? "Passed, off" : "Failed"}</Badge>
      </div>
      <p lang="bn" className="text-2xl leading-relaxed" style={{ fontFamily: `"${family}"` }}>মানুষ তার স্বপ্নের সমান বড়। উজ্জ্বল জ্যোৎস্না, বৃষ্টির গল্প।</p>
      <p className="text-xs text-muted-foreground">{f.maker} · {f.licence} · <a href={f.proof} target="_blank" rel="noreferrer" className="underline">licence</a></p>
      {wrong?.map(([t, l]) => <p key={t} className="text-sm text-danger">{t}: {l.join("  ")}</p>)}
      <details className="text-sm">
        <summary className="cursor-pointer">Look at every letter</summary>
        <p lang="bn" className="mt-2 text-2xl leading-loose" style={{ fontFamily: `"${family}"` }}>{[...LETTERS, ...JOINED].join("  ")}</p>
      </details>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} className={btnGhost} onClick={() => void run(async () => testQuoteFont(f.id, f.fileKey, await checkFont(url)), "Tested.")}>{busy ? "Working…" : f.test ? "Test again" : "Test"}</button>
        {f.isOn && <button type="button" disabled={busy} className={btnGhost} onClick={() => void run(() => switchQuoteFont(f.id, false), "Switched off.")}>Switch off</button>}
        {good && !f.isOn && (
          <ConfirmButton className={btnPrimary} title="Have you looked at every letter?" text="The test finds missing and broken letters, but not one drawn as a different letter. Open “Look at every letter” first." confirmLabel="Yes, switch on" onConfirm={() => run(() => switchQuoteFont(f.id, true), "Switched on. Readers see it within half an hour.")}>
            Switch on
          </ConfirmButton>
        )}
      </div>
    </li>
  );
}
