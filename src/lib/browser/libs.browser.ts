/* The real loaders, used in browser builds (see libs.ts and next.config.ts). */
export const loadJsPdf = () => import("jspdf");
export const loadHtmlToImage = () => import("html-to-image");
/** pdf.js with its worker (a separate file the bundler emits), for reading PDFs in the browser. */
export const loadPdfJs = async () => {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjs;
};
