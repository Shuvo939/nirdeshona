/* The real loaders, used in browser builds (see libs.ts and next.config.ts). */
export const loadJsPdf = () => import("jspdf");
export const loadHtmlToImage = () => import("html-to-image");
/** KaTeX for maths in questions, with its stylesheet; loaded only when a page has a formula. */
export const loadKatex = async () => {
  await import("katex/dist/katex.min.css");
  return (await import("katex")).default;
};
/** pdf.js with its worker (a separate file the bundler emits), for reading PDFs in the browser. */
export const loadPdfJs = async () => {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjs;
};
