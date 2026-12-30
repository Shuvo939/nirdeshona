import { newId, num, round2, str } from "../results/numbers";

/* Money receipts, invoices and delivery challans, kept on this device. */
export const BILL_KEY = "nd.mine.bills.v1";
export const BILL_KINDS = ["receipt", "invoice", "challan"] as const;
export type BillKind = (typeof BILL_KINDS)[number];
export type Item = { id: number; name: string; qty: string; unit: string; price: string };
export type Bill = { id: number; kind: BillKind; lang: "bn" | "en"; no: string; date: string; to: string; toAddress: string; toPhone: string; items: Item[]; discount: string; discountBy: "taka" | "percent"; vat: string; extra: string; paid: string; amount: string; purpose: string; method: string; note: string };
export type Shop = { name: string; address: string; phone: string; logo: string };
export type Bills = { shop: Shop; open: number; docs: Bill[] };
export const MAX_BILLS = 50;
export const MAX_ITEMS = 60;

export const newItem = (): Item => ({ id: newId(), name: "", qty: "1", unit: "", price: "" });
/** One more than the highest number given so far to this kind. */
export function nextNo(docs: Bill[], kind: BillKind): string {
  const top = Math.max(0, ...docs.filter((d) => d.kind === kind).map((d) => Number(/(\d+)\D*$/.exec(d.no)?.[1] ?? 0)));
  return String(top + 1).padStart(3, "0");
}
export const newBill = (kind: BillKind, lang: "bn" | "en", date: string, docs: Bill[] = []): Bill => ({ id: newId(), kind, lang, no: nextNo(docs, kind), date, to: "", toAddress: "", toPhone: "", items: [newItem()], discount: "", discountBy: "taka", vat: "", extra: "", paid: "", amount: "", purpose: "", method: "", note: "" });
export const emptyShop: Shop = { name: "", address: "", phone: "", logo: "" };

const lineOf = (i: Item) => round2((num(i.qty) ?? 0) * (num(i.price) ?? 0));
export function sumBill(b: Bill) {
  if (b.kind === "receipt") {
    const total = round2(num(b.amount) ?? 0);
    return { lines: [] as number[], sub: total, off: 0, vat: 0, extra: 0, total, paid: total, due: 0 };
  }
  const lines = b.items.map(lineOf);
  const sub = round2(lines.reduce((s, x) => s + x, 0));
  const d = num(b.discount) ?? 0;
  const off = Math.min(sub, round2(b.discountBy === "percent" ? (sub * d) / 100 : d));
  const vat = round2(((sub - off) * (num(b.vat) ?? 0)) / 100);
  const extra = round2(num(b.extra) ?? 0);
  const total = round2(sub - off + vat + extra);
  const paid = round2(num(b.paid) ?? 0);
  return { lines, sub, off, vat, extra, total, paid, due: round2(total - paid) };
}
/** Something worth saving stands on it. */
export const hasWork = (b: Bill) => (b.kind === "receipt" ? !!num(b.amount) : b.items.some((i) => i.name.trim()));

const one = <T extends string>(v: unknown, of: readonly T[], or: T): T => (of.includes(v as T) ? (v as T) : or);
/** Whatever this device had, in the right shape; nothing broken gets through. */
export function parseBills(v: unknown, lang: "bn" | "en", today: string): Bills {
  const o = (v && typeof v === "object" ? v : {}) as { shop?: Partial<Shop>; open?: number; docs?: unknown };
  const logo = str(o.shop?.logo, 400_000);
  const shop = { name: str(o.shop?.name, 120), address: str(o.shop?.address, 200), phone: str(o.shop?.phone, 60), logo: /^data:image\/(?:png|jpeg);base64,/.test(logo) ? logo : "" };
  const docs = (Array.isArray(o.docs) ? o.docs : []).slice(0, MAX_BILLS).flatMap((x: Partial<Bill> | null): Bill[] => {
    if (!x || typeof x !== "object" || typeof x.id !== "number") return [];
    const items = (Array.isArray(x.items) ? x.items : []).slice(0, MAX_ITEMS).filter((i) => i && typeof i === "object").map((i) => ({ id: typeof i.id === "number" ? i.id : newId(), name: str(i.name, 200), qty: str(i.qty, 12), unit: str(i.unit, 20), price: str(i.price, 16) }));
    return [{
      id: x.id, kind: one(x.kind, BILL_KINDS, "invoice"), lang: one(x.lang, ["bn", "en"] as const, lang), no: str(x.no, 30), date: str(x.date, 10), to: str(x.to, 120), toAddress: str(x.toAddress, 200), toPhone: str(x.toPhone, 60),
      items: items.length ? items : [newItem()], discount: str(x.discount, 12), discountBy: one(x.discountBy, ["taka", "percent"] as const, "taka"), vat: str(x.vat, 8), extra: str(x.extra, 12), paid: str(x.paid, 14), amount: str(x.amount, 14), purpose: str(x.purpose, 200), method: str(x.method, 60), note: str(x.note, 400),
    }];
  });
  if (!docs.length) docs.push(newBill("invoice", lang, today));
  return { shop, docs, open: docs.some((d) => d.id === o.open) ? o.open! : docs[0].id };
}
