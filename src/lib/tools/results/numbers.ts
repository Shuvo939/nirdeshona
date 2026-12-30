/** A number typed with Bangla or English digits; null when it is none. */
export function num(v: string): number | null {
  const s = v.trim().replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(",", ".");
  return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? Number(s) : null;
}
/** Two decimals as offices print them; 3.745 is 3.75 whatever the computer's fractions say. */
export const round2 = (n: number) => Math.round((n + 1e-9) * 100) / 100;
export const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
let last = 0;
export const newId = () => (last = Math.max(Date.now(), last + 1));
