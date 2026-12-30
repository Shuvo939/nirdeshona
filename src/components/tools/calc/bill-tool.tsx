"use client";

import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Copy, FileDown, FilePlus2, ImagePlus, Plus, Redo2, Trash2, Undo2, X } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { confirmNow } from "@/components/ui/confirm";
import { takeOver } from "@/lib/browser/draft";
import { useHistory } from "@/lib/browser/history";
import { logoUrl } from "@/lib/browser/logo";
import { BILL_WORDS } from "@/lib/i18n/calc-studio";
import { BILL_KEY, BILL_KINDS, emptyShop, hasWork, MAX_BILLS, MAX_ITEMS, newBill, newItem, nextNo, parseBills, sumBill, type Bill, type Bills, type Item, type Shop } from "@/lib/tools/calc/bill";
import { newId } from "@/lib/tools/results/numbers";
import { cn } from "@/lib/utils";

import { footBtn, StudioFoot } from "../base/foot";
import { PaperLang } from "../base/make-bar";
import { Area, Field, fill, iconBtn, Input, softBtn } from "../base/parts";
import { todayDhaka } from "../ui";
import { BillSheet } from "./bill-sheet";
import { card, cell, numbers, Pick, type Props } from "./parts";

const read = () => { try { return JSON.parse(localStorage.getItem(BILL_KEY) ?? "null") as unknown; } catch { return null; } };

/** Money receipts, invoices and delivery challans: filled in once, seen at once, saved as PDF, kept on the device. */
export function BillTool({ locale, L }: Props) {
  const T = L.b;
  const work = useHistory<Bills>(() => ({ shop: emptyShop, open: 1, docs: [{ ...newBill("invoice", locale, ""), id: 1 }] }));
  const all = work.now;
  const b = all.docs.find((d) => d.id === all.open) ?? all.docs[0];
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  const openRef = useRef(work.open);
  const [printing, setPrinting] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    queueMicrotask(() => {
      let kept = parseBills(read(), locale, todayDhaka());
      const given = takeOver("bill")?.text;
      if (given && kept.docs.length < MAX_BILLS) {
        const r = { ...newBill("receipt", locale, todayDhaka(), kept.docs), amount: given };
        kept = { ...kept, docs: [r, ...kept.docs.filter(hasWork)], open: r.id };
      }
      openRef.current(kept);
      setReady(true);
    });
  }, [locale]);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => { try { localStorage.setItem(BILL_KEY, JSON.stringify(all)); } catch { /* full: this visit only */ } }, 300);
    return () => window.clearTimeout(t);
  }, [all, ready]);

  const { n, tk } = numbers(locale);
  const set = (p: Partial<Bill>, tag?: string) => work.set((x) => ({ ...x, docs: x.docs.map((d) => (d.id === x.open ? { ...d, ...p } : d)) }), tag);
  const setShop = (p: Partial<Shop>, tag?: string) => work.set((x) => ({ ...x, shop: { ...x.shop, ...p } }), tag);
  const item = (id: number, p: Partial<Item>, tag: string) => set({ items: b.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }, `${tag}${id}`);
  const add = (from?: Bill) => {
    if (all.docs.length >= MAX_BILLS) return toast(T.full);
    const fresh = from ? { ...from, id: newId(), no: nextNo(all.docs, from.kind), date: todayDhaka() } : newBill(b.kind, b.lang, todayDhaka(), all.docs);
    work.set((x) => ({ ...x, docs: [fresh, ...x.docs], open: fresh.id }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const remove = async (d: Bill) => {
    if (!(await confirmNow({ title: T.delAsk, text: T.delText, confirmLabel: T.del, icon: "trash" }, locale))) return;
    work.set((x) => {
      const docs = x.docs.filter((y) => y.id !== d.id);
      if (!docs.length) docs.push(newBill(d.kind, d.lang, todayDhaka()));
      return { ...x, docs, open: x.open === d.id ? docs[0].id : x.open };
    });
  };
  const sum = sumBill(b);
  const can = hasWork(b);
  const W = BILL_WORDS[b.lang];
  const nameOf = (d: Bill) => `${T[d.kind]} ${d.no}`;
  const pdf = () => setPrinting(true);
  const text = (k: "to" | "toAddress" | "toPhone" | "no" | "purpose" | "method", label: string, more?: { placeholder?: string; max?: number }) => (
    <Field label={label}><Input data-in={k} value={b[k]} maxLength={more?.max ?? 120} placeholder={more?.placeholder} onChange={(e) => set({ [k]: e.target.value }, k)} /></Field>
  );
  const number = (k: "discount" | "vat" | "extra" | "paid" | "amount", label: string) => (
    <Field label={label}><Input data-in={k} inputMode="decimal" value={b[k]} maxLength={12} onChange={(e) => set({ [k]: e.target.value }, k)} /></Field>
  );

  return (
    <div data-calc data-ready={ready || undefined}>
      {printing && <PdfDocument filename={`${W[b.kind]} ${b.no}${b.to ? ` - ${b.to}` : ""}`} onDone={() => setPrinting(false)}><BillSheet bill={b} shop={all.shop} /></PdfDocument>}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
        <div className="flex min-w-0 flex-col gap-4">
          <div className={cn(card, "flex flex-wrap items-center gap-2 p-2")}>
            <div className="nd-scroll-thin min-w-0 flex-1 overflow-x-auto"><Pick label={T.kind} value={b.kind} options={BILL_KINDS.map((k) => [k, T[k]] as const)} onChange={(kind) => set({ kind, no: nextNo(all.docs.filter((d) => d.id !== b.id), kind) })} /></div>
            <div className="flex max-sm:ml-auto">
              <button type="button" className={iconBtn} disabled={!work.canUndo} onClick={work.undo} aria-label={L.undo} title={L.undo}><Undo2 className="size-5" /></button>
              <button type="button" className={cn(iconBtn, "max-sm:hidden")} disabled={!work.canRedo} onClick={work.redo} aria-label={L.redo} title={L.redo}><Redo2 className="size-5" /></button>
              <button type="button" data-new className={iconBtn} onClick={() => add()} aria-label={T.fresh} title={T.fresh}><FilePlus2 className="size-5" /></button>
            </div>
          </div>
          <details open={ready && !all.shop.name ? true : undefined} className={cn(card, "group p-4 sm:p-5")}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold"><span>{T.shop}</span><span className="truncate font-normal text-muted-foreground">{all.shop.name}</span></summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label={T.shopName} className="sm:col-span-2"><Input data-in="shop" value={all.shop.name} maxLength={120} autoComplete="organization" onChange={(e) => setShop({ name: e.target.value }, "shop")} /></Field>
              <Field label={T.address}><Input value={all.shop.address} maxLength={200} onChange={(e) => setShop({ address: e.target.value }, "sa")} /></Field>
              <Field label={T.phone}><Input inputMode="tel" value={all.shop.phone} maxLength={60} onChange={(e) => setShop({ phone: e.target.value }, "sp")} /></Field>
              <div className="flex items-center gap-2 sm:col-span-2">
                <input ref={pick} type="file" accept="image/*" hidden data-logo onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void logoUrl(f).then((logo) => setShop({ logo }), () => toast(T.logoBad)); }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {all.shop.logo && <img src={all.shop.logo} alt="" className="h-11 w-auto max-w-24 rounded-lg bg-white object-contain p-1" />}
                <button type="button" onClick={() => pick.current?.click()} className={softBtn}><ImagePlus className="size-4" /> {all.shop.logo ? T.logoChange : T.logo}</button>
                {all.shop.logo && <button type="button" onClick={() => setShop({ logo: "" })} aria-label={T.logoRemove} title={T.logoRemove} className={iconBtn}><X className="size-4" /></button>}
              </div>
            </div>
          </details>
          <section className={cn(card, "grid grid-cols-2 gap-3 p-4 sm:p-5")}>
            {text("no", T.no, { max: 30 })}
            <Field label={T.date}><input type="date" value={b.date} onChange={(e) => set({ date: e.target.value }, "date")} className={cn(cell, "w-full")} /></Field>
            <h2 className="col-span-2 mt-1 text-sm font-semibold">{T.to}</h2>
            <div className="col-span-2">{text("to", T.toName)}</div>
            {text("toAddress", T.address, { max: 200 })}
            {text("toPhone", T.phone, { max: 60 })}
          </section>
          {b.kind === "receipt" ? (
            <section className={cn(card, "grid gap-3 p-4 sm:grid-cols-2 sm:p-5")}>
              {number("amount", T.amount)}
              {text("method", T.method, { placeholder: T.methodPh, max: 60 })}
              <div className="sm:col-span-2">{text("purpose", T.purpose, { max: 200 })}</div>
            </section>
          ) : (
            <section className={cn(card, "overflow-hidden")}>
              <h2 className="px-4 pt-4 text-sm font-semibold sm:px-5">{T.items}</h2>
              {b.kind === "invoice" && <p className="px-4 text-xs text-muted-foreground sm:px-5">{T.rowsHint}</p>}
              <ul className="mt-2">
                {b.items.map((i, k) => (
                  <li key={i.id} data-item className="grid grid-cols-[minmax(0,1fr)_2.75rem] gap-2 border-t border-border px-4 py-3 sm:px-5">
                    <Input aria-label={`${T.item} ${n(k + 1)}`} placeholder={T.item} value={i.name} maxLength={200} onChange={(e) => item(i.id, { name: e.target.value }, "n")} />
                    <button type="button" disabled={b.items.length < 2} onClick={() => set({ items: b.items.filter((x) => x.id !== i.id) })} aria-label={fill(L.remove, { name: i.name || n(k + 1) })} className={iconBtn}><Trash2 className="size-4" /></button>
                    <div className="col-span-2 flex items-center gap-2">
                      <input aria-label={T.qty} placeholder={T.qty} inputMode="decimal" value={i.qty} maxLength={10} onChange={(e) => item(i.id, { qty: e.target.value }, "q")} className={cn(cell, "w-16 text-center tabular-nums")} />
                      <input aria-label={T.unit} placeholder={T.unit} value={i.unit} maxLength={20} onChange={(e) => item(i.id, { unit: e.target.value }, "u")} className={cn(cell, "w-20 min-w-0")} />
                      {b.kind === "invoice" && <><input data-price aria-label={T.price} placeholder={T.price} inputMode="decimal" value={i.price} maxLength={14} onChange={(e) => item(i.id, { price: e.target.value }, "p")} className={cn(cell, "w-24 min-w-0 flex-1 tabular-nums sm:flex-none")} /><span className="ml-auto text-right text-sm font-semibold tabular-nums">{tk(sum.lines[k])}</span></>}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="border-t border-border p-3 sm:px-5"><button type="button" data-add disabled={b.items.length >= MAX_ITEMS} onClick={() => set({ items: [...b.items, newItem()] })} className={softBtn}><Plus className="size-4" /> {T.addItem}</button></div>
            </section>
          )}
          {b.kind === "invoice" && (
            <section className={cn(card, "grid grid-cols-2 gap-3 p-4 sm:p-5")}>
              <h2 className="col-span-2 text-sm font-semibold">{T.more}</h2>
              <Field label={T.discount}>
                <span className="flex gap-1.5"><Input data-in="discount" inputMode="decimal" value={b.discount} maxLength={12} onChange={(e) => set({ discount: e.target.value }, "discount")} className="min-w-0 flex-1" /><select aria-label={T.discount} value={b.discountBy} onChange={(e) => set({ discountBy: e.target.value as "taka" })} className={cn(cell, "w-16")}><option value="taka">৳</option><option value="percent">%</option></select></span>
              </Field>
              {number("vat", T.vat)}
              {number("extra", T.extra)}
              {number("paid", T.paid)}
              <div className="col-span-2">{text("method", T.method, { placeholder: T.methodPh, max: 60 })}</div>
            </section>
          )}
          <section className={cn(card, "flex flex-col gap-3 p-4 sm:p-5")}>
            <Field label={T.note}><Area value={b.note} maxLength={400} onChange={(e) => set({ note: e.target.value }, "note")} className="min-h-16" /></Field>
            <PaperLang label={T.lang} lang={b.lang} onChange={(lang) => set({ lang })} />
          </section>
        </div>
        <aside className="mt-4 flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:mt-0 lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-3xl">
          <section aria-label={T.preview} className={cn(card, "shrink-0 overflow-x-auto bg-white p-5 dark:bg-white")}><BillSheet bill={b} shop={all.shop} /></section>
          <button type="button" data-save disabled={!can} onClick={pdf} className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground disabled:opacity-40 max-lg:hidden"><FileDown className="size-5" /> {T.save}</button>
          {(all.docs.length > 1 || can) && (
            <section className={cn(card, "shrink-0 overflow-hidden")}>
              <h2 className="px-4 py-3 text-sm font-semibold">{T.kept}</h2>
              <ul data-kept className="max-h-72 overflow-y-auto">
                {all.docs.map((d) => (
                  <li key={d.id} className={cn("flex items-center border-t border-border pr-1", d.id === b.id && "bg-muted")}>
                    <button type="button" aria-current={d.id === b.id || undefined} onClick={() => work.set((x) => ({ ...x, open: d.id }))} className="min-w-0 flex-1 px-4 py-2.5 text-left text-sm"><span className="block truncate font-semibold">{d.to || T.noName}</span><span className="block truncate text-muted-foreground">{nameOf(d)}{d.kind === "challan" ? "" : ` · ${tk(sumBill(d).total)}`}</span></button>
                    <button type="button" onClick={() => add(d)} aria-label={`${T.copyOf}: ${nameOf(d)}`} title={T.copyOf} className={iconBtn}><Copy className="size-4" /></button>
                    <button type="button" onClick={() => void remove(d)} aria-label={`${T.del}: ${nameOf(d)}`} title={T.del} className={iconBtn}><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="px-1 text-xs text-muted-foreground">{L.saved}</p>
        </aside>
      </div>
      <StudioFoot label={T.save}>
        <p className="flex h-15 min-w-0 flex-col justify-center px-4"><span className="truncate text-xs text-muted-foreground">{b.kind === "challan" ? T.challan : T.total}</span><span data-total className="truncate text-xl font-bold leading-tight tabular-nums">{b.kind === "challan" ? b.no : tk(sum.total)}</span></p>
        <button type="button" disabled={!can} onClick={pdf} className={footBtn}><FileDown className="size-5" /> PDF</button>
      </StudioFoot>
    </div>
  );
}
