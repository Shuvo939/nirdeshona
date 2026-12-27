import type { PurchaseItem } from "@/lib/db/schema";
import { carriedDays, planDays, type PricedPlan } from "@/lib/plans/price";

/** Buying a plan, credit packs or both in one request (Step 4 of the AI plan). Pure rules, no database. */

export const MAX_QTY = 10;
export type Basket = { planId: string | null; packs: { id: string; qty: number }[] };
type PlanRow = PricedPlan & { id: string; nameBn: string; nameEn: string };
type PackRow = { id: string; nameBn: string; nameEn: string; credits: number; priceBdt: number; days: number };

/** The basket at today's prices; null when it is empty or names something that isn't sold. */
export function itemsOf(b: Basket, plans: PlanRow[], packs: PackRow[]): PurchaseItem[] | null {
  const items: PurchaseItem[] = [];
  if (b.planId) {
    const p = plans.find((x) => x.id === b.planId);
    const days = p && planDays(p);
    if (!p || !days || p.priceBdt < 1) return null;
    items.push({ kind: "plan", id: p.id, nameBn: p.nameBn, nameEn: p.nameEn, price: p.priceBdt, days });
  }
  const seen = new Set<string>();
  for (const { id, qty } of b.packs) {
    if (!qty) continue;
    const p = packs.find((x) => x.id === id);
    if (!p || seen.has(id) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return null;
    seen.add(id);
    items.push({ kind: "pack", id, nameBn: p.nameBn, nameEn: p.nameEn, price: p.priceBdt, qty, credits: p.credits, days: p.days });
  }
  return items.length ? items : null;
}

export const totalOf = (items: PurchaseItem[]) => items.reduce((n, i) => n + i.price * (i.kind === "pack" ? i.qty : 1), 0);

/** A bought plan starts now; what is left of the running one is added by its worth. */
export function newTerm(item: { price: number; days: number }, running: { startsAt: Date; endsAt: Date | null; paidBdt: number } | null, now: Date): { days: number; paidBdt: number } {
  const DAY = 86_400_000;
  if (!running?.endsAt || running.paidBdt <= 0) return { days: item.days, paidBdt: item.price };
  const termDays = Math.round((running.endsAt.getTime() - running.startsAt.getTime()) / DAY);
  const days = Math.min(termDays, (running.endsAt.getTime() - now.getTime()) / DAY);
  // Days of the new plan at its own daily price: the term given here is exactly `item.days` for `item.price`.
  const carried = carriedDays({ days, paidBdt: running.paidBdt, termDays }, { priceBdt: item.price, compareBdt: null, interval: "month", intervalCount: item.days / 30 });
  return { days: item.days + carried, paidBdt: item.price + Math.round((carried * item.price) / item.days) };
}

/** A page of this site to go back to: "/bn/study/pdf", never another address. */
export function safeBack(v: unknown): string | null {
  return typeof v === "string" && v.length <= 300 && /^\/(bn|en)(\/[A-Za-z0-9\-_/.]*)?(\?[A-Za-z0-9\-_=&%.]*)?$/.test(v) && !v.includes("//") && !v.includes("..") ? v : null;
}
