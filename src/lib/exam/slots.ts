import "server-only";

import { and, asc, eq, gt, isNull, lt, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { examSlotBookings, exams, examSlots } from "@/lib/db/schema";

import type { SlotRow } from "./slot-rules";

/** Every slot of an exam, earliest first, with seats taken. */
export async function listSlots(examId: string): Promise<SlotRow[]> {
  return db
    .select({ id: examSlots.id, startsAt: examSlots.startsAt, endsAt: examSlots.endsAt, capacity: examSlots.capacity, booked: examSlots.booked })
    .from(examSlots)
    .where(eq(examSlots.examId, examId))
    .orderBy(asc(examSlots.startsAt));
}

/** The student's booked slot for this exam, if any. */
export async function myBooking(examId: string, userId: string): Promise<SlotRow | null> {
  const [row] = await db
    .select({ id: examSlots.id, startsAt: examSlots.startsAt, endsAt: examSlots.endsAt, capacity: examSlots.capacity, booked: examSlots.booked })
    .from(examSlotBookings)
    .innerJoin(examSlots, eq(examSlots.id, examSlotBookings.slotId))
    .where(and(eq(examSlotBookings.examId, examId), eq(examSlotBookings.userId, userId)));
  return row ?? null;
}

const release = (slotId: string) => db.update(examSlots).set({ booked: sql`greatest(${examSlots.booked} - 1, 0)` }).where(eq(examSlots.id, slotId));

export type BookResult = { ok: true } | { error: "not_found" | "full" | "closed" | "busy" };

/**
 * Book (or move to) a slot. The seat is taken with one conditional update, so the last seat
 * can't be given twice; if the booking row then can't be written, the seat is given back.
 */
export async function bookSlot(examId: string, slotId: string, userId: string): Promise<BookResult> {
  const [exam] = await db.select({ mode: exams.mode, slotted: exams.slotted, status: exams.status }).from(exams).where(eq(exams.id, examId));
  if (!exam || exam.mode !== "live" || !exam.slotted || (exam.status !== "open" && exam.status !== "scheduled")) return { error: "not_found" };
  const current = await myBooking(examId, userId);
  if (current?.id === slotId) return { ok: true };
  // A started slot can't be swapped away from (the student may be mid-exam).
  if (current && current.startsAt <= new Date()) return { error: "closed" };

  const [taken] = await db
    .update(examSlots)
    .set({ booked: sql`${examSlots.booked} + 1` })
    .where(and(eq(examSlots.id, slotId), eq(examSlots.examId, examId), gt(examSlots.endsAt, sql`now()`), or(isNull(examSlots.capacity), lt(examSlots.booked, examSlots.capacity))))
    .returning({ id: examSlots.id });
  if (!taken) {
    const [s] = await db.select({ endsAt: examSlots.endsAt }).from(examSlots).where(and(eq(examSlots.id, slotId), eq(examSlots.examId, examId)));
    return { error: !s ? "not_found" : s.endsAt <= new Date() ? "closed" : "full" };
  }
  if (current) {
    const moved = await db
      .update(examSlotBookings)
      .set({ slotId, createdAt: new Date() })
      .where(and(eq(examSlotBookings.examId, examId), eq(examSlotBookings.userId, userId), eq(examSlotBookings.slotId, current.id)))
      .returning({ slotId: examSlotBookings.slotId });
    if (moved.length) {
      await release(current.id);
      return { ok: true };
    }
  } else {
    const made = await db.insert(examSlotBookings).values({ examId, userId, slotId }).onConflictDoNothing().returning({ slotId: examSlotBookings.slotId });
    if (made.length) return { ok: true };
  }
  await release(slotId); // someone (another tab) changed the booking meanwhile
  return { error: "busy" };
}

/** Give the seat back; not once the slot has started. */
export async function cancelBooking(examId: string, userId: string): Promise<{ ok: true } | { error: "closed" }> {
  const current = await myBooking(examId, userId);
  if (!current) return { ok: true };
  if (current.startsAt <= new Date()) return { error: "closed" };
  const gone = await db
    .delete(examSlotBookings)
    .where(and(eq(examSlotBookings.examId, examId), eq(examSlotBookings.userId, userId), eq(examSlotBookings.slotId, current.id)))
    .returning({ slotId: examSlotBookings.slotId });
  if (gone.length) await release(current.id);
  return { ok: true };
}
