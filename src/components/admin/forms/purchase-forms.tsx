"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { approvePurchaseAction, rejectPurchaseAction, savePack, savePaymentHow } from "@/app/actions/purchases";
import { ActionForm } from "@/components/admin/action-form";
import { btnGhost, btnPrimary, input, Label } from "@/components/admin/ui";
import { CREDIT_TAKA } from "@/lib/credits/rules";

import { ConfirmButton } from "../confirm-button";

/** Approve (asks once more: money must have come) or decline with a reason the buyer sees. */
export function DecidePurchase({ id, total }: { id: string; total: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [declining, setDeclining] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ConfirmButton
          className={btnPrimary}
          confirmLabel={`Yes, ${total} received`}
          onConfirm={async () => {
            const r = await approvePurchaseAction(id).catch(() => ({ error: "Failed. Try again." }));
            setError(r?.error ?? null);
            router.refresh();
          }}
        >
          Approve
        </ConfirmButton>
        {!declining && (
          <button type="button" className={btnGhost} onClick={() => setDeclining(true)}>
            Decline
          </button>
        )}
      </div>
      {declining && (
        <ActionForm action={rejectPurchaseAction} submitLabel="Decline request" className="flex flex-col gap-2" extraButtons={<button type="button" className={btnGhost} onClick={() => setDeclining(false)}>Keep it</button>}>
          {(s) => (
            <>
              <input type="hidden" name="id" value={id} />
              <Label text="Reason" hint="The buyer sees this" error={s?.fieldErrors?.reason}>
                <input name="reason" required maxLength={300} className={input} />
              </Label>
            </>
          )}
        </ActionForm>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function PaymentHowForm({ bn, en }: { bn: string; en: string }) {
  return (
    <ActionForm action={savePaymentHow}>
      {() => (
        <div className="grid gap-3 sm:grid-cols-2">
          <Label text="In Bengali">
            <textarea name="bn" rows={5} maxLength={2000} defaultValue={bn} className={input} />
          </Label>
          <Label text="In English">
            <textarea name="en" rows={5} maxLength={2000} defaultValue={en} className={input} />
          </Label>
        </div>
      )}
    </ActionForm>
  );
}

type Pack = { id: string; nameBn: string; nameEn: string; credits: number; priceBdt: number; days: number; sort: number; active: boolean };
const taka = (v: number) => `৳${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}`;

/** One credit pack, and what it leaves when every credit is used. */
export function PackForm({ pack }: { pack?: Pack }) {
  const [credits, setCredits] = useState(pack?.credits ?? 0);
  const [price, setPrice] = useState(pack?.priceBdt ?? 0);
  const cost = credits * CREDIT_TAKA;
  return (
    <ActionForm action={savePack} submitLabel={pack ? "Save" : "Add pack"}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={pack?.id ?? ""} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Label text="Name (Bengali)" error={s?.fieldErrors?.nameBn}>
              <input name="nameBn" required defaultValue={pack?.nameBn} className={input} />
            </Label>
            <Label text="Name (English)" error={s?.fieldErrors?.nameEn}>
              <input name="nameEn" required defaultValue={pack?.nameEn} className={input} />
            </Label>
            <Label text="Credits" error={s?.fieldErrors?.credits}>
              <input name="credits" type="number" min={1} required value={credits || ""} onChange={(e) => setCredits(Number(e.target.value))} className={input} />
            </Label>
            <Label text="Price (৳)" error={s?.fieldErrors?.priceBdt}>
              <input name="priceBdt" type="number" min={1} required value={price || ""} onChange={(e) => setPrice(Number(e.target.value))} className={input} />
            </Label>
            <Label text="Days it lasts" error={s?.fieldErrors?.days}>
              <input name="days" type="number" min={1} required defaultValue={pack?.days ?? 365} className={input} />
            </Label>
            <Label text="Order">
              <input name="sort" type="number" min={0} defaultValue={pack?.sort ?? 0} className={input} />
            </Label>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={pack?.active ?? true} className="size-4" /> On sale
            </label>
            {credits > 0 && price > 0 && (
              <span className={cost > price * 0.45 ? "font-semibold text-danger" : "text-muted-foreground"}>
                AI at most {taka(cost)}, leaves {taka(price - cost)}
              </span>
            )}
          </div>
        </>
      )}
    </ActionForm>
  );
}
