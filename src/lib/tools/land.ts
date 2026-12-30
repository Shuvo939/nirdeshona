/*
 * Land measurement units used in Bangladesh, in square feet. Standard (government) values;
 * some districts use local sizes for বিঘা and কানি, so the tool says so.
 */
export const LAND_UNITS = [
  { id: "sqft", bn: "বর্গফুট", en: "Square foot", sqft: 1 },
  { id: "sqm", bn: "বর্গমিটার", en: "Square metre", sqft: 10.7639104 },
  { id: "sqyd", bn: "বর্গগজ", en: "Square yard", sqft: 9 },
  { id: "chhatak", bn: "ছটাক", en: "Chhatak", sqft: 45 },
  { id: "ojutangsho", bn: "অযুতাংশ", en: "Ojutangsho", sqft: 4.356 },
  { id: "decimal", bn: "শতাংশ (শতক)", en: "Decimal (shotok)", sqft: 435.6 },
  { id: "katha", bn: "কাঠা", en: "Katha", sqft: 720 },
  { id: "kora", bn: "কড়া", en: "Kora", sqft: 217.8 },
  { id: "ganda", bn: "গণ্ডা", en: "Ganda", sqft: 871.2 },
  { id: "bigha", bn: "বিঘা", en: "Bigha", sqft: 14400 },
  { id: "kani", bn: "কানি", en: "Kani", sqft: 17424 },
  { id: "acre", bn: "একর", en: "Acre", sqft: 43560 },
  { id: "hectare", bn: "হেক্টর", en: "Hectare", sqft: 107639.104 },
] as const;

export type LandUnit = (typeof LAND_UNITS)[number]["id"];

/** The unit in a sentence: without the other name in brackets. */
export const unitName = (u: LandUnit, lang: "bn" | "en") => LAND_UNITS.find((x) => x.id === u)![lang].replace(/ \(.*\)$/, "");

/** Units whose size is not the same in every district. */
export const LOCAL_UNITS = ["katha", "bigha", "kora", "ganda", "kani"] as const;
export type LocalUnit = (typeof LOCAL_UNITS)[number];
/** The size of a local unit in decimals, where it is not the standard one. */
export type LocalSizes = Partial<Record<LocalUnit, number>>;
const DECIMAL = 435.6;

export function sqftOf(unit: LandUnit, sizes: LocalSizes = {}): number {
  const own = (sizes as Partial<Record<LandUnit, number>>)[unit];
  return own && own > 0 ? own * DECIMAL : LAND_UNITS.find((u) => u.id === unit)!.sqft;
}

export function convertLand(value: number, from: LandUnit, sizes: LocalSizes = {}): { id: LandUnit; value: number }[] {
  const sqft = value * sqftOf(from, sizes);
  return LAND_UNITS.map((u) => ({ id: u.id, value: sqft / sqftOf(u.id, sizes) }));
}

/*
 * Local sizes, in decimals, from Banglapedia ("Agrometrology"). Sources differ, even inside one district, so
 * the tool always lets people change them and says to check with the deed or the land office.
 */
export const LAND_AREAS: { id: string; bn: string; en: string; sizes: LocalSizes }[] = [
  { id: "std", bn: "সাধারণ (সরকারি) মাপ", en: "Standard (government)", sizes: {} },
  { id: "barishal", bn: "বরিশাল", en: "Barishal", sizes: { kora: 2 } },
  { id: "ctg", bn: "চট্টগ্রাম (৪০ শতাংশের কানি)", en: "Chattogram (kani of 40)", sizes: { kani: 40, ganda: 2, kora: 0.5 } },
  { id: "ctg-shahi", bn: "চট্টগ্রাম (১৬০ শতাংশের কানি)", en: "Chattogram (kani of 160)", sizes: { kani: 160, ganda: 8, kora: 2 } },
  { id: "cumilla", bn: "কুমিল্লা (৩০ শতাংশের কানি)", en: "Cumilla (kani of 30)", sizes: { kani: 30, ganda: 1.5, kora: 0.375 } },
  { id: "cumilla-big", bn: "কুমিল্লা (১২০ শতাংশের কানি)", en: "Cumilla (kani of 120)", sizes: { kani: 120, ganda: 6, kora: 1.5 } },
  { id: "dinajpur", bn: "দিনাজপুর", en: "Dinajpur", sizes: { bigha: 48 } },
  { id: "faridpur", bn: "ফরিদপুর", en: "Faridpur", sizes: { bigha: 52 } },
  { id: "khulna", bn: "খুলনা", en: "Khulna", sizes: { bigha: 66 } },
  { id: "mymensingh", bn: "ময়মনসিংহ", en: "Mymensingh", sizes: { bigha: 33, katha: 6.6 } },
  { id: "netrokona", bn: "নেত্রকোনা", en: "Netrokona", sizes: { katha: 10 } },
  { id: "noakhali", bn: "নোয়াখালী, ফেনী, লক্ষ্মীপুর", en: "Noakhali, Feni, Lakshmipur", sizes: { kani: 120, ganda: 6, kora: 1.5 } },
  { id: "rangpur", bn: "রংপুর", en: "Rangpur", sizes: { bigha: 60 } },
  { id: "tangail", bn: "টাঙ্গাইল", en: "Tangail", sizes: { bigha: 30 } },
];

/** What a side was measured in, in feet. A link of Gunter's chain is 0.66 ft; a haat is 18 inches. */
export const SIDE_UNITS = { ft: 1, haat: 1.5, m: 3.280839895, link: 0.66, yd: 3 } as const;
export type SideUnit = keyof typeof SIDE_UNITS;
const triangle = (a: number, b: number, c: number) => {
  const s = (a + b + c) / 2;
  const q = s * (s - a) * (s - b) * (s - c);
  return q > 0 ? Math.sqrt(q) : null;
};
/** Square feet from the sides: two (length, breadth), three (a triangle), or four in order and the diagonal between the 1st corner and the 3rd. Null when no such shape exists. */
export function areaOf(sides: number[], unit: SideUnit): number | null {
  const x = sides.map((v) => v * SIDE_UNITS[unit]);
  if (x.some((v) => !(v > 0))) return null;
  if (x.length === 2) return x[0] * x[1];
  if (x.length === 3) return triangle(x[0], x[1], x[2]);
  if (x.length !== 5) return null;
  const [p, q] = [triangle(x[0], x[1], x[4]), triangle(x[2], x[3], x[4])];
  return p && q ? p + q : null;
}

/** Each partner's part of a whole: by parts (2 : 1 : 1), by anna (of 16) or by percent. `left`: not given to anyone (below 0: too much). */
export function shareOut(total: number, by: "parts" | "anna" | "percent", shares: number[]): { got: number[]; whole: number; left: number } {
  const sum = shares.reduce((a, b) => a + b, 0);
  const whole = by === "parts" ? sum : by === "anna" ? 16 : 100;
  return { got: shares.map((s) => (whole ? (total * s) / whole : 0)), whole, left: Number((whole - sum).toFixed(6)) };
}

/** Rounds for display: more decimals for small values, none for large ones. */
export function roundLand(v: number): number {
  if (v === 0) return 0;
  const abs = Math.abs(v);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
  return Number(v.toFixed(digits));
}
