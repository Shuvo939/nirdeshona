"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addExamSlot, deleteExamSlot, setSlotCapacity } from "@/app/actions/exams";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost, btnPrimary, Card, input } from "@/components/admin/ui";

export type AdminSlot = { id: string; when: string; capacity: number | null; booked: number; started: boolean };

/** Live exam time slots: add, change seats, remove unbooked. Times are Dhaka time. */
export function ExamSlots({ examId, slots, window }: { examId: string; slots: AdminSlot[]; window: { start: string; end: string } | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ startsAt: window?.start ?? "", endsAt: "", capacity: "" });
  const [caps, setCaps] = useState<Record<string, string>>({});
  const total = slots.reduce((a, s) => a + s.booked, 0);
  const seats = slots.every((s) => s.capacity !== null) ? slots.reduce((a, s) => a + (s.capacity ?? 0), 0) : null;

  const run = (fn: () => Promise<{ error?: string } | null | undefined>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r?.error) setError(r.error);
      router.refresh();
    });

  return (
    <Card>
      <h2 className="font-semibold">Time slots</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Run a live exam in batches: students book one slot and can start only inside it. Leave capacity empty for no limit. Slots must sit inside the exam&apos;s start–end window{window ? ` (${window.start.replace("T", " ")} – ${window.end.replace("T", " ")})` : ""}.
      </p>
      {slots.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">When (Dhaka)</th>
                <th className="py-2 pr-3">Booked</th>
                <th className="py-2 pr-3">Capacity</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {slots.map((s) => (
                <tr key={s.id} className="border-t border-border">
                  <td className="py-2 pr-3">{s.when}</td>
                  <td className="py-2 pr-3 tabular-nums">{s.booked}</td>
                  <td className="py-2 pr-3">
                    <span className="inline-flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        aria-label="Capacity"
                        value={caps[s.id] ?? (s.capacity === null ? "" : String(s.capacity))}
                        placeholder="∞"
                        onChange={(e) => setCaps({ ...caps, [s.id]: e.target.value })}
                        className={`${input} w-24`}
                      />
                      {caps[s.id] !== undefined && (
                        <button type="button" disabled={pending} className={btnGhost} onClick={() => run(() => setSlotCapacity(examId, s.id, caps[s.id] === "" ? null : Number(caps[s.id])))}>
                          Save
                        </button>
                      )}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    {s.booked === 0 && !s.started && (
                      <ConfirmButton onConfirm={async () => run(() => deleteExamSlot(examId, s.id))} confirmLabel="Remove">
                        Remove
                      </ConfirmButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">
            {total} booked{seats !== null ? ` of ${seats} seats` : ""}.
          </p>
        </div>
      )}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_8rem_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const r = await addExamSlot({ examId, startsAt: form.startsAt, endsAt: form.endsAt, capacity: form.capacity === "" ? null : Number(form.capacity) });
            if (!r?.error) setForm({ startsAt: form.endsAt, endsAt: "", capacity: form.capacity });
            return r;
          });
        }}
      >
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">Starts</span>
          <input type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className={input} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">Last start time</span>
          <input type="datetime-local" required value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} className={input} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">Capacity</span>
          <input type="number" min={1} placeholder="No limit" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className={input} />
        </label>
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "…" : "Add slot"}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </Card>
  );
}
