/* The real loaders, used in browser builds (see libs.ts and next.config.ts). */
export const loadJsPdf = () => import("jspdf");
/** Joining, changing, locking and unlocking PDFs (MIT). */
export const loadPdfLib = () => import("@cantoo/pdf-lib");
export const loadHtmlToImage = () => import("html-to-image");
/** KaTeX for maths in questions, with its stylesheet; loaded only when a page has a formula. */
export const loadKatex = async () => {
  await import("katex/dist/katex.min.css");
  const katex = (await import("katex")).default;
  // Chemistry: \ce{2H2 + O2 -> 2H2O}, \pu{12 kJ/mol} (mhchem registers itself with KaTeX).
  await import("katex/contrib/mhchem");
  return katex;
};
/** MathLive (the visual equation editor), only where an equation is being written. Fonts are in /public/mathlive. */
export const loadMathLive = async () => {
  const m = await import("mathlive");
  m.MathfieldElement.fontsDirectory = "/mathlive/fonts/";
  m.MathfieldElement.soundsDirectory = null;
  return m;
};
/** pdf.js with its worker (a separate file the bundler emits), for reading PDFs in the browser. */
export const loadPdfJs = async () => {
  // The build for older browsers: many phones here are a few years old.
  const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjs;
};
/** Bijoy (SutonnyMJ) to Unicode and back (MIT). */
export const loadBijoy = () => import("@kovapdf/bijoy-unicode");
/** Makes the dots of a QR code (MIT). */
export const loadQr = async () => {
  const m = await import("qrcode");
  return ("default" in m && m.default ? m.default : m) as typeof import("qrcode");
};
/** Reads a QR code from a picture (jsQR, Apache 2.0). */
export const loadQrReader = async () => {
  const m = (await import("jsqr")).default as unknown as { default?: unknown };
  return (typeof m === "function" ? m : m.default) as typeof import("jsqr").default;
};
/** Tesseract, reading print from photos; its worker, core and language files are in /vendor/ocr (lib/browser/ocr.ts). */
export const loadOcr = async () => {
  const m = await import("tesseract.js");
  return ("default" in m && m.default ? m.default : m) as typeof import("tesseract.js");
};
