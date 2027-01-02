"use client";

import { giveBackUse } from "@/app/actions/credits";
import { toast } from "@/components/community/toast";

import { ConfirmButton } from "./confirm-button";
import { btnGhost } from "./ui";

/** Beside a use in a member's ledger: its credits go back to them. */
export function GiveBack({ chargeId, credits }: { chargeId: string; credits: number }) {
  return (
    <ConfirmButton
      className={btnGhost}
      title={`Give back ${credits} credits?`}
      text="They return to where they were taken from, and the member is told."
      confirmLabel="Give back"
      onConfirm={async () => {
        const r = await giveBackUse(chargeId);
        toast(r?.ok ? "Given back" : (r?.error ?? "That didn't work"));
      }}
    >
      Give back
    </ConfirmButton>
  );
}
