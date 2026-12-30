"use client";

import { useMemo, useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { Copy, FileDown, FileText, FileType, Loader2, Pencil, Plus, Search, Trash2, X } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { confirmNow } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { TextStudioText } from "@/lib/i18n/text-studio";
import { DOCX_TYPE } from "@/lib/tools/cv/docx";
import { transform } from "@/lib/tools/text";
import { refsDocx } from "@/lib/tools/writing/paper";
import { asHtml, cite, cleanDoi, cleanIsbn, emptyRef, FIELDS, fromCrossref, fromOpenLibrary, inText, isBangla, missing, plain, REF_KINDS, sorted, STYLES, type Person, type Ref, type RefField, type RefKind, type Run, type Style } from "@/lib/tools/writing/refs";
import { cn } from "@/lib/utils";

import { footBtn, StudioFoot } from "../base/foot";
import { SaveRow } from "../base/make-bar";
import { chip, Field, field, fill, iconBtn, Input, softBtn } from "../base/parts";
import { useStored } from "../ui";
import { card, Pick } from "./parts";

type Kept = { style: Style; refs: Ref[] };
const isKept = (v: unknown) => !!v && STYLES.includes((v as Kept).style) && Array.isArray((v as Kept).refs) && (v as Kept).refs.every((r) => r && REF_KINDS.includes(r.kind) && Array.isArray(r.people) && Array.isArray(r.editors) && typeof r.title === "string");
const Runs = ({ runs }: { runs: Run[] }) => runs.map((r, i) => (r.i ? <i key={i}>{r.t}</i> : <span key={i}>{r.t}</span>));
/** With its italics, for Word and Google Docs; plain words for the rest. */
const copyRuns = async (rows: Run[][], L: TextStudioText) => {
  const text = rows.map(plain).join("\n");
  try {
    const html = rows.map((r) => (rows.length > 1 ? `<p style="margin-left:0.5in;text-indent:-0.5in">${asHtml(r)}</p>` : asHtml(r))).join("");
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]);
    toast(L.copied);
  } catch {
    navigator.clipboard.writeText(text).then(() => toast(L.copied), () => toast(L.failed));
  }
};
const OPTIONAL: RefField[] = ["edition", "issue", "doi", "seen"];

/** References in APA and MLA: sources filled in by hand or from a DOI or ISBN, the list always in order. */
export function RefStudio({ locale, L }: { locale: Locale; L: TextStudioText }) {
  const R = L.rf;
  const [kept, setKept, ready] = useStored<Kept>("nd.mine.refs.v1", { style: "apa", refs: [] }, isKept);
  const { style, refs } = kept;
  const [edit, setEdit] = useState<Ref | null>(null);
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [page, setPage] = useState<Record<string, string>>({});
  const list = useMemo(() => sorted(refs, style), [refs, style]);
  const rows = list.map((r) => cite(r, style));
  const name = R.list[style];
  const keep = (r: Ref) => (setKept((k) => ({ ...k, refs: k.refs.some((x) => x.id === r.id) ? k.refs.map((x) => (x.id === r.id ? r : x)) : [...k.refs, r] })), setEdit(null));
  const ask = async (title: string, go: () => void) => {
    if (await confirmNow({ title, confirmLabel: R.remove }, locale)) (go(), toast(R.removed));
  };
  const add = () => setEdit(emptyRef(crypto.randomUUID()));
  const close = (fn: () => void) => () => (fn(), setSaving(false));
  return (
    <div data-refs data-ready={ready || undefined}>
      {printing && (
        <PdfDocument filename={name} onDone={() => setPrinting(false)}>
          <h2 style={{ textAlign: "center", fontSize: "14pt", marginBottom: "14pt" }}>{name}</h2>
          {rows.map((r, i) => <p key={i} style={{ fontSize: "11.5pt", lineHeight: 1.8, paddingLeft: "0.5in", textIndent: "-0.5in", marginBottom: "6pt", overflowWrap: "anywhere" }}><Runs runs={r} /></p>)}
        </PdfDocument>
      )}
      <div className={cn(card, "mb-3 flex flex-wrap items-center gap-2 p-2.5 lg:mb-4")}>
        <Pick label={R.listTitle} value={style} options={[["apa", "APA 7"], ["mla", "MLA 9"]]} onChange={(s) => setKept((k) => ({ ...k, style: s }))} className="max-sm:flex-1" />
        <button type="button" data-add-ref onClick={add} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground lg:h-10"><Plus className="size-4" /> {R.add}</button>
        {!!refs.length && (
          <span className="ml-auto flex gap-2 max-lg:hidden">
            <button type="button" onClick={() => void copyRuns(rows, L)} className={softBtn}><Copy className="size-4" /> {R.copyAll}</button>
            <button type="button" onClick={() => setSaving(true)} className={softBtn}><FileDown className="size-4" /> {L.save}</button>
          </span>
        )}
        {!!refs.length && <button type="button" className={cn(iconBtn, "max-lg:ml-auto")} onClick={() => void ask(R.clearAsk, () => setKept((k) => ({ ...k, refs: [] })))} aria-label={R.clear} title={R.clear}><Trash2 className="size-5" /></button>}
      </div>
      <section className={cn(card, "p-4 sm:p-6")}>
        {!refs.length ? (
          <div className="mx-auto max-w-md py-8 text-center">
            <h2 className="text-lg font-bold">{R.empty}</h2>
            <p className="mt-1 leading-relaxed text-muted-foreground">{R.emptyText}</p>
          </div>
        ) : (
          <>
            <h2 className="mb-3 text-center text-lg font-bold">{name}</h2>
            <ol data-ref-list className="divide-y divide-border">
              {list.map((r, i) => {
                const lack = missing(r);
                const inside = inText(r, style, page[r.id] ?? "");
                return (
                  <li key={r.id} className="py-3.5">
                    <div className="flex items-start gap-1">
                      <p data-ref className="min-w-0 flex-1 pl-8 -indent-8 leading-relaxed [overflow-wrap:anywhere]"><Runs runs={rows[i]} /></p>
                      <button type="button" className={iconBtn} onClick={() => void copyRuns([rows[i]], L)} aria-label={L.copy} title={L.copy}><Copy className="size-5" /></button>
                      <button type="button" className={iconBtn} onClick={() => setEdit(r)} aria-label={R.edit} title={R.edit}><Pencil className="size-5" /></button>
                      <button type="button" className={cn(iconBtn, "max-sm:hidden")} onClick={() => void ask(`${R.remove}?`, () => setKept((k) => ({ ...k, refs: k.refs.filter((x) => x.id !== r.id) })))} aria-label={R.remove} title={R.remove}><Trash2 className="size-5" /></button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 pl-8 text-sm">
                      <span className="text-muted-foreground">{R.inText}:</span>
                      <button type="button" data-in-text onClick={() => void copyRuns([inside], L)} className="min-h-9 rounded-lg bg-muted px-2.5 text-left font-medium hover:bg-foreground hover:text-background"><Runs runs={inside} /></button>
                      <input value={page[r.id] ?? ""} onChange={(e) => setPage({ ...page, [r.id]: e.target.value })} placeholder={R.page} aria-label={R.page} inputMode="numeric" maxLength={12} className="h-9 w-20 rounded-lg border border-border bg-background px-2 text-base outline-none lg:text-sm" />
                    </div>
                    {!!lack.length && <p className="mt-1.5 pl-8 text-sm text-danger">{fill(R.missing, { list: lack.map((k) => fieldName(R, r.kind, k as RefField)).join(", ") })}</p>}
                  </li>
                );
              })}
            </ol>
          </>
        )}
        <p className="mt-4 border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground">{R.note}</p>
      </section>
      {!!refs.length && (
        <StudioFoot label={L.save}>
          <button type="button" onClick={() => void copyRuns(rows, L)} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium"><Copy className="size-5" /> {R.copyAll}</button>
          <button type="button" onClick={() => setSaving(true)} className={footBtn}><FileDown className="size-5" /> {L.save}</button>
        </StudioFoot>
      )}
      {edit && <RefForm key={edit.id} start={edit} style={style} R={R} L={L} onKeep={keep} onClose={() => setEdit(null)} onRemove={refs.some((x) => x.id === edit.id) ? () => void ask(`${R.remove}?`, () => (setKept((k) => ({ ...k, refs: k.refs.filter((x) => x.id !== edit.id) })), setEdit(null))) : undefined} />}
      <Overlay open={saving} onClose={() => setSaving(false)} side="bottom" title={L.saveHow} closeLabel={L.close}>
        <div className="flex flex-col gap-2 p-4">
          <SaveRow icon={FileType} name={L.word} text={R.wordText} onClick={close(() => saveFile(refsDocx(name, rows), `${name}.docx`, DOCX_TYPE))} />
          <SaveRow icon={FileDown} name={L.pdf} text={L.pdfText} onClick={close(() => setPrinting(true))} />
          <SaveRow icon={FileText} name={L.txt} text={L.txtText} onClick={close(() => saveFile(rows.map(plain).join("\r\n\r\n"), `${name}.txt`, "text/plain;charset=utf-8"))} />
        </div>
      </Overlay>
    </div>
  );
}

type RText = TextStudioText["rf"];
const fieldName = (R: RText, kind: RefKind, f: RefField) => (f === "within" ? R.within[kind] : f === "by" ? R.by[kind] : f === "number" ? R.number[kind] : f === "people" ? R.who[kind] : undefined) ?? R.fields[f];

function RefForm({ start, style, R, L, onKeep, onClose, onRemove }: { start: Ref; style: Style; R: RText; L: TextStudioText; onKeep: (r: Ref) => void; onClose: () => void; onRemove?: () => void }) {
  const [r, setR] = useState(start);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const set = (p: Partial<Ref>) => setR((x) => ({ ...x, ...p }));
  const look = async () => {
    const doi = cleanDoi(code);
    const isbn = doi ? "" : cleanIsbn(code);
    if (!doi && !isbn) return setNote(R.quickBad);
    setBusy(true);
    setNote("");
    try {
      const get = async (url: string) => {
        const res = await fetch(url, { signal: AbortSignal.timeout(12_000), credentials: "omit", referrerPolicy: "no-referrer" });
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(String(res.status));
        return (await res.json()) as Record<string, unknown>;
      };
      const got = doi
        ? ((await get(`https://api.crossref.org/works/${encodeURIComponent(doi)}`))?.message as Record<string, unknown> | undefined)
        : ((await get(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`))?.[`ISBN:${isbn}`] as Record<string, unknown> | undefined);
      if (got) setR(doi ? fromCrossref(r.id, got) : fromOpenLibrary(r.id, got));
      setNote(got ? R.quickDone : R.quickNone);
    } catch {
      setNote(R.quickNet);
    }
    setBusy(false);
  };
  const people = (key: "people" | "editors", label: string) => {
    const list = r[key].length ? r[key] : [{ first: "", last: "" }];
    const put = (i: number, p: Partial<Person>) => set({ [key]: list.map((x, k) => (k === i ? { ...x, ...p } : x)) });
    return (
      <fieldset key={key} data-people={key}>
        <legend className="mb-1 text-sm font-medium text-muted-foreground lg:text-xs">{label}</legend>
        {list.map((p, i) => (
          <div key={i} className="mb-2 grid grid-cols-[1fr_1fr_auto] gap-1.5">
            <Input value={p.first} onChange={(e) => put(i, { first: e.target.value })} placeholder={R.first} aria-label={`${label} ${i + 1}: ${R.first}`} />
            <Input value={p.last} onChange={(e) => put(i, { last: e.target.value })} placeholder={R.last} aria-label={`${label} ${i + 1}: ${R.last}`} />
            <button type="button" className={iconBtn} disabled={list.length < 2} onClick={() => set({ [key]: list.filter((_, k) => k !== i) })} aria-label={R.removePerson} title={R.removePerson}><X className="size-4" /></button>
          </div>
        ))}
        <p className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted-foreground">
          {R.lastHint}
          <button type="button" onClick={() => set({ [key]: [...list, { first: "", last: "" }] })} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-foreground"><Plus className="size-4" /> {R.addPerson}</button>
        </p>
      </fieldset>
    );
  };
  const latin = !isBangla(r);
  const wants = latin && r.title.trim() ? (style === "apa" ? apaCase(r.title) : mlaCase(r.title)) : r.title;
  const one = (f: RefField): ReactNode => {
    const label = fieldName(R, r.kind, f);
    if (f === "people" || f === "editors") return people(f, label);
    if (f === "date")
      return (
        <fieldset key={f}>
          <legend className="mb-1 text-sm font-medium text-muted-foreground lg:text-xs">{label}</legend>
          <div className="grid grid-cols-3 gap-1.5">
            <Input value={r.day} inputMode="numeric" maxLength={2} onChange={(e) => set({ day: e.target.value })} placeholder={R.day} aria-label={R.day} />
            <select value={r.month} onChange={(e) => set({ month: e.target.value })} aria-label={R.month} className={cn(field, "px-2")}>
              <option value="">{R.noMonth}</option>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Intl.DateTimeFormat(L.words === "Words" ? "en" : "bn", { month: "long" }).format(new Date(2026, i, 1))}</option>)}
            </select>
            <Input data-f="year" value={r.year} inputMode="numeric" maxLength={4} onChange={(e) => set({ year: e.target.value })} placeholder={R.year} aria-label={R.year} />
          </div>
        </fieldset>
      );
    return (
      <div key={f} className={f === "title" || f === "within" || f === "by" || f === "url" || f === "number" ? "sm:col-span-2" : undefined}>
        <Field label={label}><Input data-f={f} type={f === "seen" ? "date" : f === "url" ? "url" : "text"} value={r[f]} onChange={(e) => set({ [f]: e.target.value })} inputMode={f === "year" ? "numeric" : undefined} /></Field>
        {f === "title" && wants !== r.title && (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{style === "apa" ? R.caseApa : R.caseMla} <button type="button" onClick={() => set({ title: wants })} className="min-h-8 font-semibold text-foreground underline underline-offset-4">{R.fixCase}</button></p>
        )}
      </div>
    );
  };
  const now = cite(r, style);
  return (
    <Overlay
      open
      onClose={onClose}
      side="right"
      title={onRemove ? R.edit : R.add}
      closeLabel={L.close}
      className="lg:w-[30rem]"
      footer={
        <div className="border-t border-border p-3">
          <p data-ref-now className="mb-3 max-h-28 overflow-y-auto rounded-xl bg-muted p-3 text-sm leading-relaxed [overflow-wrap:anywhere]">{r.title || r.people.some((p) => p.last || p.first) ? <Runs runs={now} /> : R.emptyText}</p>
          <div className="flex gap-2">
            {onRemove && <button type="button" onClick={onRemove} className={softBtn}><Trash2 className="size-4" /> {R.remove}</button>}
            <button type="button" data-ref-done disabled={!r.title.trim()} onClick={() => onKeep({ ...r, people: r.people.filter((p) => p.first.trim() || p.last.trim()), editors: r.editors.filter((p) => p.first.trim() || p.last.trim()) })} className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40 lg:h-10">{R.done}</button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4 p-4">
        <form onSubmit={(e) => (e.preventDefault(), void look())}>
          <Field label={R.quick}>
            <span className="flex gap-1.5">
              <Input data-quick value={code} onChange={(e) => setCode(e.target.value)} placeholder={R.quickPlace} className="min-w-0 flex-1" />
              <button type="submit" disabled={busy || !code.trim()} className={cn(softBtn, "shrink-0 text-foreground")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} {R.quickGo}</button>
            </span>
          </Field>
          <p role="status" className={cn("mt-1 text-xs leading-relaxed text-muted-foreground", note && "font-medium text-foreground")}>{note || R.quickText}</p>
        </form>
        <div role="group" aria-label={R.kind}>
          <p className="mb-1 text-sm font-medium text-muted-foreground lg:text-xs">{R.kind}</p>
          <div className="flex flex-wrap gap-1.5">
            {REF_KINDS.map((k) => <button key={k} type="button" data-kind={k} aria-pressed={r.kind === k} onClick={() => set({ kind: k })} className={cn(chip, "lg:min-h-9")}>{R.kinds[k]}</button>)}
          </div>
        </div>
        {FIELDS[r.kind].filter((f) => f === "people").map(one)}
        <div className="grid gap-3 sm:grid-cols-2">{FIELDS[r.kind].filter((f) => f !== "people" && f !== "editors" && f !== "date" && !OPTIONAL.includes(f)).map(one)}</div>
        {FIELDS[r.kind].filter((f) => f === "editors" || f === "date").map(one)}
        {FIELDS[r.kind].some((f) => OPTIONAL.includes(f)) && <div className="grid gap-3 sm:grid-cols-2">{FIELDS[r.kind].filter((f) => OPTIONAL.includes(f)).map(one)}</div>}
      </div>
    </Overlay>
  );
}

/** Only the first letter of a title and what follows a colon; names in capitals (DNA, NCTB) and words with a capital inside stay. */
function apaCase(t: string) {
  const words = t.trim().split(/(\s+)/);
  // Mostly small already: written so on purpose, names and all.
  const caps = words.filter((w) => /^[A-Z][a-z]/.test(w)).length;
  if (caps < 3 || caps < words.filter((w) => /[a-z]{4}/i.test(w)).length * 0.6) return t;
  let first = true;
  return words.map((w) => {
    if (!w.trim()) return w;
    const made = first || !/^[^A-Za-z]*[A-Z][a-z'’-]*[^A-Za-z]*$/.test(w) || w === "I" ? w : w.toLowerCase();
    first = /[:?!—]$/.test(w);
    return made;
  }).join("");
}
const SMALL = new Set("a an the and but or nor for so yet as at by in of off on per to up via with from into".split(" "));
function mlaCase(t: string) {
  const words = transform(t, "spaces").split(" ");
  let first = true;
  return words.map((w, i) => {
    const small = SMALL.has(w.toLowerCase()) && !first && i < words.length - 1;
    first = /[:?!—]$/.test(w);
    return small ? w.toLowerCase() : w.replace(/^([^A-Za-z]*)([a-z])/, (_, a: string, b: string) => a + b.toUpperCase());
  }).join(" ");
}
