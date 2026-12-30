import type { PackText } from "@/lib/i18n/pack";
import type { Want } from "@/lib/tools/pack/model";

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

/** "300×300, up to 100 KB", in the page's words and digits. */
export const sizeText = (w: Want, L: PackText, n: (v: number) => string) =>
  [w.w && w.h ? `${n(w.w)}×${n(w.h)}` : "", w.minKb && w.maxKb ? fill(L.between, { a: n(w.minKb), b: n(w.maxKb) }) : w.maxKb ? fill(L.most, { n: n(w.maxKb) }) : w.minKb ? fill(L.least, { n: n(w.minKb) }) : ""].filter(Boolean).join(", ");
