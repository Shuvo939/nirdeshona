"use client";

import { useRouter } from "next/navigation";
import { removeApplication, reviewApplication } from "@/app/actions/work";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { input, Label } from "@/components/admin/ui";
import { APPLICATION_STATUSES } from "@/lib/work/rules";

/** Status + private notes for one application, and deleting it (and its personal data). */
export function ApplicationReview({ id, status, notes, back }: { id: string; status: string; notes: string; back: string }) {
  const router = useRouter();
  return (
    <ActionForm
      action={reviewApplication}
      submitLabel="Save"
      className="flex flex-col gap-3"
      extraButtons={
        <ConfirmButton
          confirmLabel="Delete for good"
          onConfirm={async () => {
            await removeApplication(id);
            router.push(back);
          }}
        >
          Delete
        </ConfirmButton>
      }
    >
      {() => (
        <>
          <input type="hidden" name="id" value={id} />
          <Label text="Status">
            <select name="status" defaultValue={status} className={input}>
              {APPLICATION_STATUSES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Label>
          <Label text="Notes" hint="Only admins see these">
            <textarea name="notes" rows={6} defaultValue={notes} maxLength={4000} className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}
