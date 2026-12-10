"use client";

import { useRouter } from "next/navigation";

import { unsuppressEmail } from "@/app/actions/email-admin";

import { ConfirmButton } from "./confirm-button";
import { btnGhost } from "./ui";

/** Remove an address from the suppression list (two-step). */
export function UnsuppressButton({ email }: { email: string }) {
  const router = useRouter();
  return (
    <ConfirmButton className={`${btnGhost} px-3 py-1 text-xs`} confirmLabel="Yes, send again" onConfirm={async () => { await unsuppressEmail(email); router.refresh(); }}>
      Allow again
    </ConfirmButton>
  );
}
