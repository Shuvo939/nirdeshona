import type { AccessTerm, PurchaseItem } from "@/lib/db/schema";
import { carriedDays, planDays, type PricedPlan } from "@/lib/plans/price";

/** Buying a plan, credit packs, courses or a package in one request. Pure rules, no database. */

export const MAX_QTY = 10;
export type Basket = { planId: string | null; packs: { id: string; qty: number }[]; courses?: string[]; packageId?: string | null };
type PlanRow = PricedPlan & { id: string; nameBn: string; nameEn: string };
type PackRow = { id: string; nameBn: string; nameEn: string; credits: number; priceBdt: number; days: number };

type Term = { accessDays: number | null; accessUntil: Date | null };
export type CourseRow = Term & { id: string; slug: string; title: string; priceBdt: number | null };
export type PackageRow = Term & { id: string; nameBn: string; nameEn: string; priceBdt: number | null; courseIds: string[]; proDays: number; credits: number };
export type Shop = { plans: PlanRow[]; packs: PackRow[]; courses?: CourseRow[]; packages?: PackageRow[] };

/** On sale: it has a price, and its last day hasn't passed. */
export const onSale = (x: Term & { priceBdt: number | null }, now = new Date()): boolean => !!x.priceBdt && x.priceBdt > 0 && (!x.accessUntil || x.accessUntil > now);
export const termOf = (x: Term): AccessTerm => ({ days: x.accessUntil ? null : x.accessDays, until: x.accessUntil?.toISOString() ?? null });

/** The plan whose Pro a package gives (every Pro plan includes the same things): the one with the shortest term. */
export function proPlan<P extends PricedPlan>(plans: P[]): P | null {
  return plans.filter((p) => p.interval !== "free" && p.priceBdt > 0 && planDays(p)).sort((a, b) => planDays(a)! - planDays(b)!)[0] ?? null;
}

/** What a package's parts cost one by one; null when a part has no price of its own. */
export function partsPrice(p: PackageRow, shop: Shop): number | null {
  let sum = 0;
  for (const id of p.courseIds) {
    const c = shop.courses?.find((x) => x.id === id);
    if (!c?.priceBdt) return null;
    sum += c.priceBdt;
  }
  if (p.proDays) {
    const plan = proPlan(shop.plans);
    if (!plan) return null;
    sum += Math.round((plan.priceBdt * p.proDays) / planDays(plan)!);
  }
  return p.credits ? null : sum || null;
}

/** When bought access ends. Time left from before is kept and added to; access for good stays for good. */
export function accessEnd(term: AccessTerm, had: Date | null | undefined, now: Date): Date | null {
  if (had === null || (!term.days && !term.until)) return null;
  const from = had && had > now ? had : now;
  if (term.until) return new Date(Math.max(from.getTime(), new Date(term.until).getTime()));
  return new Date(from.getTime() + term.days! * 86_400_000);
}

/** The basket at today's prices; null when it is empty or names something that isn't sold. */
export function itemsOf(b: Basket, plans: PlanRow[], packs: PackRow[], shop: Pick<Shop, "courses" | "packages"> = {}, now = new Date()): PurchaseItem[] | null {
  const items: PurchaseItem[] = [];
  let inside: string[] = [];
  if (b.packageId) {
    const p = shop.packages?.find((x) => x.id === b.packageId);
    if (!p || !onSale(p, now)) return null;
    const list = p.courseIds.map((id) => shop.courses?.find((c) => c.id === id));
    if (list.some((c) => !c)) return null;
    inside = p.courseIds;
    const plan = p.proDays ? proPlan(plans) : null;
    // One request starts one Pro term: a package with Pro doesn't go with a plan.
    if (p.proDays && (!plan || b.planId)) return null;
    const pro = plan && { planId: plan.id, days: p.proDays, worth: Math.min(p.priceBdt!, Math.round((plan.priceBdt * p.proDays) / planDays(plan)!)) };
    items.push({ kind: "package", id: p.id, nameBn: p.nameBn, nameEn: p.nameEn, price: p.priceBdt!, courses: list.map((c) => ({ id: c!.id, slug: c!.slug, title: c!.title })), credits: p.credits, pro, ...termOf(p) });
  }
  for (const id of new Set(b.courses ?? [])) {
    const c = shop.courses?.find((x) => x.id === id);
    if (!c || !onSale(c, now)) return null;
    // Already in the package: never paid twice.
    if (!inside.includes(id)) items.push({ kind: "course", id, slug: c.slug, nameBn: c.title, nameEn: c.title, price: c.priceBdt!, ...termOf(c) });
  }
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
