/* A course's own words laid over the kit's (lib/i18n/ict.ts). */
export type Deep<T> = { [K in keyof T]?: T[K] extends readonly unknown[] ? T[K] : T[K] extends object ? Deep<T[K]> : T[K] extends string ? string : T[K] };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
export function over<T>(base: T, changes: Deep<T>): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(changes)) out[k] = isObj(v) && isObj(out[k]) ? over(out[k], v) : v;
  return out as T;
}
