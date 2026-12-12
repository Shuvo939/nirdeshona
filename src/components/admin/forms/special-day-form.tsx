"use client";

import { removeSpecialDay, saveSpecialDay } from "@/app/actions/notices";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { input, Label } from "@/components/admin/ui";

export type DayDraft = {
  id: string;
  month: number;
  day: number;
  year: number | null;
  titleBn: string;
  titleEn: string;
  quoteBn: string;
  quoteEn: string;
  quoteBy: string;
  quoteByEn: string;
  linkUrl: string | null;
  hidden: boolean;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Add or edit one special day; saving goes back to the list. */
export function SpecialDayForm({ d, base }: { d?: DayDraft; base: string }) {
  return (
    <ActionForm
      key={d?.id ?? "new"}
      action={saveSpecialDay}
      redirectTo={base}
      submitLabel={d ? "Save day" : "Add day"}
      className="flex flex-col gap-3"
      extraButtons={
        d ? (
          <>
            <a href={base} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
              Cancel
            </a>
            <ConfirmButton
              onConfirm={async () => {
                await removeSpecialDay(d.id);
                window.location.assign(base);
              }}
            >
              Delete
            </ConfirmButton>
          </>
        ) : undefined
      }
    >
      {(s) => {
        const e = s?.fieldErrors ?? {};
        return (
          <>
            <input type="hidden" name="id" value={d?.id ?? ""} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Label text="Month">
                <select name="month" defaultValue={d?.month ?? 1} className={input}>
                  {MONTHS.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Day" error={e.day}>
                <input name="day" type="number" min={1} max={31} required defaultValue={d?.day ?? ""} className={input} />
              </Label>
              <Label text="Year" hint="Empty = every year. Set it for days whose date moves (Eid)." error={e.year}>
                <input name="year" type="number" min={2024} max={2100} defaultValue={d?.year ?? ""} className={input} />
              </Label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Label text="Name (বাংলা)" error={e.titleBn}>
                <input name="titleBn" required defaultValue={d?.titleBn} placeholder="ঈদ মোবারক" className={input} />
              </Label>
              <Label text="Name (English)" error={e.titleEn}>
                <input name="titleEn" defaultValue={d?.titleEn} placeholder="Eid Mubarak" className={input} />
              </Label>
              <Label text="Quote or message (বাংলা)" error={e.quoteBn}>
                <textarea name="quoteBn" rows={2} defaultValue={d?.quoteBn} className={input} />
              </Label>
              <Label text="Quote or message (English)" error={e.quoteEn}>
                <textarea name="quoteEn" rows={2} defaultValue={d?.quoteEn} className={input} />
              </Label>
              <Label text="Quote by (বাংলা)" hint="Leave empty for a message of our own" error={e.quoteBy}>
                <input name="quoteBy" defaultValue={d?.quoteBy} className={input} />
              </Label>
              <Label text="Quote by (English)" error={e.quoteByEn}>
                <input name="quoteByEn" defaultValue={d?.quoteByEn} className={input} />
              </Label>
              <Label text="Link (optional)" hint="/notices/… or https://…" error={e.linkUrl} className="sm:col-span-2">
                <input name="linkUrl" defaultValue={d?.linkUrl ?? ""} className={input} />
              </Label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="hidden" defaultChecked={d?.hidden} className="size-4" /> Hidden (keep it, but don’t show it)
            </label>
          </>
        );
      }}
    </ActionForm>
  );
}
