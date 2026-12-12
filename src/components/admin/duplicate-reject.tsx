"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { bulkQuestions } from "@/app/actions/exams";

import { btnGhost } from "./ui";

/** Reject one copy from the duplicates page (kept in the bank, never shown in new exams). */
export function DuplicateReject({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={btnGhost}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await bulkQuestions([id], "rejected");
          router.refresh();
        })
      }
    >
      {pending ? "…" : "Reject copy"}
    </button>
  );
}
