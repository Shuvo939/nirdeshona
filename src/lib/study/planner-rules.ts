/*
 * Study planner rules (pure; tested). Times are Dhaka time (UTC+6 all year, no DST), weekdays are
 * JavaScript's 0 = Sunday … 6 = Saturday, and the week shown starts on Saturday as in Bangladesh.
 */

export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;
export const MAX_SESSIONS = 60;
export const MIN_MINUTES = 10;
export const MAX_MINUTES = 300;
export const DAY_MINUTES = 24 * 60;

const DAY = 86_400_000;
const DHAKA = 6 * 3_600_000;

export type RoutineSession = { weekday: number; startMin: number; minutes: number; subject: string };

/** Today in Dhaka: calendar day, weekday and minutes after midnight. */
export function dhakaNow(now: Date = new Date()) {
  const t = new Date(now.getTime() + DHAKA);
  return { day: t.toISOString().slice(0, 10), weekday: t.getUTCDay(), minute: t.getUTCHours() * 60 + t.getUTCMinutes() };
}

/** "2026-12-11" + n days. */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

/** The seven days (Saturday → Friday) of the week that contains `day`. */
export function weekOf(day: string): { day: string; weekday: number }[] {
  const wd = new Date(`${day}T00:00:00Z`).getUTCDay();
  const back = (wd + 1) % 7; // days since Saturday
  return WEEK_ORDER.map((weekday, i) => ({ day: addDays(day, i - back), weekday }));
}

/** Whole days from `today` to `target` (negative once it has passed). */
export function daysLeft(target: string, today: string): number {
  return Math.round((Date.parse(`${target}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY);
}

/** 450 → "07:30" */
export function hm(min: number): string {
  const m = ((min % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** "07:30" → 450; null if it isn't a time. */
export function parseHm(s: string): number | null {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Sessions in the order they happen in a week (Saturday first), then by start time. */
export function sortSessions<T extends { weekday: number; startMin: number }>(list: T[]): T[] {
  const pos = (wd: number) => (wd + 1) % 7;
  return [...list].sort((a, b) => pos(a.weekday) - pos(b.weekday) || a.startMin - b.startMin);
}

/**
 * A weekly routine from a list of subjects: on each chosen day, `perDay` sessions of `minutes`
 * with `breakMin` between them from `startMin`, subjects taken in turn across the week so each
 * gets a fair share. Sessions that would run past midnight are dropped.
 */
export function buildRoutine(o: { subjects: string[]; weekdays: number[]; startMin: number; minutes: number; perDay: number; breakMin: number }): RoutineSession[] {
  const subjects = o.subjects.map((s) => s.trim()).filter(Boolean);
  if (!subjects.length) return [];
  const days = WEEK_ORDER.filter((d) => o.weekdays.includes(d));
  const out: RoutineSession[] = [];
  let k = 0;
  for (const weekday of days) {
    for (let i = 0; i < o.perDay; i++) {
      const startMin = o.startMin + i * (o.minutes + o.breakMin);
      if (startMin + o.minutes > DAY_MINUTES) break;
      out.push({ weekday, startMin, minutes: o.minutes, subject: subjects[k++ % subjects.length] });
      if (out.length >= MAX_SESSIONS) return out;
    }
  }
  return out;
}

/* ------------------------------------------------------------------ calendar file */

const ICS_DAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function icsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function icsTime(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Lines longer than 75 bytes are folded (RFC 5545), never inside a character. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > (parts.length ? 74 : 75)) {
      parts.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

/** Next time (UTC) a weekly session starts, today included if it hasn't started yet. */
export function nextStart(weekday: number, startMin: number, now: Date = new Date()): Date {
  const { day, weekday: wd, minute } = dhakaNow(now);
  let ahead = (weekday - wd + 7) % 7;
  if (ahead === 0 && startMin <= minute) ahead = 7;
  return new Date(Date.parse(`${addDays(day, ahead)}T00:00:00Z`) + startMin * 60_000 - DHAKA);
}

/** An .ics calendar: each routine session repeats weekly; exams are one-off events. */
export function toIcs(o: {
  name: string;
  sessions: { id: string; weekday: number; startMin: number; minutes: number; subject: string; note?: string | null }[];
  exams: { id: string; title: string; startsAt: Date; endsAt: Date; url: string }[];
  now?: Date;
}): string {
  const now = o.now ?? new Date();
  const stamp = icsTime(now);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nirdeshona//Study planner//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${icsText(o.name)}`, "X-WR-TIMEZONE:Asia/Dhaka"];
  for (const s of o.sessions) {
    const start = nextStart(s.weekday, s.startMin, now);
    lines.push(
      "BEGIN:VEVENT",
      `UID:study-${s.id}@nirdeshona.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsTime(start)}`,
      `DTEND:${icsTime(new Date(start.getTime() + s.minutes * 60_000))}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAY[new Date(start.getTime() + DHAKA).getUTCDay()]}`,
      `SUMMARY:${icsText(s.subject)}`,
      ...(s.note ? [`DESCRIPTION:${icsText(s.note)}`] : []),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-PT10M",
      `DESCRIPTION:${icsText(s.subject)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  for (const e of o.exams) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:exam-${e.id}@nirdeshona.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsTime(e.startsAt)}`,
      `DTEND:${icsTime(e.endsAt)}`,
      `SUMMARY:${icsText(e.title)}`,
      `URL:${e.url}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-PT1H",
      `DESCRIPTION:${icsText(e.title)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
