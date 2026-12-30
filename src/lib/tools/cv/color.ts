/* Any colour the person picks has to stay readable: as words on white paper, and under words of its own. */
const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const light = (hex: string) => {
  const [r, g, b] = parts(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** 1 to 21, as in WCAG. */
export function contrast(a: string, b: string): number {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** The same hue, dark enough to be read on white, or light enough on a dark paper. */
export function ink(hex: string, on = "#ffffff"): string {
  let c = hex;
  const dark = contrast(on, "#ffffff") > contrast(on, "#18181b");
  for (let i = 0; i < 60 && contrast(c, on) < 4.6; i++) c = `#${parts(c).map((v) => Math.round(dark ? Math.min(255, v + (255 - v) * 0.08 + 0.5) : v * 0.93).toString(16).padStart(2, "0")).join("")}`;
  return c;
}
/** White or near-black, whichever reads better on it. */
export const over = (hex: string) => (contrast(hex, "#ffffff") >= 4.5 || contrast(hex, "#ffffff") >= contrast(hex, "#18181b") ? "#ffffff" : "#18181b");
