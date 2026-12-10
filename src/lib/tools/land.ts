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
  { id: "ganda", bn: "গণ্ডা", en: "Ganda", sqft: 871.2 },
  { id: "bigha", bn: "বিঘা", en: "Bigha", sqft: 14400 },
  { id: "acre", bn: "একর", en: "Acre", sqft: 43560 },
  { id: "hectare", bn: "হেক্টর", en: "Hectare", sqft: 107639.104 },
] as const;

export type LandUnit = (typeof LAND_UNITS)[number]["id"];

export function convertLand(value: number, from: LandUnit): { id: LandUnit; value: number }[] {
  const f = LAND_UNITS.find((u) => u.id === from)!;
  const sqft = value * f.sqft;
  return LAND_UNITS.map((u) => ({ id: u.id, value: sqft / u.sqft }));
}

/** Rounds for display: more decimals for small values, none for large ones. */
export function roundLand(v: number): number {
  if (v === 0) return 0;
  const abs = Math.abs(v);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
  return Number(v.toFixed(digits));
}
