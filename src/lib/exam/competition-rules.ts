import { z } from "zod";

/** Bangladesh mobile number → "01XXXXXXXXX" (accepts +880 / 880 / spaces / dashes), or null. */
export function normalizePhone(raw: string): string | null {
  let s = raw.replace(/[\s\-().]/g, "");
  // Bengali digits typed on a Bangla keyboard.
  s = s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
  if (s.startsWith("+880")) s = s.slice(3);
  else if (s.startsWith("880")) s = s.slice(2);
  return /^01[3-9]\d{8}$/.test(s) ? s : null;
}

const text = (min: number, max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(min).max(max));

/** What a student fills in to enter a competition. */
export const EntryInput = z.object({
  fullName: text(2, 80),
  phone: z
    .string()
    .transform((v, ctx) => {
      const p = normalizePhone(v);
      if (!p) ctx.addIssue({ code: "custom", message: "phone" });
      return p ?? "";
    }),
  institution: text(2, 120),
  grade: z
    .string()
    .optional()
    .transform((v) => (v ?? "").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(40))
    .transform((v) => v || null),
});
export type Entry = z.output<typeof EntryInput>;

type CompExam = { mode: string; competition: boolean; status: string; endsAt: Date | null };

/** Registration is open until the exam's window closes. */
export function registrationOpen(e: CompExam, now = new Date()): boolean {
  if (e.mode !== "live" || !e.competition) return false;
  if (e.status === "draft" || e.status === "closed" || e.status === "archived") return false;
  return !e.endsAt || now < e.endsAt;
}

/** Certificates go out once every attempt can have ended (window end + duration + 15 min grace). */
export function issueReadyAt(e: { endsAt: Date | null; durationMinutes: number }): Date | null {
  return e.endsAt ? new Date(e.endsAt.getTime() + (e.durationMinutes + 15) * 60_000) : null;
}

export type Scored = { userId: string; score: number; timeMs: number };

/** Higher score first, then less time; equal score and time share a rank (1, 2, 2, 4). */
export function rankRows<T extends Scored>(rows: T[]): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);
  let rank = 0;
  return sorted.map((r, i) => {
    const prev = sorted[i - 1];
    if (!prev || prev.score !== r.score || prev.timeMs !== r.timeMs) rank = i + 1;
    return { ...r, rank };
  });
}

export const certKind = (rank: number, meritCount: number): "merit" | "participation" => (rank <= meritCount ? "merit" : "participation");

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th, 21st. Certificates are English-only. */
export function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

export const COMP_SERIAL = /^NC-\d{4}-[A-Z0-9]{8}$/;

/* ------------------------------------------------------------------ institution quizzes */

/** No 0/O, 1/I/L: codes are read out in class and typed on phones. */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;

/** A fresh join code from `random` bytes (crypto.getRandomValues in production). */
export function newJoinCode(random: Uint8Array = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))): string {
  return Array.from(random.slice(0, CODE_LENGTH), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

/** What a student typed → a code, or null. Spaces, dashes and case don't matter. */
export function normalizeCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const c = input.toUpperCase().replace(/[\s-]/g, "");
  return c.length === CODE_LENGTH && [...c].every((ch) => CODE_ALPHABET.includes(ch)) ? c : null;
}
