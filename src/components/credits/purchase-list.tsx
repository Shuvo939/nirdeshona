"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { cancelMyPurchase } from "@/app/actions/purchases";
import { X } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { shopText } from "@/lib/i18n/shop";
import { cn } from "@/lib/utils";

export type MyPurchase = { id: string; status: "pending" | "approved" | "rejected" | "canceled"; total: number; at: string; reason: string | null; items: { name: string; qty: number }[] };

/** What the person asked to buy and where it stands. */
export function PurchaseList({ rows, lang }: { rows: MyPurchase[]; lang: Locale }) {
  const T = shopText(lang);
  const router = useRouter();
  const [confirm, dialog] = useConfirm(lang);
  const [failed, setFailed] = useState(false);
  const n = (v: number) => formatNumber(v, lang);
  async function cancel(id: string) {
    if (!(await confirm({ title: T.cancelTitle, text: T.cancelText, confirmLabel: T.cancelYes, icon: <X className="size-5" /> }))) return;
    const r = await cancelMyPurchase(id).catch(() => ({ error: "failed" }));
    setFailed(!!r?.error);
    router.refresh();
  }
  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6" data-purchases>
      <h2 className="text-lg font-semibold">{T.mine}</h2>
      <ul className="mt-2 divide-y divide-border">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
            <span className="min-w-0 flex-1 basis-48">
              <span className="block font-medium">{r.items.map((i) => (i.qty > 1 ? `${i.name} × ${n(i.qty)}` : i.name)).join(", ")}</span>
              <span className="text-xs text-muted-foreground">{formatDate(r.at, lang)}</span>
              {r.reason && <span className="mt-0.5 block text-xs text-muted-foreground">{r.reason}</span>}
            </span>
            <span className="font-semibold tabular-nums">৳{n(r.total)}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", r.status === "approved" ? "bg-success-soft text-success" : r.status === "pending" ? "bg-warning-soft text-warning" : "bg-muted text-muted-foreground")}>{T.status[r.status]}</span>
            {r.status === "pending" && (
              <button type="button" onClick={() => void cancel(r.id)} className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
                {T.cancel}
              </button>
            )}
          </li>
        ))}
      </ul>
      {failed && <p role="alert" className="mt-2 text-sm text-danger">{T.errors.other}</p>}
      {dialog}
    </section>
  );
}
