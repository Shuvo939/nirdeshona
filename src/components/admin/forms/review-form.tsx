"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { reviewAnswer } from "@/app/actions/exams";
import { btnPrimary, input, Label } from "@/components/admin/ui";

export function ReviewForm({ answerId, max, current, feedback, back }: { answerId: string; max: number; current: number | null; feedback: string | null; back: string }) {
  const [score, setScore] = useState(String(current ?? ""));
  const [fb, setFb] = useState(feedback ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await reviewAnswer(answerId, Number(score), note, fb);
          if (r?.error) setError(r.error);
          else router.push(back);
        });
      }}
    >
      <Label text={`Final score (0–${max}, halves allowed)`}><input value={score} onChange={(e) => setScore(e.target.value)} type="number" min={0} max={max} step={0.5} required className={input} /></Label>
      <Label text="Feedback for the student"><textarea value={fb} onChange={(e) => setFb(e.target.value)} rows={3} className={input} /></Label>
      <Label text="Internal note (why you changed it)"><input value={note} onChange={(e) => setNote(e.target.value)} className={input} /></Label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className={btnPrimary} disabled={pending}>{pending ? "Saving…" : "Save grade"}</button>
    </form>
  );
}
