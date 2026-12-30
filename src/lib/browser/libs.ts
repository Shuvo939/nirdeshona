/*
 * Browser-only libraries (PDF / image export). On the server this stub is bundled instead
 * (next.config.ts aliases "@/lib/browser/libs" to libs.browser.ts for browser builds only),
 * so jsPDF, html2canvas, canvg and friends never reach the Worker bundle, where they would
 * only slow its startup.
 */
const browserOnly = (): never => {
  throw new Error("browser only");
};

export const loadJsPdf = async (): Promise<typeof import("jspdf")> => browserOnly();
export const loadPdfLib = async (): Promise<typeof import("@cantoo/pdf-lib")> => browserOnly();
export const loadHtmlToImage = async (): Promise<typeof import("html-to-image")> => browserOnly();
export const loadPdfJs = async (): Promise<typeof import("pdfjs-dist")> => browserOnly();
export const loadKatex = async (): Promise<typeof import("katex").default> => browserOnly();
export const loadMathLive = async (): Promise<typeof import("mathlive")> => browserOnly();
export const loadBijoy = async (): Promise<typeof import("@kovapdf/bijoy-unicode")> => browserOnly();
export const loadQr = async (): Promise<typeof import("qrcode")> => browserOnly();
export const loadQrReader = async (): Promise<typeof import("jsqr").default> => browserOnly();
export const loadOcr = async (): Promise<typeof import("tesseract.js")> => browserOnly();
