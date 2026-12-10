/* Pure rules for live-exam time slots (lib/exam/slots.ts does the database work). */

export type SlotRow = { id: string; startsAt: Date; endsAt: Date; capacity: number | null; booked: number };
export type SlotState = "open" | "full" | "running" | "over";

/** What a student sees for one slot right now. Booking closes when the slot ends. */
export function slotState(s: SlotRow, now = new Date()): SlotState {
  if (now >= s.endsAt) return "over";
  if (now >= s.startsAt) return "running";
  if (s.capacity !== null && s.booked >= s.capacity) return "full";
  return "open";
}

export const seatsLeft = (s: SlotRow) => (s.capacity === null ? null : Math.max(0, s.capacity - s.booked));

/** May a student who booked `s` start now? */
export function inSlot(s: Pick<SlotRow, "startsAt" | "endsAt">, now = new Date()): "wait" | "now" | "missed" {
  if (now < s.startsAt) return "wait";
  return now < s.endsAt ? "now" : "missed";
}

/** Admin input check: a slot inside the exam window, start before end, a sane capacity. */
export function slotProblem(input: { startsAt: Date; endsAt: Date; capacity: number | null }, exam: { startsAt: Date | null; endsAt: Date | null }): string | null {
  if (!(input.startsAt < input.endsAt)) return "The slot must end after it starts.";
  if (input.capacity !== null && (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 100_000)) return "Capacity must be a whole number from 1 to 100000 (or empty for no limit).";
  if (!exam.startsAt || !exam.endsAt) return "Set the exam's start and end time first.";
  if (input.startsAt < exam.startsAt || input.endsAt > exam.endsAt) return "The slot must sit inside the exam's start–end window.";
  return null;
}
