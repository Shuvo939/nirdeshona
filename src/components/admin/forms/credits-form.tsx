"use client";

import { useState } from "react";

import { giftCredits, saveCreditSettings } from "@/app/actions/credits";
import { ActionForm } from "@/components/admin/action-form";
import { MarginTable } from "@/components/admin/margin-table";
import { input, Label } from "@/components/admin/ui";
import { ACTIONS, CREDIT_TAKA, type Action } from "@/lib/credits/rules";

type Price = { action: Action; credits: number; covers: number; real: { n: number; taka: number } | null };
const taka = (v: number) => `৳${v.toLocaleString("en-US", { maximumFractionDigits: 3 })}`;

/** Credits a month, prices per job, and beside them what the plans would leave. */
export function CreditsForm({ free, pro, trial, plans, prices }: { free: number; pro: number; trial: number; plans: { slug: string; price: number; months: number }[]; prices: Price[] }) {
  const [credits, setCredits] = useState(pro);
  const [discount, setDiscount] = useState(0);
  const [cost, setCost] = useState<Record<string, number>>(Object.fromEntries(prices.map((p) => [p.action, p.credits])));
  return (
    <ActionForm action={saveCreditSettings}>
      {(s) => (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Label text="Free, a month" error={s?.fieldErrors?.free}>
              <input name="free" type="number" min={0} defaultValue={free} required className={input} />
            </Label>
            <Label text="Pro, a month" hint="The same for every Pro plan" error={s?.fieldErrors?.pro}>
              <input name="pro" type="number" min={0} value={credits} onChange={(e) => setCredits(Number(e.target.value))} required className={input} />
            </Label>
            <Label text="Whole trial" hint="Once per person" error={s?.fieldErrors?.trial}>
              <input name="trial" type="number" min={0} defaultValue={trial} required className={input} />
            </Label>
          </div>
          <fieldset className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <legend className="mb-1.5 font-medium">New monthly numbers count from</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name="when" value="next" defaultChecked className="size-4" /> each person&apos;s next period
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="when" value="now" className="size-4" /> now (raises are added, nothing is taken away)
            </label>
          </fieldset>
          <div className="rounded-2xl border border-border p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold">What the plans leave</h3>
              <label className="flex items-center gap-2 text-sm">
                With a further discount of
                <input type="number" min={0} max={90} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className={`${input} h-9 w-20`} /> %
              </label>
            </div>
            <MarginTable plans={plans} credits={credits} discount={discount} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  {["Job", "Credits", "Covers up to", "Real average, 30 days"].map((h) => (
                    <th key={h} className="py-2 pr-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {prices.map((p) => {
                  const covers = (cost[p.action] || 0) * CREDIT_TAKA;
                  return (
                    <tr key={p.action}>
                      <td className="py-2 pr-3">{ACTIONS[p.action].en}</td>
                      <td className="py-2 pr-3">
                        <input name={`p:${p.action}`} type="number" min={1} max={1000} required value={cost[p.action]} onChange={(e) => setCost({ ...cost, [p.action]: Number(e.target.value) })} aria-label={`Credits: ${ACTIONS[p.action].en}`} className={`${input} h-9 w-24`} />
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{taka(covers)}</td>
                      <td className="py-2 pr-3 tabular-nums">{p.real ? <span className={p.real.taka > covers ? "font-semibold text-danger" : ""}>{taka(p.real.taka)} <span className="font-normal text-muted-foreground">({p.real.n} calls)</span></span> : <span className="text-muted-foreground">no calls yet</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ActionForm>
  );
}

/** Gift credits to one person or a pasted list. */
export function GiftForm({ to }: { to?: string }) {
  return (
    <ActionForm action={giftCredits} submitLabel="Give credits">
      {(s) => (
        <>
          <Label text="To" hint="Usernames or e-mail addresses, one or many" error={s?.fieldErrors?.people}>
            <textarea name="people" rows={2} required defaultValue={to} className={input} />
          </Label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="Credits" error={s?.fieldErrors?.amount}>
              <input name="amount" type="number" min={1} required className={input} />
            </Label>
            <Label text="Days until they end" hint="0 = they don't end" error={s?.fieldErrors?.days}>
              <input name="days" type="number" min={0} defaultValue={365} required className={input} />
            </Label>
          </div>
          <Label text="Reason" hint="Kept in the activity log" error={s?.fieldErrors?.reason}>
            <input name="reason" required className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}
