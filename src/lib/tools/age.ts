/** Exact age between two calendar dates, as used on job and admission forms in Bangladesh. */

export type Ymd = { y: number; m: number; d: number };

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const t = (a: Ymd) => Date.UTC(a.y, a.m, a.d);

export function parseYmd(s: string): Ymd | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const v = { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) };
  return v.m >= 0 && v.m < 12 && v.d >= 1 && v.d <= daysIn(v.y, v.m) ? v : null;
}

/** Years, months and days from `from` to `to` (to ≥ from), counting whole months first. */
export function ageBetween(from: Ymd, to: Ymd): { years: number; months: number; days: number; totalDays: number } | null {
  if (t(to) < t(from)) return null;
  let years = to.y - from.y;
  let months = to.m - from.m;
  let days = to.d - from.d;
  if (days < 0) {
    months -= 1;
    const pm = to.m === 0 ? 11 : to.m - 1;
    const py = to.m === 0 ? to.y - 1 : to.y;
    const pd = daysIn(py, pm);
    days = to.d + (pd - Math.min(from.d, pd));
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days, totalDays: Math.round((t(to) - t(from)) / 86_400_000) };
}

/** Days until the next birthday on or after `today` (29 Feb birthdays fall on 28 Feb in other years). */
export function nextBirthday(dob: Ymd, today: Ymd): { date: Ymd; inDays: number; turning: number } {
  const on = (y: number): Ymd => ({ y, m: dob.m, d: Math.min(dob.d, daysIn(y, dob.m)) });
  let b = on(today.y);
  if (t(b) < t(today)) b = on(today.y + 1);
  return { date: b, inDays: Math.round((t(b) - t(today)) / 86_400_000), turning: b.y - dob.y };
}

/** Whether an age on a date is within a minimum and maximum (inclusive of the whole final year). */
export function withinLimit(age: { years: number; months: number; days: number }, min: number | null, max: number | null): boolean {
  if (min !== null && age.years < min) return false;
  if (max !== null && (age.years > max || (age.years === max && (age.months > 0 || age.days > 0)))) return false;
  return true;
}

export const ymdText = (a: Ymd) => `${String(a.y).padStart(4, "0")}-${String(a.m + 1).padStart(2, "0")}-${String(a.d).padStart(2, "0")}`;

/** So many years, months and days later (or before). 31 January and a month is the last day of February. */
export function addTo(a: Ymd, by: { years?: number; months?: number; days?: number }): Ymd {
  const months = a.y * 12 + a.m + (by.years ?? 0) * 12 + (by.months ?? 0);
  const [y, m] = [Math.floor(months / 12), ((months % 12) + 12) % 12];
  const d = new Date(Date.UTC(y, m, Math.min(a.d, daysIn(y, m)) + (by.days ?? 0)));
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() };
}
/** The first and the last day on which someone is within a limit. */
export const limitDays = (birth: Ymd, min: number | null, max: number | null) => ({ from: min === null ? null : addTo(birth, { years: min }), to: max === null ? null : addTo(birth, { years: max }) });
