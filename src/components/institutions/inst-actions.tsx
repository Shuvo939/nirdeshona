"use client";

import { RefreshCw } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { regenerateInstitutionCode, removeInstitutionMember } from "@/app/actions/institutions";
import { ConfirmButton } from "@/components/admin/confirm-button";

const ghost = "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-semibold hover:bg-muted";

/** Replace a join code (two-step, the old one stops at once). */
export function NewCodeButton({ institutionId, kind, labels }: { institutionId: string; kind: "student" | "teacher"; labels: { newCode: string; confirm: string; cancel: string; failed: string } }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <ConfirmButton
        className={ghost}
        confirmLabel={labels.confirm}
        cancelLabel={labels.cancel}
        onConfirm={async () => {
          const r = await regenerateInstitutionCode(institutionId, kind);
          setFailed(!r?.ok);
          router.refresh();
        }}
      >
        <RefreshCw className="size-3.5" /> {labels.newCode}
      </ConfirmButton>
      {failed && <span role="alert" className="text-xs text-danger">{labels.failed}</span>}
    </span>
  );
}

/** Remove a member (admins) or leave (yourself). */
export function RemoveMemberButton({
  institutionId,
  userId,
  label,
  labels,
  after,
}: {
  institutionId: string;
  userId: string;
  label: string;
  labels: { confirm: string; cancel: string; failed: string; lastAdmin: string };
  /** Where to go afterwards (leaving); otherwise the page refreshes. */
  after?: string;
}) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <ConfirmButton
        className={`${ghost} text-danger`}
        confirmLabel={labels.confirm}
        cancelLabel={labels.cancel}
        onConfirm={async () => {
          const r = await removeInstitutionMember(institutionId, userId);
          if (r?.ok) {
            setProblem(null);
            if (after) router.push(after);
            else router.refresh();
          } else setProblem(r?.error === "last_admin" ? labels.lastAdmin : labels.failed);
        }}
      >
        {label}
      </ConfirmButton>
      {problem && <span role="alert" className="text-xs text-danger">{problem}</span>}
    </span>
  );
}
