import type { Design, Size } from "@/lib/quotes/studio/catalog";
import { asStyle, clean, type Used } from "@/lib/quotes/studio/rules";

/* What this browser remembers of the studio: the size last used, what pictures were made with, own styles. */
const KEY = "nd:quote-studio";
export const MAX_STYLES = 6;
export type Kept = { size: Size; used: Required<Used>; styles: Design[] };

export function kept(): Kept {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Kept>;
    const count = (o: unknown) => Object.fromEntries(Object.entries((o ?? {}) as Record<string, unknown>).filter((e): e is [string, number] => typeof e[1] === "number"));
    return { size: clean({ size: r.size }).size, used: { font: count(r.used?.font), template: count(r.used?.template) }, styles: (Array.isArray(r.styles) ? r.styles : []).slice(0, MAX_STYLES).map((s) => clean(s)) };
  } catch {
    return { size: "post", used: { font: {}, template: {} }, styles: [] };
  }
}
function put(k: Kept) {
  try {
    localStorage.setItem(KEY, JSON.stringify(k));
  } catch {
    /* private mode */
  }
  return k;
}
/** A picture was made with this: its font and template come sooner next time. */
export function madeWith(d: Design) {
  const k = kept();
  k.size = d.size;
  k.used.font[d.font] = (k.used.font[d.font] ?? 0) + 1;
  k.used.template[d.template] = (k.used.template[d.template] ?? 0) + 1;
  return put(k);
}
export const keepStyle = (d: Design) => {
  const k = kept();
  return put({ ...k, styles: [asStyle(d), ...k.styles].slice(0, MAX_STYLES) }).styles;
};
export const dropStyle = (i: number) => {
  const k = kept();
  return put({ ...k, styles: k.styles.filter((_, n) => n !== i) }).styles;
};
