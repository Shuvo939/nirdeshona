/*
 * Circular tracker rules (pure; tested). Days are Dhaka calendar days, "YYYY-MM-DD".
 */

import { addDays, daysLeft, dhakaNow } from "@/lib/study/planner-rules";

export const CIRCULAR_KINDS = ["job", "admission"] as const;
export type CircularKind = (typeof CIRCULAR_KINDS)[number];
export const CIRCULAR_STATUSES = ["draft", "published", "archived"] as const;
export const VIEWS = ["open", "upcoming", "exams", "closed"] as const;
export type View = (typeof VIEWS)[number];
/** "Closing soon" from this many days before the deadline. */
export const CLOSING_DAYS = 3;
/** Saved circulars get a bell reminder this many days before the deadline, and one day before the exam. */
export const DEADLINE_REMIND_DAYS = 2;
export const EXAM_REMIND_DAYS = 1;

export const dhakaToday = (now: Date = new Date()) => dhakaNow(now).day;
export { addDays, daysLeft };

export type Dates = { applyFrom: string | null; applyUntil: string | null; examDate: string | null };
export type Phase = "upcoming" | "open" | "closing" | "closed";

/** Where a circular stands on `today`. Without a deadline it stays open (e.g. "until seats fill"). */
export function phaseOf(c: Dates, today: string): Phase {
  if (c.applyFrom && c.applyFrom > today) return "upcoming";
  if (c.applyUntil && c.applyUntil < today) return "closed";
  if (c.applyUntil && daysLeft(c.applyUntil, today) <= CLOSING_DAYS) return "closing";
  return "open";
}

/** Does the circular belong in this list on `today`? */
export function inView(c: Dates, view: View, today: string): boolean {
  const p = phaseOf(c, today);
  if (view === "open") return p === "open" || p === "closing";
  if (view === "upcoming") return p === "upcoming";
  if (view === "exams") return !!c.examDate && c.examDate >= today;
  return p === "closed";
}

/** A short ASCII slug from the English title (or organisation), with a date stamp so it stays unique-ish. */
export function circularSlug(title: string, day: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return `${base || "circular"}-${day.slice(0, 7)}`;
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDay = (d: string) => d.replace(/-/g, "");
function fold(line: string): string {
  if (line.length <= 74) return line;
  const out: string[] = [];
  for (let i = 0; i < line.length; i += 73) out.push((i ? " " : "") + line.slice(i, i + 73));
  return out.join("\r\n");
}

/** An .ics file with all-day events for the application deadline and the exam (whichever exist). */
export function circularIcs(c: Dates & { id: string; title: string; url: string }, now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nirdeshona//Circulars//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  const event = (key: string, day: string, summary: string, alarmDays: number) =>
    lines.push(
      "BEGIN:VEVENT",
      `UID:circular-${c.id}-${key}@nirdeshona.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDay(day)}`,
      `DTEND;VALUE=DATE:${icsDay(addDays(day, 1))}`,
      `SUMMARY:${icsText(summary)}`,
      `URL:${c.url}`,
      `DESCRIPTION:${icsText(`${c.title}\n${c.url}`)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `TRIGGER:-P${alarmDays}D`,
      `DESCRIPTION:${icsText(summary)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  if (c.applyUntil) event("deadline", c.applyUntil, `Last day to apply: ${c.title}`, DEADLINE_REMIND_DAYS);
  if (c.examDate) event("exam", c.examDate, `Exam: ${c.title}`, EXAM_REMIND_DAYS);
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
