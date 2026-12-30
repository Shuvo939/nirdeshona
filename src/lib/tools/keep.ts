import type { TaskId } from "./studios";

/*
 * A tool's work kept in the account, when a member asks for it: what the tool has on this device goes up as one
 * piece and comes down on the next device. Pictures (photos, signatures, logos) never go: their places are sent
 * empty and filled again from the device's own. The CV Studio keeps document by document instead (tools/cloud.ts).
 */
export const KEEP = {
  letters: ["nd.letters.v2", "nd.cover.v1"],
  results: ["nd.gpa.v2", "nd.cgpa.v2"],
  text: ["nd.mine.text.v1"],
  refs: ["nd.mine.refs.v1"],
  calc: ["nd.mine.calc.v1", "nd.mine.percent.v1", "nd.mine.profit.v1", "nd.mine.loan.v1", "nd.mine.land.v1"],
  bills: ["nd.mine.bills.v1"],
  calendar: ["nd.tools.calendar.v1"],
  typing: ["nd.typing.lab.v1", "nd.typing.own.v1", "nd.typing.hist.v1", "nd.typing.job.v1"],
} as const satisfies Record<string, readonly string[]>;
export type KeepSet = keyof typeof KEEP;
export const KEEP_SETS = Object.keys(KEEP) as [KeepSet, ...KeepSet[]];
export const KEEP_MAX = 300_000;

const OF: Partial<Record<TaskId, KeepSet>> = {
  "letters/write": "letters", "letters/cover": "letters", "results/gpa": "results", "results/cgpa": "results", "text/count": "text", "text/references": "refs",
  "calc/calculator": "calc", "calc/percentage": "calc", "calc/profit": "calc", "calc/loan": "calc", "calc/land": "calc", "calc/receipt": "bills", "daily/bangla-date": "calendar", "daily/typing": "typing",
};
export const keepOf = (id: TaskId): KeepSet | null => OF[id] ?? null;

export type Work = Record<string, unknown>;
const isPicture = (v: unknown) => typeof v === "string" && /^(data|blob):/i.test(v);
/** The same thing with every picture left out. */
export function withoutPictures(v: unknown): unknown {
  if (isPicture(v)) return "";
  if (Array.isArray(v)) return v.map(withoutPictures);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withoutPictures(x)]));
  return v;
}
/** Empty places get the picture this device has at the same place. */
export function withPictures(from: unknown, here: unknown): unknown {
  if (from === "" && isPicture(here)) return here;
  if (Array.isArray(from)) return from.map((x, i) => withPictures(x, Array.isArray(here) ? here[i] : undefined));
  if (from && typeof from === "object") return Object.fromEntries(Object.entries(from).map(([k, x]) => [k, withPictures(x, here && typeof here === "object" && !Array.isArray(here) ? (here as Work)[k] : undefined)]));
  return from;
}

/** What this device has of a set, pictures left out; null when there is nothing. */
export function gather(set: KeepSet, get: (key: string) => string | null): Work | null {
  const out: Work = {};
  for (const key of KEEP[set]) {
    try {
      const v = JSON.parse(get(key) ?? "null") as unknown;
      if (v !== null) out[key] = withoutPictures(v);
    } catch {
      // Broken: left out.
    }
  }
  return Object.keys(out).length ? out : null;
}
/** Puts it on this device. Only the set's own keys are written, whatever came. */
export function lay(set: KeepSet, work: Work, get: (key: string) => string | null, put: (key: string, value: string) => void) {
  for (const key of KEEP[set]) {
    if (work[key] === undefined || work[key] === null) continue;
    let here: unknown = null;
    try {
      here = JSON.parse(get(key) ?? "null");
    } catch {
      // Nothing to take pictures from.
    }
    put(key, JSON.stringify(withPictures(work[key], here)));
  }
}
/** What a piece is known by, whatever the order of its parts. */
export const mark = (work: Work | null): string => {
  const flat = (v: unknown): unknown => (Array.isArray(v) ? v.map(flat) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, flat(x)])) : v);
  const s = JSON.stringify(flat(work));
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${s.length}-${h.toString(36)}`;
};
