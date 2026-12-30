"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { Camera, ChevronDown, PenLine, ChevronUp, Eye, EyeOff, GripVertical, Plus, Trash2, X } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import type { CvText } from "@/lib/i18n/cv-studio";
import type { Locale } from "@/lib/i18n/config";
import { emptyItem, EXTRA, hasWords, MAX, move, newSection, usedItem, type Doc, type Item, type Letter, type Person, type Section, type SectionKind, type SectionType } from "@/lib/tools/cv/model";
import { HEADS, PRINT } from "@/lib/tools/cv/words";
import { openPhoto, PHOTO_TYPES } from "@/lib/browser/photo-desk";
import { cn } from "@/lib/utils";

import { DraftButton, PolishButton } from "./ai-help";
import { Area, Field, fill, iconBtn, Input, softBtn } from "../base/parts";

export type Change = (to: (d: Doc) => Doc, tag?: string) => void;

/** Shrinks a chosen photo to a small 5:6 JPEG that fits in the browser's storage and prints sharp at 25 × 30 mm. */
export async function photoUrl(file: File): Promise<string> {
  const { canvas: img } = await openPhoto(file);
  const [W, H] = [480, 576];
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "white";
  g.fillRect(0, 0, W, H);
  const s = Math.max(W / img.width, H / img.height);
  // A face is nearer the top of a photo than its middle.
  g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) * 0.3, img.width * s, img.height * s);
  for (const q of [0.88, 0.75, 0.6]) {
    const url = c.toDataURL("image/jpeg", q);
    if (url.length <= MAX.photo) return url;
  }
  return c.toDataURL("image/jpeg", 0.4);
}

/** Everything that is written, part by part, in the order it stands on the page. */
/** What the writing side asks of the studio: a photo, its editor, a signature. */
export type Hands = { onFile: (f: File) => Promise<void>; onEdit: () => void; onSign: () => void };

export function WritePanel({ doc, change, open, setOpen, cv, hands, locale, T }: { doc: Doc; hands: Hands; change: Change; open: string; setOpen: (part: string) => void; /** For a letter: the facts of the person's CV. */ cv: string; locale: Locale; T: CvText }) {
  const toggle = (id: string) => setOpen(open === id ? "" : id);
  return (
    <div className="flex flex-col gap-2">
      <Fold id="person" title={T.person.title} open={open === "person"} onToggle={() => toggle("person")}>
        <PersonForm doc={doc} change={change} hands={hands} T={T} />
      </Fold>
      {doc.kind === "letter" ? (
        <Fold id="letter" title={T.letter.title} open={open === "letter"} onToggle={() => toggle("letter")}>
          <LetterForm doc={doc} change={change} cv={cv} T={T} />
        </Fold>
      ) : (
        <Sections doc={doc} change={change} hands={hands} open={open} setOpen={setOpen} locale={locale} T={T} />
      )}
    </div>
  );
}

function Fold({ id, title, note, open, onToggle, before, children }: { id: string; title: string; note?: string; open: boolean; onToggle: () => void; before?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section data-form={id} className={cn("scroll-mt-24 rounded-2xl border border-border bg-card transition-colors", open && "border-foreground/25")}>
      <h2 className="flex items-center">
        {before}
        <button type="button" aria-expanded={open} onClick={onToggle} className={cn("flex min-h-12 min-w-0 flex-1 items-center gap-2 py-2 pr-3 text-left text-[0.95rem] font-semibold lg:text-sm", !before && "pl-4")}>
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {note && <span className="shrink-0 text-xs font-normal text-muted-foreground">{note}</span>}
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
      </h2>
      {open && <div className="flex flex-col gap-3 border-t border-border p-3 sm:p-4">{children}</div>}
    </section>
  );
}

function PersonForm({ doc, change, hands, T }: { doc: Doc; change: Change; hands: Hands; T: CvText }) {
  const P = T.person;
  const input = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState(false);
  const set = (k: keyof Person, v: string) => change((d) => ({ ...d, person: { ...d.person, [k]: v } }), `person.${k}`);
  const p = doc.person;
  const pick = async (f?: File) => {
    if (!f) return;
    setBad(false);
    await hands.onFile(f).catch(() => setBad(true));
    if (input.current) input.current.value = "";
  };
  return (
    <>
      {doc.kind !== "letter" && (
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => (p.photo ? hands.onEdit() : input.current?.click())} aria-label={p.photo ? T.design.photo.edit : P.photo} className="grid h-20 w-[4.2rem] shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-foreground/25 bg-muted/40 text-muted-foreground hover:bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.photo ? <img src={p.photo} alt="" className="size-full object-cover" /> : <Camera className="size-6" />}
          </button>
          <div className="flex flex-wrap gap-2">
            {p.photo && <button type="button" onClick={hands.onEdit} className={softBtn}>{T.design.photo.edit}</button>}
            <button type="button" onClick={() => input.current?.click()} className={softBtn}>{p.photo ? P.photoChange : P.photo}</button>
            {p.photo && <button type="button" onClick={() => set("photo", "")} aria-label={P.photoRemove} title={P.photoRemove} className={iconBtn}><X className="size-4" /></button>}
          </div>
          <input ref={input} type="file" accept={PHOTO_TYPES} className="sr-only" tabIndex={-1} aria-label={P.photo} onChange={(e) => void pick(e.target.files?.[0])} />
        </div>
      )}
      {bad && <p role="alert" className="text-sm font-medium text-danger">{P.photoError}</p>}
      <Field label={P.name}><Input value={p.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></Field>
      {doc.kind !== "biodata" && <Field label={P.headline}><Input value={p.headline} onChange={(e) => set("headline", e.target.value)} placeholder={P.headlineHint} autoComplete="organization-title" /></Field>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={P.phone}><Input value={p.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" /></Field>
        <Field label={P.email}><Input value={p.email} onChange={(e) => set("email", e.target.value)} inputMode="email" autoComplete="email" /></Field>
      </div>
      <Field label={P.address}><Input value={p.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" /></Field>
      {doc.kind !== "biodata" && <Field label={P.link}><Input value={p.link} onChange={(e) => set("link", e.target.value)} placeholder={P.linkHint} inputMode="url" autoComplete="url" /></Field>}
    </>
  );
}

function LetterForm({ doc, change, cv, T }: { doc: Doc; change: Change; cv: string; T: CvText }) {
  const L = T.letter;
  const l = doc.letter;
  const set = (k: keyof Letter, v: string) => change((d) => ({ ...d, letter: { ...d.letter, [k]: v } }), `letter.${k}`);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={L.date}><Input value={l.date} onChange={(e) => set("date", e.target.value)} /></Field>
        <Field label={L.hello}><Input value={l.hello} onChange={(e) => set("hello", e.target.value)} /></Field>
      </div>
      <Field label={L.to} hint={L.toHint}><Area value={l.to} onChange={(e) => set("to", e.target.value)} /></Field>
      <Field label={L.subject}><Input value={l.subject} onChange={(e) => set("subject", e.target.value)} /></Field>
      <Field label={L.body} hint={L.bodyHint}><Area className="min-h-56" maxLength={MAX.text} value={l.body} onChange={(e) => set("body", e.target.value)} /></Field>
      {l.body.trim().length < 15 ? <DraftButton T={T} cv={cv} post={doc.person.headline} company={l.to.split("\n")[1] ?? ""} lang={doc.lang} apply={(v) => set("body", v)} /> : <PolishButton T={T} about="cover letter body" headline={doc.person.headline} text={l.body} lang={doc.lang} apply={(v) => set("body", v)} />}
      <Field label={L.bye}><Input value={l.bye} onChange={(e) => set("bye", e.target.value)} /></Field>
    </>
  );
}

function Sections({ doc, change, hands, open, setOpen, locale, T }: { doc: Doc; hands: Hands; change: Change; open: string; setOpen: (part: string) => void; locale: Locale; T: CvText }) {
  const S = T.section;
  const kind = doc.kind === "biodata" ? "biodata" : "cv";
  const list = useRef<HTMLOListElement>(null);
  /** The section being pulled, and the place it would land in. */
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const nameOf = (s: Section) => s.title.trim() || (s.type === "custom" ? S.untitled : HEADS[locale][s.type]);
  const edit = (id: string, to: Partial<Section>, tag?: string) => change((d) => ({ ...d, sections: d.sections.map((s) => (s.id === id ? { ...s, ...to } : s)) }), tag && `${id}.${tag}`);
  const shift = (from: number, to: number) => change((d) => ({ ...d, sections: move(d.sections, from, to) }));

  const at = (y: number) => {
    const rows = [...list.current!.children].map((r) => r.getBoundingClientRect());
    const i = rows.findIndex((r) => y < r.top + r.height / 2);
    return i < 0 ? rows.length - 1 : i;
  };
  const grip = (i: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setOpen("");
      setDrag({ from: i, to: i });
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (drag) setDrag({ ...drag, to: at(e.clientY) });
    },
    onPointerUp: () => {
      if (drag) shift(drag.from, drag.to);
      setDrag(null);
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown: (e: KeyboardEvent) => {
      const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
      if (!by) return;
      e.preventDefault();
      shift(i, i + by);
      const el = e.currentTarget as HTMLElement;
      requestAnimationFrame(() => el.focus());
    },
  });
  const add = (type: SectionType, of?: SectionKind) => {
    const s = newSection(type, doc.lang, doc.kind);
    if (of) {
      s.kind = of;
      if (of === "items") s.items = [emptyItem()];
      if (of === "facts") s.facts = [{ label: "", value: "" }];
    }
    // The declaration stays last.
    change((d) => {
      const end = d.sections.at(-1)?.kind === "sign" ? d.sections.length - 1 : d.sections.length;
      return { ...d, sections: [...d.sections.slice(0, end), s, ...d.sections.slice(end)] };
    });
    setAdding(false);
    setOpen(s.id);
  };
  const remove = async (s: Section) => {
    if (hasWords(s) && !(await confirmNow({ title: fill(S.removeAsk, { name: nameOf(s) }), text: S.removeText, confirmLabel: S.remove }, locale))) return;
    change((d) => ({ ...d, sections: d.sections.filter((x) => x.id !== s.id) }));
  };
  const there = new Set(doc.sections.map((s) => s.type));
  const usual = [...EXTRA[kind], ...(["objective", "education", "experience", "skills", "languages", "personal", "references", "declaration", "family", "profession", "partner", "contact"] as const).filter((t) => (kind === "cv" ? !["family", "profession", "partner", "contact"].includes(t) : ["education", "personal", "family", "profession", "partner", "contact", "references"].includes(t)))].filter((t, i, a) => !there.has(t) && a.indexOf(t) === i);

  return (
    <>
      <ol ref={list} className="flex flex-col gap-2">
        {doc.sections.map((s, i) => {
          const land = drag && drag.to === i && drag.to !== drag.from ? (drag.to > drag.from ? "below" : "above") : null;
          return (
            <li key={s.id} className={cn("relative", drag?.from === i && "opacity-50", land === "above" && "before:absolute before:inset-x-0 before:-top-[5px] before:h-0.5 before:rounded-full before:bg-foreground", land === "below" && "after:absolute after:inset-x-0 after:-bottom-[5px] after:h-0.5 after:rounded-full after:bg-foreground")}>
              <Fold
                id={s.id}
                title={nameOf(s)}
                note={s.hidden ? S.hidden : hasWords(s) || s.kind === "sign" ? undefined : S.empty}
                open={open === s.id}
                onToggle={() => setOpen(open === s.id ? "" : s.id)}
                before={
                  <button type="button" {...grip(i)} aria-label={fill(S.drag, { name: nameOf(s) })} className="grid h-12 w-11 shrink-0 cursor-grab touch-none place-items-center rounded-l-2xl text-muted-foreground/70 hover:text-foreground active:cursor-grabbing">
                    <GripVertical className="size-5 lg:size-4" />
                  </button>
                }
              >
                <SectionForm s={s} doc={doc} onSign={hands.onSign} edit={(to, tag) => edit(s.id, to, tag)} locale={locale} T={T} />
                <div className="-mx-1 flex items-center border-t border-border pt-2">
                  <button type="button" className={iconBtn} disabled={i === 0} onClick={() => shift(i, i - 1)} aria-label={S.up} title={S.up}><ChevronUp className="size-5 lg:size-4" /></button>
                  <button type="button" className={iconBtn} disabled={i === doc.sections.length - 1} onClick={() => shift(i, i + 1)} aria-label={S.down} title={S.down}><ChevronDown className="size-5 lg:size-4" /></button>
                  <button type="button" className={cn(iconBtn, "ml-auto flex w-auto items-center gap-1.5 px-3 text-sm font-medium lg:w-auto")} onClick={() => edit(s.id, { hidden: !s.hidden })}>
                    {s.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />} {s.hidden ? S.show : S.hide}
                  </button>
                  <button type="button" className={cn(iconBtn, "flex w-auto items-center gap-1.5 px-3 text-sm font-medium hover:text-danger lg:w-auto")} onClick={() => void remove(s)}>
                    <Trash2 className="size-4" /> {S.remove}
                  </button>
                </div>
              </Fold>
            </li>
          );
        })}
      </ol>
      <div className="rounded-2xl border border-dashed border-foreground/20">
        <button type="button" aria-expanded={adding} disabled={doc.sections.length >= MAX.sections} onClick={() => setAdding(!adding)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold hover:bg-muted disabled:opacity-50">
          <Plus className={cn("size-4 transition-transform", adding && "rotate-45")} /> {S.add}
        </button>
        {adding && (
          <div className="flex flex-col gap-3 p-3 pt-1">
            {usual.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {usual.map((t) => <button key={t} type="button" onClick={() => add(t)} className="min-h-10 rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-foreground hover:text-background">{HEADS[locale][t as Exclude<SectionType, "custom">]}</button>)}
              </div>
            )}
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">{S.own}</p>
              <div className="flex flex-wrap gap-2">
                {([["text", S.ownText], ["items", S.ownList], ["tags", S.ownTags], ["facts", S.ownFacts]] as const).map(([k, name]) => <button key={k} type="button" onClick={() => add("custom", k)} className="min-h-10 rounded-full border border-border px-3.5 text-sm font-medium hover:bg-muted">{name}</button>)}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function SectionForm({ s, doc, edit, onSign, locale, T }: { onSign: () => void; s: Section; doc: Doc; edit: (to: Partial<Section>, tag?: string) => void; locale: Locale; T: CvText }) {
  const S = T.section;
  const I = s.type === "education" || s.type === "experience" || s.type === "references" ? T.item[s.type] : T.item.other;
  const usual = s.type === "custom" ? "" : HEADS[doc.lang][s.type];
  const setItem = (i: number, k: keyof Item, v: string) => edit({ items: s.items.map((x, n) => (n === i ? { ...x, [k]: v } : x)) }, `items.${i}.${k}`);
  const dropItem = async (i: number) => {
    if (usedItem(s.items[i]) && !(await confirmNow({ title: S.removeItemAsk, text: "", confirmLabel: S.remove }, locale))) return;
    edit({ items: s.items.filter((_, n) => n !== i) });
  };
  const dropFact = async (i: number) => {
    if (s.facts[i].value.trim() && !(await confirmNow({ title: S.removeItemAsk, text: "", confirmLabel: S.remove }, locale))) return;
    edit({ facts: s.facts.filter((_, n) => n !== i) });
  };
  return (
    <>
      {s.kind !== "sign" && <Field label={S.title}><Input value={s.title} placeholder={usual} onChange={(e) => edit({ title: e.target.value }, "title")} /></Field>}
      {(s.kind === "text" || s.kind === "sign") && <Area aria-label={usual || S.ownText} maxLength={MAX.text} value={s.text} placeholder={s.kind === "sign" ? PRINT[doc.lang].declare : undefined} onChange={(e) => edit({ text: e.target.value }, "text")} />}
      {s.kind === "text" && <PolishButton T={T} about={usual || s.title || "text"} headline={doc.person.headline} text={s.text} lang={doc.lang} apply={(text) => edit({ text })} />}
      {s.kind === "sign" && <p className="text-xs text-muted-foreground">{S.declareHint}</p>}
      {s.kind === "sign" && <button type="button" onClick={onSign} className={softBtn}><PenLine className="size-4" /> {doc.person.sign ? T.design.sign.edit : T.design.sign.add}</button>}
      {s.kind === "tags" && <Field label={usual || S.ownTags} hint={S.tagsHint}><Area className="min-h-16" value={s.text} onChange={(e) => edit({ text: e.target.value }, "text")} /></Field>}
      {s.kind === "items" && (
        <>
          {s.items.map((x, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-2xl bg-muted/50 p-3">
              <div className="-my-1 flex items-center">
                <span className="text-xs font-semibold text-muted-foreground">{new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(i + 1)}</span>
                <button type="button" className={cn(iconBtn, "ml-auto")} disabled={i === 0} onClick={() => edit({ items: move(s.items, i, i - 1) })} aria-label={S.up} title={S.up}><ChevronUp className="size-4" /></button>
                <button type="button" className={iconBtn} disabled={i === s.items.length - 1} onClick={() => edit({ items: move(s.items, i, i + 1) })} aria-label={S.down} title={S.down}><ChevronDown className="size-4" /></button>
                <button type="button" className={cn(iconBtn, "hover:text-danger")} onClick={() => void dropItem(i)} aria-label={S.removeItem} title={S.removeItem}><Trash2 className="size-4" /></button>
              </div>
              <Field label={I.title}><Input value={x.title} onChange={(e) => setItem(i, "title", e.target.value)} /></Field>
              <Field label={I.place}><Input value={x.place} onChange={(e) => setItem(i, "place", e.target.value)} /></Field>
              {(I.time || I.result) && (
                <div className={cn("grid gap-3", I.time && I.result && "grid-cols-2")}>
                  {I.time && <Field label={I.time}><Input value={x.time} onChange={(e) => setItem(i, "time", e.target.value)} /></Field>}
                  {I.result && <Field label={I.result}><Input value={x.result} onChange={(e) => setItem(i, "result", e.target.value)} /></Field>}
                </div>
              )}
              <Field label={I.details} hint={s.type === "experience" ? S.pointsHint : undefined}><Area className={s.type === "experience" ? undefined : "min-h-11"} maxLength={MAX.text} value={x.details} onChange={(e) => setItem(i, "details", e.target.value)} /></Field>
              {s.type !== "education" && s.type !== "references" && <PolishButton T={T} about={`${usual || s.title}: ${x.title}`.slice(0, 40)} headline={doc.person.headline} text={x.details} lang={doc.lang} apply={(v) => setItem(i, "details", v)} />}
            </div>
          ))}
          <button type="button" disabled={s.items.length >= MAX.items} onClick={() => edit({ items: [...s.items, emptyItem()] })} className={softBtn}><Plus className="size-4" /> {S.addItem}</button>
        </>
      )}
      {s.kind === "facts" && (
        <>
          <ul className="flex flex-col gap-2">
            {s.facts.map((f, i) => {
              const set = (k: "label" | "value", v: string) => edit({ facts: s.facts.map((x, n) => (n === i ? { ...x, [k]: v } : x)) }, `facts.${i}.${k}`);
              return (
                <li key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-1.5">
                  <Input aria-label={S.label} placeholder={S.label} value={f.label} onChange={(e) => set("label", e.target.value)} className="border-transparent bg-transparent px-1.5 text-muted-foreground hover:border-border" />
                  <Input aria-label={f.label || S.value} value={f.value} onChange={(e) => set("value", e.target.value)} />
                  <button type="button" className={cn(iconBtn, "w-9 hover:text-danger")} onClick={() => void dropFact(i)} aria-label={`${S.removeItem}: ${f.label}`}><X className="size-4" /></button>
                </li>
              );
            })}
          </ul>
          <button type="button" disabled={s.facts.length >= MAX.facts} onClick={() => edit({ facts: [...s.facts, { label: "", value: "" }] })} className={softBtn}><Plus className="size-4" /> {S.addFact}</button>
        </>
      )}
    </>
  );
}
