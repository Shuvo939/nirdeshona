import "server-only";

import { and, asc, desc, eq, getTableColumns, gt, gte, lt, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { creditCharges, creditChoices, creditGrants, creditLedger, creditPrices, plans } from "@/lib/db/schema";
import { notify } from "@/lib/community/notify";
import { activePlan } from "@/lib/plans";

import { allowanceOf, dhakaStart, priceList, type Action, type Allowance, type Prices } from "./rules";

export * from "./rules";

/*
 * AI credits (Step 4 of the AI plan). One number per person, made of grants: the plan's credits for the
 * running period (made on first use, unused ones don't carry over) and packs or gifts. Spent in that
 * order, the ones that end first first.
 *
 * Every change happens in one transaction that holds the person's own lock, so requests sent at the
 * same moment, a retry or a queue delivering twice can't take the same credit twice or go below zero,
 * and writes a `credit_ledger` row. Live exams, competitions and bought courses never come here.
 */

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Grant = typeof creditGrants.$inferSelect;
type LedgerKind = (typeof creditLedger.$inferSelect)["kind"];

const FEATURE = "ai";
const open = (g: Grant, now: Date) => g.remaining > 0 && (!g.expiresAt || g.expiresAt > now);
const sum = (rows: Grant[]) => rows.reduce((n, g) => n + g.remaining, 0);
/** The plan's own first, then what ends first; one without an end last. */
const inOrder = (a: Grant, b: Grant) =>
  Number(b.source === "plan") - Number(a.source === "plan") || (a.expiresAt?.getTime() ?? Infinity) - (b.expiresAt?.getTime() ?? Infinity) || a.createdAt.getTime() - b.createdAt.getTime();

export async function creditPriceList(): Promise<Prices> {
  return priceList(await db.select({ action: creditPrices.action, credits: creditPrices.credits }).from(creditPrices));
}

async function myAllowance(userId: string, now: Date): Promise<{ allowance: Allowance; plan: Plan; paid: boolean }> {
  const { plan, sub } = await activePlan(userId);
  return { allowance: allowanceOf(plan, sub, now), plan, paid: !!sub };
}

type Plan = typeof plans.$inferSelect | null;
/** What a raise "from now" adds to a period that had already begun. */
const raise = (g: Grant, plan: Plan) => (g.periodKey?.startsWith("trial:") || !plan?.creditsNow || !plan.creditsNowAt || plan.creditsNowAt <= g.createdAt ? 0 : Math.max(0, plan.creditsNow - g.amount));

/** The same rows a write would leave behind, worked out without writing. */
function view(grants: Grant[], a: Allowance, plan: Plan, now: Date) {
  const current = grants.find((g) => g.periodKey === a.key);
  const topUp = current ? raise(current, plan) : 0;
  const ofPlan = !a.until || a.until > now ? (current ? current.remaining + current.parked + topUp : a.credits) : 0;
  const bought = grants.filter((g) => g.source !== "plan" && open(g, now));
  return { ofPlan, bought, amount: current ? current.amount + topUp : a.credits, total: ofPlan + sum(bought) };
}

export type CreditBalance = {
  total: number;
  /** Left of this period's plan credits, and how many there were. */
  plan: number;
  planAmount: number;
  /** When the plan's credits start again (null: a plan without an end, or a trial, which gives them once). */
  renewsAt: string | null;
  bought: number;
  /** The next bought credits to end. */
  boughtUntil: string | null;
  paid: boolean;
};

/** What the person can spend now (reads only). */
export async function creditBalance(userId: string): Promise<CreditBalance> {
  const now = new Date();
  const [{ allowance, plan, paid }, grants] = await Promise.all([
    myAllowance(userId, now),
    db.select().from(creditGrants).where(and(eq(creditGrants.userId, userId), eq(creditGrants.feature, FEATURE), or(gt(creditGrants.remaining, 0), sql`${creditGrants.periodKey} is not null and (${creditGrants.expiresAt} is null or ${creditGrants.expiresAt} > now())`))),
  ]);
  const v = view(grants, allowance, plan, now);
  return {
    total: v.total,
    plan: v.ofPlan,
    planAmount: v.amount,
    renewsAt: allowance.key.startsWith("trial:") ? null : (allowance.until?.toISOString() ?? null),
    bought: sum(v.bought),
    boughtUntil: v.bought.map((g) => g.expiresAt).filter((d) => d !== null).sort((a, b) => a.getTime() - b.getTime())[0]?.toISOString() ?? null,
    paid,
  };
}

/** Everything that changes a balance runs in here: one at a time per person, with the period brought up to date first. */
async function change<T>(userId: string, work: (tx: Tx, s: { grants: Grant[]; current: Grant | null; log: (e: { delta: number; kind: LedgerKind; action?: string; ref?: string | null; chargeId?: string; grantId?: string }) => Promise<void> }) => Promise<T>): Promise<T> {
  const now = new Date();
  const { allowance, plan } = await myAllowance(userId, now);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`credits:${userId}`}, 0))`);
    const grants = await tx.select().from(creditGrants).where(and(eq(creditGrants.userId, userId), eq(creditGrants.feature, FEATURE), or(gt(creditGrants.remaining, 0), gt(creditGrants.parked, 0), eq(creditGrants.periodKey, allowance.key))));
    const [last] = await tx.select({ seq: creditLedger.seq, balance: creditLedger.balance }).from(creditLedger).where(eq(creditLedger.userId, userId)).orderBy(desc(creditLedger.seq)).limit(1);
    let seq = last?.seq ?? 0;
    let balance = last?.balance ?? 0;
    const log = async (e: { delta: number; kind: LedgerKind; action?: string; ref?: string | null; chargeId?: string; grantId?: string }) => {
      if (!e.delta) return;
      balance += e.delta;
      await tx.insert(creditLedger).values({ userId, seq: ++seq, balance, ...e });
    };
    const set = async (g: Grant, v: Partial<Grant>) => {
      Object.assign(g, v);
      await tx.update(creditGrants).set(v).where(eq(creditGrants.id, g.id));
    };

    for (const g of grants) {
      const over = !!g.expiresAt && g.expiresAt <= now;
      if (over && g.remaining) {
        await log({ delta: -g.remaining, kind: "expire", grantId: g.id });
        await set(g, { remaining: 0, parked: 0 });
      } else if (g.source === "plan" && g.periodKey !== allowance.key && g.remaining) {
        // Another plan runs now: its credits start at once, what was left of the old ones is not added.
        await log({ delta: -g.remaining, kind: "change", grantId: g.id });
        await set(g, { remaining: 0, parked: g.parked + g.remaining });
      }
    }
    let current = grants.find((g) => g.periodKey === allowance.key) ?? null;
    const running = !allowance.until || allowance.until > now;
    if (!current && running && allowance.credits > 0) {
      const [made] = await tx
        .insert(creditGrants)
        .values({ userId, feature: FEATURE, amount: allowance.credits, remaining: allowance.credits, expiresAt: allowance.until, source: "plan", periodKey: allowance.key })
        .returning();
      grants.push(made);
      current = made;
      await log({ delta: made.amount, kind: "plan", grantId: made.id });
    } else if (current && running) {
      const up = raise(current, plan);
      if (current.parked || up) {
        const add = current.parked + up;
        await set(current, { remaining: current.remaining + add, parked: 0, amount: current.amount + up });
        await log({ delta: add, kind: "plan", grantId: current.id });
      }
    }
    return work(tx, { grants, current, log });
  });
}

export type Charge = { id: string; userId: string; amount: number; remaining: number };
/** `limit`: the person's own ceiling for the day or month is reached (credit_choices). */
export type ChargeResult = { ok: true; charge: Charge; repeat: boolean } | { ok: false; remaining: number; price: number; limit?: "day" | "month" };

/**
 * Take credits before the work. `key` names the job: asked for again (a retry, a queue delivering
 * twice) it returns the first charge and takes nothing. `atMost` takes what there is when there is
 * too little, as long as one credit is left (an exam's written answers are never half marked).
 */
export async function takeCredits(userId: string, a: { action: Action; key: string; times?: number; ref?: string | null; atMost?: boolean; settled?: boolean }): Promise<ChargeResult> {
  const price = (await creditPriceList())[a.action] * (a.times ?? 1);
  const done = await change(userId, async (tx, { grants, current, log }) => {
    const now = new Date();
    const pay = grants.filter((g) => open(g, now)).sort(inOrder);
    const had = sum(pay);
    const [old] = await tx.select().from(creditCharges).where(and(eq(creditCharges.userId, userId), eq(creditCharges.key, a.key)));
    if (old && old.status !== "released") return { ok: true as const, repeat: true, charge: { id: old.id, userId, amount: old.amount, remaining: had }, alert: 0 };
    const amount = a.atMost ? Math.min(price, had) : price;
    if (had < amount || (a.atMost && had < 1)) return { ok: false as const, remaining: had, price };
    // Their own ceilings, read inside the person's lock so requests at the same moment can't slip past. Exam answers are always marked.
    if (a.action !== "grade") {
      const [mine] = await tx.select().from(creditChoices).where(eq(creditChoices.userId, userId));
      for (const limit of ["day", "month"] as const) {
        const most = limit === "day" ? mine?.perDay : mine?.perMonth;
        if (most == null) continue;
        const [{ n }] = await tx
          .select({ n: sql<number>`coalesce(-sum(${creditLedger.delta}), 0)::int` })
          .from(creditLedger)
          .where(and(eq(creditLedger.userId, userId), sql`${creditLedger.kind} in ('use', 'refund')`, gte(creditLedger.createdAt, dhakaStart(limit, now))));
        if (n + amount > most) return { ok: false as const, remaining: had, price, limit };
      }
    }
    const parts: { grant: string; n: number }[] = [];
    let left = amount;
    for (const g of pay) {
      if (!left) break;
      const n = Math.min(left, g.remaining);
      await tx.update(creditGrants).set({ remaining: g.remaining - n }).where(eq(creditGrants.id, g.id));
      parts.push({ grant: g.id, n });
      left -= n;
    }
    const values = { action: a.action, amount, parts, status: a.settled ? ("done" as const) : ("held" as const), settledAt: a.settled ? now : null, createdAt: now };
    const [row] = await tx
      .insert(creditCharges)
      .values({ userId, key: a.key, ...values })
      .onConflictDoUpdate({ target: [creditCharges.userId, creditCharges.key], set: values })
      .returning({ id: creditCharges.id });
    await log({ delta: -amount, kind: "use", action: a.action, ref: a.ref, chargeId: row.id });
    // Told once per period when a fifth is left, and once when nothing is.
    const after = had - amount;
    const level = after === 0 ? 2 : current && after <= current.amount / 5 ? 1 : 0;
    const alert = current && level > current.alerted ? level : 0;
    if (alert && current) await tx.update(creditGrants).set({ alerted: alert }).where(eq(creditGrants.id, current.id));
    return { ok: true as const, repeat: false, charge: { id: row.id, userId, amount, remaining: after }, alert };
  });
  if (!done.ok) return done;
  if (done.alert) await tell(userId, done.alert, done.charge.remaining).catch((err) => console.warn("[credits] notice", err instanceof Error ? err.message : err));
  return { ok: true, charge: done.charge, repeat: done.repeat };
}

/* ------------------------------------------------------- how a person wants to spend */

export type CreditChoice = { /** Up to this many without asking; 0 = always ask. */ upTo: number; perDay: number | null; perMonth: number | null };
/** null = never chosen: they are asked, with the explanation. */
export async function creditChoice(userId: string): Promise<CreditChoice | null> {
  const [row] = await db.select({ upTo: creditChoices.upTo, perDay: creditChoices.perDay, perMonth: creditChoices.perMonth }).from(creditChoices).where(eq(creditChoices.userId, userId));
  return row ?? null;
}
export async function chooseCredits(userId: string, v: Partial<CreditChoice>): Promise<void> {
  const row = { ...v, updatedAt: new Date() };
  await db.insert(creditChoices).values({ userId, ...row }).onConflictDoUpdate({ target: creditChoices.userId, set: row });
}

/** Was this job paid for before (and the credits not given back)? */
export async function paidBefore(userId: string, key: string): Promise<boolean> {
  const [row] = await db.select({ status: creditCharges.status }).from(creditCharges).where(and(eq(creditCharges.userId, userId), eq(creditCharges.key, `run:${key}`)));
  return !!row && row.status !== "released";
}

/** Note on a charge what it paid for (a keyed hash, see lib/help/pay-back), so everyone who paid for a wrong answer gets it back. */
export async function markCharge(userId: string, key: string, ref: string): Promise<void> {
  await db.execute(sql`update credit_ledger l set ref = ${ref} from credit_charges c where c.user_id = ${userId} and c.key = ${key} and l.charge_id = c.id and l.kind = 'use'`);
}
/** Give back every charge with this note. Returns who got how much. */
export async function returnAll(ref: string): Promise<{ userId: string; credits: number }[]> {
  const rows = await db.select({ userId: creditCharges.userId, key: creditCharges.key }).from(creditLedger).innerJoin(creditCharges, eq(creditCharges.id, creditLedger.chargeId)).where(and(eq(creditLedger.ref, ref), eq(creditLedger.kind, "use"), eq(creditCharges.status, "done")));
  const out: { userId: string; credits: number }[] = [];
  for (const r of rows) {
    const credits = await returnPart(r.userId, r.key, Number.MAX_SAFE_INTEGER).catch(() => 0);
    if (credits) out.push({ userId: r.userId, credits });
  }
  return out;
}

/** The work succeeded: the credits stay spent. */
export async function keepCharge(c: Pick<Charge, "id">): Promise<void> {
  await db.update(creditCharges).set({ status: "done", settledAt: new Date() }).where(and(eq(creditCharges.id, c.id), eq(creditCharges.status, "held")));
}

/** The work failed: give the credits back where they came from, once. */
export async function refundCharge(c: Pick<Charge, "id" | "userId">): Promise<boolean> {
  return change(c.userId, async (tx, { log }) => {
    const [row] = await tx.update(creditCharges).set({ status: "released", settledAt: new Date() }).where(and(eq(creditCharges.id, c.id), eq(creditCharges.status, "held"))).returning();
    if (!row) return false;
    for (const p of row.parts) await tx.update(creditGrants).set({ remaining: sql`${creditGrants.remaining} + ${p.n}` }).where(eq(creditGrants.id, p.grant));
    await log({ delta: row.amount, kind: "refund", action: row.action, chargeId: row.id });
    return true;
  });
}

/** Give back part of a settled charge (one answer of an exam couldn't be marked). Never more than was taken. */
export async function returnPart(userId: string, key: string, credits: number): Promise<number> {
  return change(userId, async (tx, { log }) => {
    const [row] = await tx.select().from(creditCharges).where(and(eq(creditCharges.userId, userId), eq(creditCharges.key, key), eq(creditCharges.status, "done")));
    const back = Math.min(credits, row?.amount ?? 0);
    if (!row || back < 1) return 0;
    let left = back;
    const parts = row.parts.map((p) => ({ ...p }));
    for (const p of [...parts].reverse()) {
      const n = Math.min(left, p.n);
      if (!n) continue;
      await tx.update(creditGrants).set({ remaining: sql`${creditGrants.remaining} + ${n}` }).where(eq(creditGrants.id, p.grant));
      p.n -= n;
      left -= n;
    }
    await tx.update(creditCharges).set({ amount: row.amount - back, parts: parts.filter((p) => p.n > 0) }).where(eq(creditCharges.id, row.id));
    await log({ delta: back, kind: "refund", action: row.action, ref: key.startsWith("attempt:") ? key : null, chargeId: row.id });
    return back;
  });
}

/** Add bought or gifted credits. `days` null = they don't end. `once`: a name for this gift, which then can't be given twice. */
export async function addCredits(userId: string, g: { amount: number; source: "pack" | "gift"; days: number | null; by?: string | null; note?: string | null; once?: string }): Promise<void> {
  await change(userId, async (tx, { log }) => {
    const [row] = await tx
      .insert(creditGrants)
      .values({ userId, feature: FEATURE, amount: g.amount, remaining: g.amount, source: g.source, expiresAt: g.days ? new Date(Date.now() + g.days * 86_400_000) : null, grantedBy: g.by ?? null, note: g.note ?? null, periodKey: g.once ?? null })
      .onConflictDoNothing()
      .returning({ id: creditGrants.id });
    if (row) await log({ delta: g.amount, kind: g.source, grantId: row.id });
  });
}

async function tell(userId: string, level: number, left: number) {
  const n = left.toLocaleString("bn-BD");
  const bn = level === 2 ? "আপনার AI ক্রেডিট শেষ। কবে নতুন ক্রেডিট আসবে দেখে নিন।" : `আপনার আর ${n} AI ক্রেডিট বাকি।`;
  const en = level === 2 ? "Your AI credits are used up. See when new ones come." : `You have ${left} AI credits left.`;
  await notify(userId, { kind: "system", title: "AI ক্রেডিট", body: bn, href: "/account?tab=usage", email: { title: "AI credits", body: en } });
}

/* ------------------------------------------------------------- history */

export type LedgerRow = { id: string; delta: number; balance: number; kind: LedgerKind; action: string | null; ref: string | null; at: string };

/** A person's history, newest first. */
export async function creditHistory(userId: string, q: { page?: number; per?: number; only?: "use" | "add" } = {}) {
  const per = q.per ?? 20;
  const page = Math.max(1, q.page ?? 1);
  const rows = await db
    .select({ ...getTableColumns(creditLedger), total: totalRows })
    .from(creditLedger)
    .where(and(eq(creditLedger.userId, userId), q.only === "use" ? lt(creditLedger.delta, 0) : q.only === "add" ? gt(creditLedger.delta, 0) : undefined))
    .orderBy(desc(creditLedger.seq))
    .limit(per)
    .offset((page - 1) * per);
  return { page, pages: paged(rows, page, per).pages, rows: rows.map((r): LedgerRow => ({ id: r.id, delta: r.delta, balance: r.balance, kind: r.kind, action: r.action, ref: r.ref, at: r.createdAt.toISOString() })) };
}

/** Credits spent in the last 30 days (Dhaka days), by day and by job; refunds are taken off. */
export async function creditUse(userId: string) {
  const since = sql`now() - interval '30 days'`;
  const net = sql<number>`(-sum(${creditLedger.delta}))::int`;
  const where = and(eq(creditLedger.userId, userId), sql`${creditLedger.kind} in ('use', 'refund')`, sql`${creditLedger.createdAt} > ${since}`);
  const day = sql<string>`to_char(${creditLedger.createdAt} at time zone 'Asia/Dhaka', 'YYYY-MM-DD')`;
  const [days, actions] = await Promise.all([
    db.select({ day, n: net }).from(creditLedger).where(where).groupBy(sql`1`).orderBy(sql`1`),
    db.select({ action: creditLedger.action, n: net }).from(creditLedger).where(where).groupBy(creditLedger.action).orderBy(desc(sql`2`)),
  ]);
  return { days, actions: actions.filter((a) => a.n > 0) };
}

/* ------------------------------------------------------------- upkeep */

/** Give back what a crashed worker held on to, and look for a balance that doesn't match its history. */
export async function creditUpkeep() {
  const stuck = await db.select({ id: creditCharges.id, userId: creditCharges.userId }).from(creditCharges).where(and(eq(creditCharges.status, "held"), lt(creditCharges.createdAt, new Date(Date.now() - 30 * 60_000)))).orderBy(asc(creditCharges.createdAt)).limit(200);
  let released = 0;
  for (const c of stuck) if (await refundCharge(c).catch(() => false)) released++;
  const wrong = await creditMismatches();
  if (wrong.length) console.error(`[credits] ${wrong.length} balance(s) don't match the ledger`);
  return { released, mismatched: wrong.length };
}

/** People whose grants don't add up to their ledger (should always be empty; shown in the admin). */
export async function creditMismatches(): Promise<{ userId: string; grants: number; ledger: number }[]> {
  const rows = await db.execute<{ user_id: string; grants: number; ledger: number }>(sql`
    select coalesce(g.user_id, l.user_id) as user_id, coalesce(g.n, 0)::int as grants, coalesce(l.n, 0)::int as ledger
    from (select user_id, sum(remaining) as n from credit_grants where feature = 'ai' group by 1) g
    full join (select user_id, sum(delta) as n from credit_ledger group by 1) l on l.user_id = g.user_id
    where coalesce(g.n, 0) <> coalesce(l.n, 0) limit 50`);
  return [...rows].map((r) => ({ userId: r.user_id, grants: Number(r.grants), ledger: Number(r.ledger) }));
}

/** For a tool's page: what is left, when more come, and the price list. */
export async function creditsFor(userId: string) {
  const [b, prices] = await Promise.all([creditBalance(userId), creditPriceList()]);
  return { left: b.total, renewsAt: b.renewsAt, prices };
}
