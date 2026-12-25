"use client";

import { Medal } from "@/components/icons";

import { awardBadge, removeBadge } from "@/app/actions/badges";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { input, Label } from "@/components/admin/ui";

type Badge = { id: string; labelBn: string; labelEn: string; note: string | null; createdAt: Date };

/** Admin: badges awarded to this member by hand, and a form to award one (the member is notified). */
export function BadgeManager({ userId, badges }: { userId: string; badges: Badge[] }) {
  return (
    <div className="flex flex-col gap-4">
      {badges.length === 0 ? (
        <p className="text-sm text-muted-foreground">No badges awarded by hand yet. Rule badges (writer, examiner…) appear on their own.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {badges.map((b) => (
            <li key={b.id} className="flex items-start gap-3 rounded-2xl bg-muted/60 px-3 py-2.5 text-sm">
              <Medal className="mt-0.5 size-4 shrink-0 text-warning" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {b.labelEn} · {b.labelBn}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {new Date(b.createdAt).toLocaleDateString("en-GB")}
                  {b.note ? ` · ${b.note}` : ""}
                </span>
              </span>
              <ConfirmButton onConfirm={async () => void (await removeBadge(userId, b.id))} confirmLabel="Remove">
                Remove
              </ConfirmButton>
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={awardBadge} submitLabel="Award badge" className="grid gap-3 sm:grid-cols-2">
        {(state) => (
          <>
            <input type="hidden" name="userId" value={userId} />
            <Label text="Badge (Bangla)" error={state?.fieldErrors?.labelBn}>
              <input name="labelBn" required maxLength={40} placeholder="সেরা উত্তরদাতা" className={input} />
            </Label>
            <Label text="Badge (English)" error={state?.fieldErrors?.labelEn}>
              <input name="labelEn" required maxLength={40} placeholder="Top answerer" className={input} />
            </Label>
            <Label text="Why (optional, the member sees it)" className="sm:col-span-2">
              <input name="note" maxLength={200} className={input} />
            </Label>
          </>
        )}
      </ActionForm>
    </div>
  );
}
