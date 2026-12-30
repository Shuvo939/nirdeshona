import { draw, type Look, type Matrix } from "@/lib/tools/daily/qr";
import { loadQr, loadQrReader } from "@/lib/browser/libs";

/** The dots for a text. A picture in the middle needs the strongest repair, long texts take what still fits; null: too long. */
export async function matrix(text: string, withLogo: boolean): Promise<Matrix | null> {
  const QR = await loadQr();
  for (const errorCorrectionLevel of withLogo ? (["H", "Q"] as const) : (["M", "L"] as const)) {
    try {
      const { size, data } = QR.create(text, { errorCorrectionLevel }).modules;
      return { size, on: (x, y) => !!data[y * size + x] };
    } catch {
      // Too much for this level.
    }
  }
  return null;
}

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error("picture"));
    i.src = src;
  });
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** The drawing as a picture `px` wide. The frame's words are written here, with the page's own letters. */
export async function picture(m: Matrix, look: Look, px: number): Promise<HTMLCanvasElement> {
  const d = draw(m, look, { wordless: true });
  const c = document.createElement("canvas");
  c.width = px;
  c.height = Math.round((px * d.height) / d.width);
  const x = c.getContext("2d")!;
  // Drawn at its full size: some browsers blow up the SVG's own size otherwise.
  const svg = d.svg.replace(/ width="[\d.]+" height="[\d.]+">/, ` width="${c.width}" height="${c.height}">`);
  x.drawImage(await load(svgUrl(svg)), 0, 0, c.width, c.height);
  if (d.words) {
    const k = px / d.width;
    const font = `700 ${d.words.size * k}px ${getComputedStyle(document.body).fontFamily}`;
    await document.fonts.load(font, d.words.text).catch(() => {});
    x.font = font;
    x.fillStyle = d.words.color;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(d.words.text, d.words.x * k, d.words.y * k);
  }
  return c;
}
export const png = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("png"))), "image/png"));

/** Reads a code from anything that can be drawn; "" when there is none. */
export async function read(source: CanvasImageSource, w: number, h: number, most = 1000): Promise<string> {
  const jsQR = await loadQrReader();
  // A large photo is tried small first (quick, and noise goes away), then in its own size.
  for (const side of w > most || h > most ? [most, 2000] : [Math.max(w, h)]) {
    const k = Math.min(1, side / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.fillStyle = "#ffffff"; // see-through codes stand on white
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(source, 0, 0, c.width, c.height);
    const found = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
    if (found) return found.data;
  }
  return "";
}
/** Can the finished code be read as what it should say? As a phone sees it: small, and through its middle picture. */
export async function readable(m: Matrix, look: Look, text: string): Promise<boolean> {
  const c = await picture(m, look, Math.max(320, Math.min(900, (m.size + 10) * 6)));
  return (await read(c, c.width, c.height)) === text;
}

/** A logo small enough to be kept inside the code's own file. */
export async function logoOf(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const i = await load(url);
    // An SVG without a size of its own has none here.
    const [w, h] = [i.naturalWidth || 512, i.naturalHeight || 512];
    const k = Math.min(1, 512 / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function readFile(file: Blob): Promise<string> {
  const b = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return await read(b, b.width, b.height);
  } finally {
    b.close();
  }
}
export function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
