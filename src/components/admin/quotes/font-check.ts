import { APART, JOINED, LETTERS, type FontTest } from "@/lib/quotes/studio/font-test";

const SIZE = 48;

/**
 * Draws every letter with the font and looks at the picture. A letter the font lacks is drawn by the font
 * behind it, so with two different ones behind, the pictures differ. Letters that don't join look the same as
 * with a "don't join" mark between them.
 */
export async function checkFont(url: string): Promise<FontTest> {
  const name = `ND check ${crypto.randomUUID().slice(0, 8)}`;
  const faces = [new FontFace(name, `url("${url}")`), new FontFace("ND check A", `url("/fonts/quote-serif-bengali.woff2")`), new FontFace("ND check B", `url("/fonts/quote-galada-bengali.woff2")`)];
  await Promise.all(faces.map((f) => (document.fonts.add(f), f.load())));
  try {
    const c = document.createElement("canvas");
    c.width = SIZE * 5;
    c.height = SIZE * 2;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    const shot = (text: string, behind: "A" | "B" = "A") => {
      g.clearRect(0, 0, c.width, c.height);
      g.font = `${SIZE}px "${name}", "ND check ${behind}"`;
      g.textBaseline = "alphabetic";
      g.fillText(text, SIZE, SIZE * 1.35);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let s = "";
      for (let i = 3; i < d.length; i += 4) s += d[i] > 110 ? 1 : 0;
      return s;
    };
    const missing = [...LETTERS, ...JOINED].filter((t) => shot(t) !== shot(t, "B"));
    const joined = JOINED.filter((t) => !missing.includes(t));
    const loose = joined.filter((t) => shot(t) === shot(t.replaceAll("্", "্\u200c")));
    const alike = APART.filter(([a, b]) => shot(a) === shot(b)).map(([a, b]) => `${a} = ${b}`);
    return { missing, loose, alike };
  } finally {
    for (const f of faces) document.fonts.delete(f);
  }
}
