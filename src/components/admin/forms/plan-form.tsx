"use client";

import { useState } from "react";

import { savePlan } from "@/app/actions/plans";
import { ActionForm } from "@/components/admin/action-form";
import { MarginTable } from "@/components/admin/margin-table";
import { input, Label } from "@/components/admin/ui";
import { FEATURES, FEATURE_KEYS } from "@/lib/plans/features";
import { planMonths } from "@/lib/plans/price";

type Plan = {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string | null;
  descriptionEn: string | null;
  priceBdt: number;
  interval: "free" | "month" | "year" | "lifetime";
  intervalCount: number;
  compareBdt: number | null;
  featured: boolean;
  trialDays: number;
  sort: number;
  active: boolean;
  features: { feature: string; limit: number | null }[];
};

const PER = { day: "a day", month: "a month", total: "in total" };

/** Create / edit a plan and its feature limits. */
export function PlanForm({ plan, base, others, credits }: { plan?: Plan; base: string; others: { slug: string; price: number; months: number }[]; credits: number }) {
  // The plan as typed, for the margin table under the prices.
  const [draft, setDraft] = useState({ slug: plan?.slug ?? "new", price: plan?.priceBdt ?? 0, months: plan ? (planMonths(plan) ?? 0) : 1 });
  const track = (form: HTMLFormElement | null) => {
    if (!form) return;
    const f = new FormData(form);
    setDraft({ slug: String(f.get("slug") || "new"), price: Number(f.get("priceBdt")), months: planMonths({ interval: f.get("interval") as Plan["interval"], intervalCount: Number(f.get("intervalCount")) }) ?? 0 });
  };
  const value = (k: string) => {
    const f = plan?.features.find((x) => x.feature === k);
    if (!f) return "default";
    return f.limit === null ? "unlimited" : f.limit === 0 ? "off" : String(f.limit);
  };
  return (
    <ActionForm action={savePlan} redirectTo={base} submitLabel={plan ? "Save plan" : "Create plan"}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={plan?.id ?? ""} />
          <div className="grid gap-3 sm:grid-cols-2" onInput={(e) => track(e.currentTarget.closest("form"))}>
            <Label text="Name (Bangla)" error={s?.fieldErrors?.nameBn}>
              <input name="nameBn" defaultValue={plan?.nameBn} required className={input} />
            </Label>
            <Label text="Name (English)" error={s?.fieldErrors?.nameEn}>
              <input name="nameEn" defaultValue={plan?.nameEn} required className={input} />
            </Label>
            <Label text="Slug" hint="free, premium, premium-yearly…" error={s?.fieldErrors?.slug}>
              <input name="slug" defaultValue={plan?.slug} required className={input} />
            </Label>
            <Label text="Billing">
              <select name="interval" defaultValue={plan?.interval ?? "month"} className={input}>
                <option value="free">Free</option>
                <option value="month">Monthly</option>
                <option value="year">Yearly</option>
                {plan?.interval === "lifetime" && <option value="lifetime">Lifetime (old)</option>}
              </select>
            </Label>
            <Label text="Price (BDT)" error={s?.fieldErrors?.priceBdt}>
              <input name="priceBdt" type="number" min={0} defaultValue={plan?.priceBdt ?? 0} className={input} />
            </Label>
            <Label text="Length" hint="Intervals per purchase: Monthly × 3 = a quarter. One year at most" error={s?.fieldErrors?.intervalCount}>
              <input name="intervalCount" type="number" min={1} max={12} defaultValue={plan?.intervalCount ?? 1} className={input} />
            </Label>
            <Label text="Original price (BDT)" hint="Shown struck through; leave empty for none" error={s?.fieldErrors?.compareBdt}>
              <input name="compareBdt" type="number" min={0} defaultValue={plan?.compareBdt ?? ""} className={input} />
            </Label>
            <Label text="Trial days" error={s?.fieldErrors?.trialDays}>
              <input name="trialDays" type="number" min={0} defaultValue={plan?.trialDays ?? 0} className={input} />
            </Label>
            <Label text="Description (Bangla)">
              <textarea name="descriptionBn" rows={2} defaultValue={plan?.descriptionBn ?? ""} className={input} />
            </Label>
            <Label text="Description (English)">
              <textarea name="descriptionEn" rows={2} defaultValue={plan?.descriptionEn ?? ""} className={input} />
            </Label>
            <Label text="Order" hint="Higher wins when a user has two plans">
              <input name="sort" type="number" min={0} defaultValue={plan?.sort ?? 0} className={input} />
            </Label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
              <input type="checkbox" name="active" defaultChecked={plan?.active ?? true} className="size-4" /> Active (can be granted)
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
              <input type="checkbox" name="featured" defaultChecked={plan?.featured ?? false} className="size-4" /> Recommended (highlighted on /pricing)
            </label>
          </div>
          {draft.price > 0 && draft.months > 0 && (
            <div className="rounded-2xl border border-border p-4">
              <h3 className="mb-1 font-semibold">What the plans leave, with {credits} credits a month</h3>
              <MarginTable plans={[...others.filter((o) => o.slug !== plan?.slug), draft]} credits={credits} />
            </div>
          )}
          <fieldset className="rounded-2xl border border-border p-3">
            <legend className="px-1 text-sm font-semibold">Feature limits</legend>
            <p className="mb-3 text-xs text-muted-foreground">
              A number, <b>unlimited</b>, <b>off</b>, or <b>default</b> (the built-in free limit). Features marked “later” aren&apos;t live yet.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {FEATURE_KEYS.map((k) => (
                <Label key={k} text={`${FEATURES[k].en} — ${PER[FEATURES[k].period]}${FEATURES[k].live ? "" : " (later)"}`} hint={`default: ${FEATURES[k].free ?? "unlimited"}`} error={s?.fieldErrors?.[`f:${k}`]}>
                  <input name={`f:${k}`} defaultValue={value(k)} list="plan-limit-words" className={input} />
                </Label>
              ))}
            </div>
            <datalist id="plan-limit-words">
              <option value="default" />
              <option value="unlimited" />
              <option value="off" />
            </datalist>
          </fieldset>
        </>
      )}
    </ActionForm>
  );
}
