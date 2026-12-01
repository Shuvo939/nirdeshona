"use client";

import { useRouter } from "next/navigation";

import { deleteExam, duplicateExam } from "@/app/actions/exams";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost } from "@/components/admin/ui";

export function ExamActions({ examId, base }: { examId: string; base: string }) {
  const router = useRouter();
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btnGhost} onClick={async () => { const r = await duplicateExam(examId); if (r?.id) router.push(`${base}/${r.id}`); }}>Duplicate</button>
      <ConfirmButton onConfirm={async () => { await deleteExam(examId); router.push(base); }}>Delete / archive</ConfirmButton>
    </div>
  );
}
