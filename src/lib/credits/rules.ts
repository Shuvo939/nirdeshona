/*
 * AI credits, the pure part (docs/ARCHITECTURE.md, "AI credits"): what each AI job costs, which
 * period's credits a person is on, and what a plan leaves. One credit covers at most ৳0.05 of our
 * own AI cost; that figure is for the admin only and never goes to a member's page or API answer.
 */

export const ACTIONS = {
  tutor: { credits: 4, bn: "দিশার পড়ার উত্তর", en: "Study answer from Disha" },
  pdf: { credits: 4, bn: "PDF সহকারীর উত্তর", en: "PDF assistant answer" },
  pdfjob: { credits: 10, bn: "PDF-এর সারাংশ, সংজ্ঞা বা প্রশ্ন", en: "PDF summary, definitions or questions" },
  grade: { credits: 3, bn: "প্র্যাকটিসের লিখিত উত্তর মূল্যায়ন", en: "Marking a written practice answer" },
  writing: { credits: 5, bn: "লিখিত উত্তর যাচাই", en: "Written-answer check" },
  coach: { credits: 7, bn: "কোচের পরিকল্পনা", en: "Coach's plan" },
  summary: { credits: 10, bn: "নোটের সারাংশ", en: "Note summary" },
  quiz5: { credits: 15, bn: "৫ প্রশ্নের কুইজ", en: "Quiz of 5 questions" },
  quiz10: { credits: 25, bn: "১০ প্রশ্নের কুইজ", en: "Quiz of 10 questions" },
  cv: { credits: 4, bn: "সিভি বা চিঠির লেখা", en: "Words for a CV or letter" },
  scan: { credits: 4, bn: "ছবি থেকে এক পৃষ্ঠা লেখা পড়া", en: "Reading one page from a photo" },
} as const satisfies Record<string, { credits: number; bn: string; en: string }>;

export type Action = keyof typeof ACTIONS;
export const ACTION_KEYS = Object.keys(ACTIONS) as Action[];
export const isAction = (k: string): k is Action => Object.hasOwn(ACTIONS, k);
export type Prices = Record<Action, number>;
/** The price list in use: the built-in one with the admin's changes on top. */
export const priceList = (rows: { action: string; credits: number }[]): Prices =>
  Object.fromEntries(ACTION_KEYS.map((k) => [k, rows.find((r) => r.action === k)?.credits ?? ACTIONS[k].credits])) as Prices;

const DHAKA_MS = 6 * 3600_000;
/** When today, or this month, began in Dhaka. */
export function dhakaStart(of: "day" | "month", now: Date): Date {
  const d = new Date(now.getTime() + DHAKA_MS);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), of === "day" ? d.getUTCDate() : 1) - DHAKA_MS);
}
const DAY = 86_400_000;

/* ------------------------------------------------------- may it be taken? */

/** What a person may say beside the price: this once, this and the next four, all day, or from now on up to so many each. */
export const ALLOWS = ["once", "times", "day", "always"] as const;
export type Allow = (typeof ALLOWS)[number];
export const TIMES = 5;
/** "From now on": up to how many an answer may take, for one that costs this much now. */
export const alwaysUpTo = (price: number) => Math.max(5, price);

/** What stands now, without being asked. */
export type Permissions = { /** Up to this many each; 0 = ask. */ upTo: number; times: number; timesUpTo: number; dayUntil: Date | null; dayUpTo: number };
export type Permit = "times" | "day" | "upto";
/** Which permission covers this price now; null: they must be asked. What doesn't run out is used before what does. */
export function permitFor(p: Permissions | null | undefined, price: number, now: Date): Permit | null {
  if (!p) return null;
  if (p.upTo >= price) return "upto";
  if (p.dayUntil && p.dayUntil > now && p.dayUpTo >= price) return "day";
  return p.times > 0 && p.timesUpTo >= price ? "times" : null;
}
/** What the word they said changes. "Once" changes nothing. */
export function allowed(a: Allow, price: number, now: Date): Partial<Permissions> | null {
  const none = { times: 0, timesUpTo: 0, dayUntil: null, dayUpTo: 0 };
  if (a === "times") return { ...none, times: TIMES, timesUpTo: price };
  if (a === "day") return { ...none, dayUntil: new Date(dhakaStart("day", now).getTime() + DAY), dayUpTo: price };
  return a === "always" ? { ...none, upTo: alwaysUpTo(price) } : null;
}
/** For the line in the chat: which permission stands, and how many times are left. */
export type Standing = { by: Permit; left?: number; upTo?: number };
export function standing(p: Permissions | null | undefined, price: number, now: Date): Standing | null {
  const by = permitFor(p, price, now);
  return by && { by, ...(by === "times" && { left: p!.times }), ...(by === "upto" && { upTo: p!.upTo }) };
}
/** Why a use was taken, as it is kept and shown in the history. */
export const WHYS = ["pressed", "times", "day", "upto", "exam"] as const;
export type Why = (typeof WHYS)[number];
export function readWhy(v: string | null): { why: Why; upTo?: number } | null {
  const [why, n] = (v ?? "").split(":");
  return (WHYS as readonly string[]).includes(why) ? { why: why as Why, ...(n && { upTo: Number(n) }) } : null;
}

/** The same clock time `n` months after `start` in Dhaka; the 29th–31st fall back to a short month's last day. */
export function addMonths(start: Date, n: number): Date {
  const d = new Date(start.getTime() + DHAKA_MS);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  const at = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
  return new Date(at - DHAKA_MS);
}

/** What the plan gives now: how many credits, under which key (once per key), and until when. */
export type Allowance = { key: string; credits: number; from: Date; until: Date | null };
export type PlanCredits = { credits: number; trialCredits: number };
export type SubPeriod = { id: string; source: string; startsAt: Date; endsAt: Date | null };

/**
 * Free: a calendar month (Dhaka). A paid plan: month by month from the day it began, never more
 * months than were bought (30 days is one month, also in February). A trial: once, for all of it.
 */
export function allowanceOf(plan: PlanCredits | null, sub: SubPeriod | null, now = new Date()): Allowance {
  if (!sub) {
    const d = new Date(now.getTime() + DHAKA_MS);
    const from = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - DHAKA_MS);
    return { key: `free:${d.toISOString().slice(0, 7)}`, credits: plan?.credits ?? 0, from, until: addMonths(from, 1) };
  }
  if (sub.source === "trial") return { key: `trial:${sub.id}`, credits: plan?.trialCredits ?? 0, from: sub.startsAt, until: sub.endsAt };
  const months = sub.endsAt ? Math.max(1, Math.round((sub.endsAt.getTime() - sub.startsAt.getTime()) / DAY / 30)) : Infinity;
  let i = 0;
  while (i + 1 < months && addMonths(sub.startsAt, i + 1) <= now) i++;
  return { key: `sub:${sub.id}:${i}`, credits: plan?.credits ?? 0, from: addMonths(sub.startsAt, i), until: i + 1 < months ? addMonths(sub.startsAt, i + 1) : sub.endsAt };
}

/* ------------------------------------------------------------- admin only */

/** The most one credit may cost us, in taka. Admin pages only. */
export const CREDIT_TAKA = 0.05;
export const MAX_COST_SHARE = 0.45;
export const MIN_KEEP_SHARE = 0.7;

export type MarginRow = { slug: string; months: number; price: number; perMonth: number; discount: number; credits: number; aiCost: number; keeps: number; warn: ("cost" | "thin")[] };

/**
 * What each paid plan leaves a month if every credit is used, with a further discount (a group's
 * 10%, a coupon) taken off the price first. Warnings only; nothing is stopped.
 */
export function margins(plans: { slug: string; price: number; months: number }[], credits: number, extraDiscount = 0): MarginRow[] {
  const round = (v: number) => Math.round(v * 100) / 100;
  const rows = plans
    .filter((p) => p.price > 0 && p.months > 0)
    .map((p) => {
      const price = round(p.price * (1 - extraDiscount / 100));
      const perMonth = price / p.months;
      const aiCost = credits * CREDIT_TAKA;
      return { slug: p.slug, months: p.months, price, perMonth, credits, aiCost, keeps: perMonth - aiCost };
    })
    .sort((a, b) => a.months - b.months);
  const full = plans.filter((p) => p.months === 1 && p.price > 0)[0]?.price ?? 0;
  // Compared with the monthly plan at its full price: that is what the longer plan gives up.
  const monthKeeps = full ? full - credits * CREDIT_TAKA : null;
  return rows.map((r) => ({
    ...r,
    perMonth: round(r.perMonth),
    aiCost: round(r.aiCost),
    keeps: round(r.keeps),
    discount: full ? Math.max(0, Math.round((1 - r.perMonth / full) * 100)) : 0,
    warn: [...(r.aiCost > r.perMonth * MAX_COST_SHARE ? (["cost"] as const) : []), ...(monthKeeps !== null && r.months > 1 && r.keeps < monthKeeps * MIN_KEEP_SHARE ? (["thin"] as const) : [])],
  }));
}
