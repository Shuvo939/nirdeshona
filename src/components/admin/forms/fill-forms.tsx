"use client";

import { fillNowAction, fillToAction } from "@/app/actions/disha-control";
import { ActionForm } from "@/components/admin/action-form";
import { input, Label } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

/** How many answers may be made beforehand, and a look for results without waiting for the next run. */
export function FillForms({ to, step }: { to: number; step: number }) {
  return (
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <ActionForm action={fillToAction} submitLabel="Save" className="flex flex-wrap items-end gap-3">
        {(s) => (
          <Label text="Answers to make" error={s?.fieldErrors?.to}>
            <input name="to" type="number" inputMode="numeric" min={0} max={20000} step={step} defaultValue={to} className={cn(input, "w-36")} />
          </Label>
        )}
      </ActionForm>
      <ActionForm action={fillNowAction} submitLabel="Look for results now" className="flex items-end">
        {() => null}
      </ActionForm>
    </div>
  );
}
